CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE member_category (
  category_id   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_name VARCHAR(30) NOT NULL UNIQUE,
  member_type   VARCHAR(10) NOT NULL CHECK (member_type IN ('Student','Faculty','Staff')),
  max_books     INT NOT NULL CHECK (max_books > 0),
  loan_days     INT NOT NULL CHECK (loan_days > 0),
  fine_per_day  NUMERIC(8,2) NOT NULL DEFAULT 10 CHECK (fine_per_day >= 0)
);

CREATE TABLE library_member (
  member_id     INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id   INT NOT NULL REFERENCES member_category(category_id),
  erp_id        VARCHAR(20)  NOT NULL UNIQUE,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  phone         VARCHAR(20),
  status        VARCHAR(10) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Inactive')),
  registered_on DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE student (
  member_id  INT PRIMARY KEY REFERENCES library_member(member_id) ON DELETE CASCADE,
  program    VARCHAR(50),
  batch_year INT CHECK (batch_year BETWEEN 1990 AND 2100)
);

CREATE TABLE faculty (
  member_id         INT PRIMARY KEY REFERENCES library_member(member_id) ON DELETE CASCADE,
  department        VARCHAR(80),
  designation       VARCHAR(80),
  contract_end_date DATE
);

CREATE TABLE staff (
  member_id   INT PRIMARY KEY REFERENCES library_member(member_id) ON DELETE CASCADE,
  department  VARCHAR(80),
  designation VARCHAR(80)
);

CREATE TABLE app_user (
  user_id       INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username      VARCHAR(50) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          VARCHAR(10) NOT NULL CHECK (role IN ('member','librarian')),
  member_id     INT UNIQUE REFERENCES library_member(member_id) ON DELETE CASCADE,
  CHECK ((role = 'member' AND member_id IS NOT NULL)
      OR (role = 'librarian' AND member_id IS NULL))
);

CREATE TABLE publisher (
  publisher_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name    VARCHAR(100) NOT NULL UNIQUE,
  city    VARCHAR(50),
  country VARCHAR(50),
  email   VARCHAR(100),
  phone   VARCHAR(20)
);

CREATE TABLE author (
  author_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  country   VARCHAR(50)
);

CREATE TABLE bib (
  bib_id           INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  publisher_id     INT NOT NULL REFERENCES publisher(publisher_id),
  isbn             VARCHAR(20) UNIQUE,
  title            VARCHAR(255) NOT NULL,
  edition          VARCHAR(30),
  publication_year INT CHECK (publication_year BETWEEN 1400 AND 2100),
  category         VARCHAR(50),
  language         VARCHAR(30) NOT NULL DEFAULT 'English',
  pages            INT CHECK (pages > 0),
  call_number      VARCHAR(50)
);

CREATE TABLE bib_author (
  bib_id    INT NOT NULL REFERENCES bib(bib_id) ON DELETE CASCADE,
  author_id INT NOT NULL REFERENCES author(author_id),
  PRIMARY KEY (bib_id, author_id)
);

CREATE TABLE book (
  book_id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bib_id         INT NOT NULL REFERENCES bib(bib_id),
  accession_no   VARCHAR(30) NOT NULL UNIQUE,
  shelf_location VARCHAR(30),
  status         VARCHAR(10) NOT NULL DEFAULT 'Available'
                 CHECK (status IN ('Available','Issued','Reserved','Lost','Damaged')),
  is_reference   BOOLEAN NOT NULL DEFAULT FALSE,
  price          NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  acquired_on    DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE loan (
  loan_id       INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id     INT NOT NULL REFERENCES library_member(member_id),
  book_id       INT NOT NULL REFERENCES book(book_id),
  issue_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date      DATE NOT NULL,
  return_date   DATE,
  renewal_count INT NOT NULL DEFAULT 0 CHECK (renewal_count >= 0),
  status        VARCHAR(10) NOT NULL DEFAULT 'Issued'
                CHECK (status IN ('Issued','Returned','Lost','Damaged')),
  CHECK (due_date >= issue_date),
  CHECK (return_date IS NULL OR return_date >= issue_date),
  CHECK ((status = 'Issued') = (return_date IS NULL))
);
-- a physical book can have only one open loan
CREATE UNIQUE INDEX uq_loan_open_book ON loan(book_id) WHERE return_date IS NULL;

CREATE TABLE reservation (
  reservation_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id   INT NOT NULL REFERENCES library_member(member_id),
  bib_id      INT NOT NULL REFERENCES bib(bib_id),
  reserved_on DATE NOT NULL DEFAULT CURRENT_DATE,
  expires_on  DATE NOT NULL DEFAULT (CURRENT_DATE + 7),
  status      VARCHAR(10) NOT NULL DEFAULT 'Pending'
              CHECK (status IN ('Pending','Fulfilled','Cancelled','Expired')),
  CHECK (expires_on >= reserved_on)
);
-- one pending reservation per member per title
CREATE UNIQUE INDEX uq_reservation_pending ON reservation(member_id, bib_id) WHERE status = 'Pending';

CREATE TABLE fine (
  fine_id   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  loan_id   INT NOT NULL UNIQUE REFERENCES loan(loan_id),
  amount    NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  reason    VARCHAR(10) NOT NULL CHECK (reason IN ('Overdue','Lost','Damaged')),
  issued_on DATE NOT NULL DEFAULT CURRENT_DATE,
  paid_on   DATE
);

CREATE INDEX idx_loan_member      ON loan(member_id, return_date);
CREATE INDEX idx_book_bib_status  ON book(bib_id, status);
CREATE INDEX idx_reservation_bib  ON reservation(bib_id, status);
CREATE INDEX idx_bib_title        ON bib(title);
