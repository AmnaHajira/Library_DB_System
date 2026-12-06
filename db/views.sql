CREATE VIEW v_member_status AS
SELECT m.member_id, m.erp_id, m.full_name, c.category_name, c.member_type,
       c.max_books, m.status,
       (SELECT COUNT(*) FROM loan l
         WHERE l.member_id = m.member_id AND l.return_date IS NULL) AS books_out,
       EXISTS (SELECT 1 FROM loan l
                WHERE l.member_id = m.member_id AND l.return_date IS NULL
                  AND l.due_date < CURRENT_DATE) AS on_hold
FROM library_member m JOIN member_category c ON c.category_id = m.category_id;

CREATE VIEW v_overdue_loans AS
SELECT l.loan_id, l.member_id, m.erp_id, m.full_name, l.book_id, b.accession_no,
       bb.title, l.issue_date, l.due_date,
       (CURRENT_DATE - l.due_date) AS days_overdue,
       (CURRENT_DATE - l.due_date) * c.fine_per_day AS fine_so_far
FROM loan l
JOIN library_member m   ON m.member_id = l.member_id
JOIN member_category c  ON c.category_id = m.category_id
JOIN book b             ON b.book_id = l.book_id
JOIN bib bb             ON bb.bib_id = b.bib_id
WHERE l.return_date IS NULL AND l.due_date < CURRENT_DATE;

CREATE VIEW v_bib_availability AS
SELECT bb.bib_id, bb.title, bb.isbn, bb.category,
       COUNT(b.book_id) AS total_copies,
       COUNT(b.book_id) FILTER (WHERE b.status = 'Available') AS available_copies
FROM bib bb LEFT JOIN book b ON b.bib_id = bb.bib_id
GROUP BY bb.bib_id;

CREATE VIEW v_fine_detail AS
SELECT f.fine_id, f.loan_id, l.member_id, m.full_name, m.erp_id, f.reason, f.amount,
       f.issued_on, f.paid_on,
       CASE WHEN f.paid_on IS NULL THEN 'Unpaid' ELSE 'Paid' END AS paid_status,
       CASE WHEN f.reason = 'Overdue' THEN l.return_date - l.due_date END AS days_overdue
FROM fine f
JOIN loan l ON l.loan_id = f.loan_id
JOIN library_member m ON m.member_id = l.member_id;
