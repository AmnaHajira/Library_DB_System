-- db/seed.sql : reference data and sample data (no tests, no real passwords)

INSERT INTO member_category (category_name, member_type, max_books, loan_days, fine_per_day) VALUES
 ('Undergraduate','Student',4,14,10),
 ('Graduate','Student',6,14,10),
 ('PhD','Student',6,28,10),
 ('Visiting Faculty','Faculty',10,120,10),
 ('University Faculty','Faculty',30,120,10),
 ('Staff','Staff',4,14,10);

-- Librarian login: replace SET_PASSWORD_HERE before running, never commit the real one
INSERT INTO app_user (username, password_hash, role)
VALUES ('librarian', crypt('SET_PASSWORD_HERE', gen_salt('bf', 10)), 'librarian');

-- Sample student
INSERT INTO library_member (category_id, erp_id, full_name, email, phone)
SELECT category_id, '30001', 'Test Student', 'test.student@example.com', '03000000000'
FROM member_category WHERE category_name = 'Undergraduate';

INSERT INTO student (member_id, program, batch_year)
SELECT member_id, 'BSCS', 2024 FROM library_member WHERE erp_id = '30001';

INSERT INTO app_user (username, password_hash, role, member_id)
SELECT '30001', crypt('SET_PASSWORD_HERE', gen_salt('bf', 10)), 'member', member_id
FROM library_member WHERE erp_id = '30001';

-- Sample catalogue
INSERT INTO publisher (name, city, country) VALUES ('Pearson', 'London', 'UK');

INSERT INTO author (full_name, country) VALUES
 ('Ramez Elmasri', 'USA'), ('Shamkant Navathe', 'USA');

INSERT INTO bib (publisher_id, isbn, title, edition, publication_year, category, pages, call_number)
SELECT publisher_id, '9780133970777', 'Fundamentals of Database Systems', '7th', 2015,
       'Computer Science', 1200, '005.74 ELM'
FROM publisher WHERE name = 'Pearson';

INSERT INTO bib_author (bib_id, author_id)
SELECT b.bib_id, a.author_id
FROM bib b, author a
WHERE b.isbn = '9780133970777'
  AND a.full_name IN ('Ramez Elmasri', 'Shamkant Navathe');

INSERT INTO book (bib_id, accession_no, shelf_location, price)
SELECT bib_id, 'ACC-0001', 'CS-A1', 5000 FROM bib WHERE isbn = '9780133970777';
INSERT INTO book (bib_id, accession_no, shelf_location, price)
SELECT bib_id, 'ACC-0002', 'CS-A1', 5000 FROM bib WHERE isbn = '9780133970777';
