CREATE FUNCTION check_member_type() RETURNS trigger AS $$
DECLARE v_type TEXT;
BEGIN
  SELECT c.member_type INTO v_type
  FROM library_member m JOIN member_category c ON c.category_id = m.category_id
  WHERE m.member_id = NEW.member_id;
  IF v_type IS DISTINCT FROM TG_ARGV[0] THEN
    RAISE EXCEPTION 'Member category type (%) does not match %', v_type, TG_ARGV[0];
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_student_type BEFORE INSERT OR UPDATE ON student
  FOR EACH ROW EXECUTE FUNCTION check_member_type('Student');
CREATE TRIGGER trg_faculty_type BEFORE INSERT OR UPDATE ON faculty
  FOR EACH ROW EXECUTE FUNCTION check_member_type('Faculty');
CREATE TRIGGER trg_staff_type BEFORE INSERT OR UPDATE ON staff
  FOR EACH ROW EXECUTE FUNCTION check_member_type('Staff');

-- 2. ISSUE: validates every rule, then sets dates from the member's category
CREATE FUNCTION loan_before_insert() RETURNS trigger AS $$
DECLARE
  v_max INT; v_days INT; v_mstatus TEXT; v_bstatus TEXT; v_open INT;
BEGIN
  SELECT c.max_books, c.loan_days, m.status INTO v_max, v_days, v_mstatus
  FROM library_member m JOIN member_category c ON c.category_id = m.category_id
  WHERE m.member_id = NEW.member_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
  IF v_mstatus <> 'Active' THEN RAISE EXCEPTION 'Member is not active'; END IF;

  IF EXISTS (SELECT 1 FROM loan
             WHERE member_id = NEW.member_id AND return_date IS NULL AND due_date < CURRENT_DATE) THEN
    RAISE EXCEPTION 'Member is on hold: an overdue book has not been returned';
  END IF;

  SELECT COUNT(*) INTO v_open FROM loan
  WHERE member_id = NEW.member_id AND return_date IS NULL;
  IF v_open >= v_max THEN
    RAISE EXCEPTION 'Borrowing limit reached (% books)', v_max;
  END IF;

  SELECT status INTO v_bstatus FROM book WHERE book_id = NEW.book_id FOR UPDATE;
  IF v_bstatus IS DISTINCT FROM 'Available' THEN
    RAISE EXCEPTION 'Book is not available (status: %)', COALESCE(v_bstatus, 'not found');
  END IF;

  NEW.issue_date := CURRENT_DATE;
  NEW.due_date   := CURRENT_DATE + v_days;
  NEW.status     := 'Issued';
  NEW.return_date := NULL;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_loan_before_insert BEFORE INSERT ON loan
  FOR EACH ROW EXECUTE FUNCTION loan_before_insert();

CREATE FUNCTION loan_after_insert() RETURNS trigger AS $$
BEGIN
  UPDATE book SET status = 'Issued' WHERE book_id = NEW.book_id;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_loan_after_insert AFTER INSERT ON loan
  FOR EACH ROW EXECUTE FUNCTION loan_after_insert();

-- 3. RETURN: closes the loan, frees the book, creates a fine if late. Returns the fine amount.
CREATE FUNCTION return_book(p_loan_id INT) RETURNS NUMERIC AS $$
DECLARE v_loan loan%ROWTYPE; v_rate NUMERIC; v_days INT; v_amount NUMERIC := 0;
BEGIN
  SELECT * INTO v_loan FROM loan WHERE loan_id = p_loan_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Loan not found'; END IF;
  IF v_loan.return_date IS NOT NULL THEN RAISE EXCEPTION 'Loan is already closed'; END IF;

  UPDATE loan SET return_date = CURRENT_DATE, status = 'Returned' WHERE loan_id = p_loan_id;
  UPDATE book SET status = 'Available' WHERE book_id = v_loan.book_id;

  v_days := CURRENT_DATE - v_loan.due_date;
  IF v_days > 0 THEN
    SELECT c.fine_per_day INTO v_rate
    FROM library_member m JOIN member_category c ON c.category_id = m.category_id
    WHERE m.member_id = v_loan.member_id;
    v_amount := v_days * v_rate;
    INSERT INTO fine (loan_id, amount, reason) VALUES (p_loan_id, v_amount, 'Overdue');
  END IF;
  RETURN v_amount;
END $$ LANGUAGE plpgsql;

-- 4. RENEW: returns the new due date. (Renewal limit of 2 is my assumption; change it freely.)
CREATE FUNCTION renew_loan(p_loan_id INT) RETURNS DATE AS $$
DECLARE v_loan loan%ROWTYPE; v_days INT; v_new DATE;
BEGIN
  SELECT * INTO v_loan FROM loan WHERE loan_id = p_loan_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Loan not found'; END IF;
  IF v_loan.return_date IS NOT NULL THEN RAISE EXCEPTION 'Loan is already closed'; END IF;
  IF v_loan.due_date < CURRENT_DATE THEN RAISE EXCEPTION 'Overdue loans cannot be renewed'; END IF;
  IF v_loan.renewal_count >= 2 THEN RAISE EXCEPTION 'Renewal limit reached'; END IF;
  IF EXISTS (SELECT 1 FROM reservation r JOIN book b ON b.bib_id = r.bib_id
             WHERE b.book_id = v_loan.book_id AND r.status = 'Pending'
               AND r.member_id <> v_loan.member_id) THEN
    RAISE EXCEPTION 'This title is reserved by another member';
  END IF;

  SELECT c.loan_days INTO v_days
  FROM library_member m JOIN member_category c ON c.category_id = m.category_id
  WHERE m.member_id = v_loan.member_id;

  v_new := v_loan.due_date + v_days;
  UPDATE loan SET due_date = v_new, renewal_count = renewal_count + 1 WHERE loan_id = p_loan_id;
  RETURN v_new;
END $$ LANGUAGE plpgsql;

-- 5. LOST / DAMAGED: fine = book price. p_kind is 'Lost' or 'Damaged'.
CREATE FUNCTION report_lost_or_damaged(p_loan_id INT, p_kind TEXT) RETURNS NUMERIC AS $$
DECLARE v_loan loan%ROWTYPE; v_price NUMERIC;
BEGIN
  IF p_kind NOT IN ('Lost','Damaged') THEN RAISE EXCEPTION 'Kind must be Lost or Damaged'; END IF;
  SELECT * INTO v_loan FROM loan WHERE loan_id = p_loan_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Loan not found'; END IF;
  IF v_loan.return_date IS NOT NULL THEN RAISE EXCEPTION 'Loan is already closed'; END IF;

  SELECT price INTO v_price FROM book WHERE book_id = v_loan.book_id;
  UPDATE loan SET status = p_kind, return_date = CURRENT_DATE WHERE loan_id = p_loan_id;
  UPDATE book SET status = p_kind WHERE book_id = v_loan.book_id;
  INSERT INTO fine (loan_id, amount, reason) VALUES (p_loan_id, v_price, p_kind);
  RETURN v_price;
END $$ LANGUAGE plpgsql;













CREATE FUNCTION register_member(
  p_category_name TEXT, p_erp_id TEXT, p_full_name TEXT, p_email TEXT, p_phone TEXT,
  p_password TEXT, p_program TEXT, p_batch_year INT,
  p_department TEXT, p_designation TEXT, p_contract_end DATE
) RETURNS INT AS $$
DECLARE v_cat INT; v_type TEXT; v_id INT;
BEGIN
  SELECT category_id, member_type INTO v_cat, v_type
  FROM member_category WHERE category_name = p_category_name;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown membership category'; END IF;
  IF length(p_password) < 8 THEN
    RAISE EXCEPTION 'Password must be at least 8 characters';
  END IF;

  INSERT INTO library_member (category_id, erp_id, full_name, email, phone)
  VALUES (v_cat, p_erp_id, p_full_name, p_email, p_phone)
  RETURNING member_id INTO v_id;

  IF v_type = 'Student' THEN
    INSERT INTO student (member_id, program, batch_year) VALUES (v_id, p_program, p_batch_year);
  ELSIF v_type = 'Faculty' THEN
    INSERT INTO faculty (member_id, department, designation, contract_end_date)
    VALUES (v_id, p_department, p_designation, p_contract_end);
  ELSE
    INSERT INTO staff (member_id, department, designation)
    VALUES (v_id, p_department, p_designation);
  END IF;

  INSERT INTO app_user (username, password_hash, role, member_id)
  VALUES (p_erp_id, crypt(p_password, gen_salt('bf', 10)), 'member', v_id);

  RETURN v_id;
END $$ LANGUAGE plpgsql;








-- 1. When a member borrows a title they reserved, their reservation becomes Fulfilled.
--    (Replaces the existing function body; the trigger itself stays as is.)
CREATE OR REPLACE FUNCTION loan_after_insert() RETURNS trigger AS $$
BEGIN
  UPDATE book SET status = 'Issued' WHERE book_id = NEW.book_id;
  UPDATE reservation SET status = 'Fulfilled'
  WHERE member_id = NEW.member_id AND status = 'Pending'
    AND bib_id = (SELECT bib_id FROM book WHERE book_id = NEW.book_id);
  RETURN NEW;
END $$ LANGUAGE plpgsql;

-- 2. Pending reservations past their expiry date become Expired.
CREATE FUNCTION expire_reservations() RETURNS INT AS $$
DECLARE n INT;
BEGIN
  UPDATE reservation SET status = 'Expired'
  WHERE status = 'Pending' AND expires_on < CURRENT_DATE;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$ LANGUAGE plpgsql;

-- 3. Reserve a title (only when no copy is available)
CREATE FUNCTION reserve_title(p_member INT, p_bib INT) RETURNS INT AS $$
DECLARE v_status TEXT; v_avail INT; v_id INT;
BEGIN
  PERFORM expire_reservations();
  SELECT status INTO v_status FROM library_member WHERE member_id = p_member;
  IF v_status IS DISTINCT FROM 'Active' THEN RAISE EXCEPTION 'Member is not active'; END IF;
  IF NOT EXISTS (SELECT 1 FROM bib WHERE bib_id = p_bib) THEN
    RAISE EXCEPTION 'Title not found';
  END IF;

  SELECT COUNT(*) INTO v_avail FROM book WHERE bib_id = p_bib AND status = 'Available';
  IF v_avail > 0 THEN
    RAISE EXCEPTION 'Copies are available now, so this title cannot be reserved';
  END IF;

  IF EXISTS (SELECT 1 FROM loan l JOIN book b ON b.book_id = l.book_id
             WHERE l.member_id = p_member AND b.bib_id = p_bib AND l.return_date IS NULL) THEN
    RAISE EXCEPTION 'You already have a copy of this title';
  END IF;

  INSERT INTO reservation (member_id, bib_id) VALUES (p_member, p_bib)
  RETURNING reservation_id INTO v_id;
  RETURN v_id;
END $$ LANGUAGE plpgsql;

-- 4. Add a title with its publisher and authors in one transaction.
--    p_authors is a comma-separated list of names.
CREATE FUNCTION add_bib(
  p_publisher TEXT, p_isbn TEXT, p_title TEXT, p_edition TEXT, p_year INT,
  p_category TEXT, p_language TEXT, p_pages INT, p_call TEXT, p_authors TEXT
) RETURNS INT AS $$
DECLARE v_pub INT; v_bib INT; v_name TEXT; v_auth INT; v_n INT := 0;
BEGIN
  IF coalesce(trim(p_title), '') = '' THEN RAISE EXCEPTION 'Title is required'; END IF;
  IF coalesce(trim(p_publisher), '') = '' THEN RAISE EXCEPTION 'Publisher is required'; END IF;

  SELECT publisher_id INTO v_pub FROM publisher WHERE lower(name) = lower(trim(p_publisher));
  IF NOT FOUND THEN
    INSERT INTO publisher (name) VALUES (trim(p_publisher)) RETURNING publisher_id INTO v_pub;
  END IF;

  INSERT INTO bib (publisher_id, isbn, title, edition, publication_year, category, language, pages, call_number)
  VALUES (v_pub, p_isbn, trim(p_title), p_edition, p_year, p_category,
          coalesce(nullif(trim(p_language), ''), 'English'), p_pages, p_call)
  RETURNING bib_id INTO v_bib;

  FOREACH v_name IN ARRAY string_to_array(coalesce(p_authors, ''), ',') LOOP
    v_name := trim(v_name);
    CONTINUE WHEN v_name = '';
    SELECT author_id INTO v_auth FROM author WHERE lower(full_name) = lower(v_name) LIMIT 1;
    IF NOT FOUND THEN
      INSERT INTO author (full_name) VALUES (v_name) RETURNING author_id INTO v_auth;
    END IF;
    INSERT INTO bib_author (bib_id, author_id) VALUES (v_bib, v_auth) ON CONFLICT DO NOTHING;
    v_n := v_n + 1;
  END LOOP;

  IF v_n = 0 THEN RAISE EXCEPTION 'At least one author is required'; END IF;
  RETURN v_bib;
END $$ LANGUAGE plpgsql;
