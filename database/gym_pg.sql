-- =====================================================================
-- GYM MANAGEMENT SYSTEM - POSTGRESQL SCHEMA & SAMPLE DATA
-- DBMS Mini-Project | PostgreSQL 17 / 19
-- =====================================================================

-- Step 1: Compatibility Functions for MySQL equivalents
CREATE OR REPLACE FUNCTION CURDATE() RETURNS DATE AS $$
    SELECT CURRENT_DATE;
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION DATEDIFF(d1 date, d2 date) RETURNS integer AS $$
    SELECT (d1 - d2)::integer;
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION DATE_ADD(d date, i interval) RETURNS date AS $$
    SELECT (d + i)::date;
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION DATE_SUB(d date, i interval) RETURNS date AS $$
    SELECT (d - i)::date;
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION DATE_FORMAT(d date, fmt text) RETURNS text AS $$
    SELECT to_char(d, 'Mon YYYY');
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION DATE_FORMAT(ts timestamp, fmt text) RETURNS text AS $$
    SELECT to_char(ts, 'Mon YYYY');
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION YEAR(d date) RETURNS double precision AS $$
    SELECT EXTRACT(YEAR FROM d);
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION YEAR(ts timestamp) RETURNS double precision AS $$
    SELECT EXTRACT(YEAR FROM ts);
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION MONTH(d date) RETURNS double precision AS $$
    SELECT EXTRACT(MONTH FROM d);
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION MONTH(ts timestamp) RETURNS double precision AS $$
    SELECT EXTRACT(MONTH FROM ts);
$$ LANGUAGE sql IMMUTABLE;

-- Step 2: Drop existing triggers and functions (if any)
DROP TRIGGER IF EXISTS trg_after_membership_insert ON Memberships CASCADE;
DROP TRIGGER IF EXISTS trg_assertion_membership_dates ON Memberships CASCADE;
DROP TRIGGER IF EXISTS trg_audit_membership_update ON Memberships CASCADE;
DROP TRIGGER IF EXISTS trg_assertion_single_coach ON Memberships CASCADE;
DROP TRIGGER IF EXISTS trg_after_payment_status ON Payments CASCADE;

DROP FUNCTION IF EXISTS fn_after_membership_insert() CASCADE;
DROP FUNCTION IF EXISTS fn_assertion_membership_dates() CASCADE;
DROP FUNCTION IF EXISTS fn_audit_membership_update() CASCADE;
DROP FUNCTION IF EXISTS fn_after_payment_status() CASCADE;

-- Drop Views in reverse dependency order
DROP VIEW IF EXISTS vw_active_memberships CASCADE;
DROP VIEW IF EXISTS vw_member_attendance_summary CASCADE;
DROP VIEW IF EXISTS vw_revenue_summary CASCADE;
DROP VIEW IF EXISTS vw_trainer_roster CASCADE;

-- Drop Tables in reverse dependency order
DROP TABLE IF EXISTS Audit_Log CASCADE;
DROP TABLE IF EXISTS Attendance CASCADE;
DROP TABLE IF EXISTS Payments CASCADE;
DROP TABLE IF EXISTS Memberships CASCADE;
DROP TABLE IF EXISTS Membership_Plans CASCADE;
DROP TABLE IF EXISTS Trainers CASCADE;
DROP TABLE IF EXISTS Members CASCADE;
DROP TABLE IF EXISTS Admins CASCADE;

-- =====================================================================
-- TABLE 1: Admins
-- Purpose: Authentication and administration access
-- =====================================================================
CREATE TABLE Admins (
    admin_id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) DEFAULT 'Admin' CHECK (role IN ('Super Admin', 'Admin', 'Staff')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- TABLE 2: Members
-- Purpose: Stores gym members personal and contact details
-- =====================================================================
CREATE TABLE Members (
    member_id SERIAL PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    gender VARCHAR(10) NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
    date_of_birth DATE NOT NULL,
    join_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Pending')),
    address VARCHAR(255),
    emergency_contact VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- TABLE 3: Trainers
-- Purpose: Certified gym instructors and their specializations
-- =====================================================================
CREATE TABLE Trainers (
    trainer_id SERIAL PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    specialty VARCHAR(100) NOT NULL,
    experience_years INT NOT NULL DEFAULT 1 CHECK (experience_years >= 0),
    salary DECIMAL(10,2) NOT NULL CHECK (salary >= 0),
    hire_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'On Leave', 'Inactive')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- TABLE 4: Membership_Plans
-- Purpose: Gym plan tiers (Monthly, Quarterly, Half-Yearly, Yearly)
-- =====================================================================
CREATE TABLE Membership_Plans (
    plan_id SERIAL PRIMARY KEY,
    plan_name VARCHAR(50) NOT NULL UNIQUE,
    duration_months INT NOT NULL CHECK (duration_months > 0),
    price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    description TEXT,
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Expired')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- TABLE 5: Memberships
-- Purpose: Subscriptions assigned to members linking plan and trainer
-- =====================================================================
CREATE TABLE Memberships (
    membership_id SERIAL PRIMARY KEY,
    member_id INT NOT NULL,
    plan_id INT NOT NULL,
    trainer_id INT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL CHECK (total_amount >= 0),
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Expired', 'Cancelled', 'Pending')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_memberships_member FOREIGN KEY (member_id) 
        REFERENCES Members(member_id) ON DELETE CASCADE,
    CONSTRAINT fk_memberships_plan FOREIGN KEY (plan_id) 
        REFERENCES Membership_Plans(plan_id) ON DELETE RESTRICT,
    CONSTRAINT fk_memberships_trainer FOREIGN KEY (trainer_id) 
        REFERENCES Trainers(trainer_id) ON DELETE SET NULL,
    CONSTRAINT chk_dates CHECK (end_date >= start_date)
);

-- =====================================================================
-- TABLE 6: Payments
-- Purpose: Financial records of transactions for memberships
-- =====================================================================
CREATE TABLE Payments (
    payment_id SERIAL PRIMARY KEY,
    membership_id INT NOT NULL,
    member_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    payment_date DATE NOT NULL,
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('Cash', 'Credit Card', 'Debit Card', 'UPI', 'Net Banking')),
    payment_status VARCHAR(20) DEFAULT 'Paid' CHECK (payment_status IN ('Paid', 'Pending', 'Failed', 'Refunded')),
    transaction_id VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_membership FOREIGN KEY (membership_id) 
        REFERENCES Memberships(membership_id) ON DELETE CASCADE,
    CONSTRAINT fk_payments_member FOREIGN KEY (member_id) 
        REFERENCES Members(member_id) ON DELETE CASCADE
);

-- =====================================================================
-- TABLE 7: Attendance
-- Purpose: Logs daily check-in and check-out timestamps of members
-- =====================================================================
CREATE TABLE Attendance (
    attendance_id SERIAL PRIMARY KEY,
    member_id INT NULL,
    trainer_id INT NULL,
    date DATE NOT NULL,
    check_in_time TIME NOT NULL,
    check_out_time TIME NULL,
    status VARCHAR(20) DEFAULT 'Present' CHECK (status IN ('Present', 'Late', 'Half-Day')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_attendance_member FOREIGN KEY (member_id) 
        REFERENCES Members(member_id) ON DELETE CASCADE,
    CONSTRAINT fk_attendance_trainer FOREIGN KEY (trainer_id) 
        REFERENCES Trainers(trainer_id) ON DELETE CASCADE
);

-- =====================================================================
-- TABLE 8: Audit_Log (Triggers & System Auditing)
-- Purpose: Records automatic actions triggered by business rules & events
-- =====================================================================
CREATE TABLE Audit_Log (
    log_id SERIAL PRIMARY KEY,
    table_name VARCHAR(50) NOT NULL,
    action_type VARCHAR(20) NOT NULL CHECK (action_type IN ('INSERT', 'UPDATE', 'DELETE')),
    record_id INT NOT NULL,
    details TEXT,
    logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- INDEXES FOR PERFORMANCE OPTIMIZATION
-- =====================================================================
CREATE INDEX idx_members_status ON Members(status);
CREATE INDEX idx_memberships_status ON Memberships(status);
CREATE INDEX idx_attendance_date ON Attendance(date);
CREATE INDEX idx_payments_date ON Payments(payment_date);

-- =====================================================================
-- VIEWS (DBMS CONCEPT DEMONSTRATION)
-- =====================================================================

-- VIEW 1: Active Memberships with Full Details
CREATE OR REPLACE VIEW vw_active_memberships AS
SELECT 
    m.membership_id,
    mem.member_id,
    CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
    mem.phone AS member_phone,
    mem.email AS member_email,
    p.plan_id,
    p.plan_name,
    p.duration_months,
    COALESCE(CONCAT(t.first_name, ' ', t.last_name), 'Unassigned') AS trainer_name,
    t.specialty AS trainer_specialty,
    m.start_date,
    m.end_date,
    (m.end_date - CURRENT_DATE)::integer AS days_remaining,
    m.total_amount,
    m.status AS membership_status
FROM Memberships m
INNER JOIN Members mem ON m.member_id = mem.member_id
INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
LEFT JOIN Trainers t ON m.trainer_id = t.trainer_id
WHERE m.status = 'Active';

-- VIEW 2: Member Attendance Summary
CREATE OR REPLACE VIEW vw_member_attendance_summary AS
SELECT 
    mem.member_id,
    CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
    mem.phone,
    mem.status AS member_status,
    COUNT(a.attendance_id) AS total_visits,
    MAX(a.date) AS last_visit_date,
    MIN(a.date) AS first_visit_date
FROM Members mem
LEFT JOIN Attendance a ON mem.member_id = a.member_id
GROUP BY mem.member_id, mem.first_name, mem.last_name, mem.phone, mem.status;

-- VIEW 3: Monthly Revenue & Plan Performance Summary
CREATE OR REPLACE VIEW vw_revenue_summary AS
SELECT 
    p.plan_name,
    COUNT(pay.payment_id) AS total_transactions,
    SUM(pay.amount) AS total_revenue,
    ROUND(AVG(pay.amount), 2) AS average_payment,
    MIN(pay.amount) AS min_payment,
    MAX(pay.amount) AS max_payment
FROM Payments pay
INNER JOIN Memberships m ON pay.membership_id = m.membership_id
INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
WHERE pay.payment_status = 'Paid'
GROUP BY p.plan_name;

-- VIEW 4: Trainer Roster and Active Trainees Count
CREATE OR REPLACE VIEW vw_trainer_roster AS
SELECT 
    t.trainer_id,
    CONCAT(t.first_name, ' ', t.last_name) AS trainer_name,
    t.specialty,
    t.experience_years,
    t.salary,
    t.status AS trainer_status,
    COUNT(m.membership_id) AS active_members_assigned
FROM Trainers t
LEFT JOIN Memberships m ON t.trainer_id = m.trainer_id AND m.status = 'Active'
GROUP BY t.trainer_id, t.first_name, t.last_name, t.specialty, t.experience_years, t.salary, t.status;

-- =====================================================================
-- TRIGGERS & ASSERTIONS (POSTGRESQL IMPLEMENTATION)
-- =====================================================================

-- TRIGGER 1: Business Automation Trigger
CREATE OR REPLACE FUNCTION fn_after_membership_insert()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE Members 
    SET status = 'Active' 
    WHERE member_id = NEW.member_id;
    
    INSERT INTO Audit_Log (table_name, action_type, record_id, details)
    VALUES ('Memberships', 'INSERT', NEW.membership_id, 
            CONCAT('Auto-activated member ID ', NEW.member_id, ' for plan ID ', NEW.plan_id));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_after_membership_insert
AFTER INSERT ON Memberships
FOR EACH ROW
EXECUTE FUNCTION fn_after_membership_insert();

-- TRIGGER 2: Complex Assertion Enforcement Trigger
CREATE OR REPLACE FUNCTION fn_assertion_membership_dates()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.end_date <= NEW.start_date THEN
        RAISE EXCEPTION 'Assertion Violation: Membership end_date must be strictly after start_date!';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_assertion_membership_dates
BEFORE INSERT ON Memberships
FOR EACH ROW
EXECUTE FUNCTION fn_assertion_membership_dates();

-- TRIGGER 3: Audit Trail Trigger
CREATE OR REPLACE FUNCTION fn_audit_membership_update()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO Audit_Log (table_name, action_type, record_id, details)
        VALUES ('Memberships', 'UPDATE', NEW.membership_id, 
                CONCAT('Membership status changed from "', OLD.status, '" to "', NEW.status, '"'));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_membership_update
AFTER UPDATE ON Memberships
FOR EACH ROW
EXECUTE FUNCTION fn_audit_membership_update();

-- TRIGGER 4: Payment Verification Trigger
CREATE OR REPLACE FUNCTION fn_after_payment_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.payment_status = 'Paid' THEN
        INSERT INTO Audit_Log (table_name, action_type, record_id, details)
        VALUES ('Payments', 'INSERT', NEW.payment_id,
                CONCAT('Payment of Rs.', NEW.amount, ' verified via ', NEW.payment_method, ' (TXN: ', NEW.transaction_id, ')'));
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_after_payment_status
AFTER INSERT ON Payments
FOR EACH ROW
EXECUTE FUNCTION fn_after_payment_status();

-- TRIGGER 5: Age Restriction Enforcement Trigger (Age >= 18)
CREATE OR REPLACE FUNCTION fn_enforce_member_age_restriction()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.date_of_birth > (CURRENT_DATE - INTERVAL '18 years') THEN
        RAISE EXCEPTION 'Age restriction violation: Gym members must be at least 18 years old. Provided DOB is %', NEW.date_of_birth;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_enforce_member_age
BEFORE INSERT OR UPDATE ON Members
FOR EACH ROW
EXECUTE FUNCTION fn_enforce_member_age_restriction();

-- TRIGGER 6: Single Coach Assignment Assertion Trigger
-- Enforces Assertion: 'A member must remain assigned to a single coach until their active subscription ends'
CREATE OR REPLACE FUNCTION fn_assertion_single_coach()
RETURNS TRIGGER AS $$
DECLARE
    v_existing_coach_id INT;
    v_existing_end_date DATE;
    v_trainer_name VARCHAR(100);
BEGIN
    IF NEW.trainer_id IS NOT NULL AND NEW.status = 'Active' AND NEW.end_date >= CURRENT_DATE THEN
        SELECT m.trainer_id, m.end_date, CONCAT(t.first_name, ' ', t.last_name)
        INTO v_existing_coach_id, v_existing_end_date, v_trainer_name
        FROM Memberships m
        LEFT JOIN Trainers t ON m.trainer_id = t.trainer_id
        WHERE m.member_id = NEW.member_id
          AND m.status = 'Active'
          AND m.end_date >= CURRENT_DATE
          AND m.trainer_id IS NOT NULL
          AND (TG_OP = 'INSERT' OR m.membership_id <> NEW.membership_id)
        ORDER BY m.end_date DESC
        LIMIT 1;

        IF v_existing_coach_id IS NOT NULL AND v_existing_coach_id <> NEW.trainer_id THEN
            RAISE EXCEPTION 'Assertion Violation: Member is already assigned to Coach % until %. A member must remain assigned to a single coach until their active subscription ends!', v_trainer_name, v_existing_end_date;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_assertion_single_coach
BEFORE INSERT OR UPDATE ON Memberships
FOR EACH ROW
EXECUTE FUNCTION fn_assertion_single_coach();

-- =====================================================================
-- SAMPLE DATA INSERTION (FOR TESTING & DEMONSTRATION)
-- =====================================================================

-- 1. Admins
INSERT INTO Admins (username, email, password_hash, full_name, role) VALUES
('admin', 'admin@ironpulse.com', '$2a$10$7Z7Wk8kPv6vP/3Z3q.bUe.jV9r6p0R1G5Z7V8bB9x0c1e2f3g4h5i', 'System Administrator', 'Super Admin'),
('fitness_manager', 'manager@ironpulse.com', '$2a$10$7Z7Wk8kPv6vP/3Z3q.bUe.jV9r6p0R1G5Z7V8bB9x0c1e2f3g4h5i', 'Rajesh Sharma', 'Admin');

-- 2. Membership Plans
INSERT INTO Membership_Plans (plan_name, duration_months, price, description, status) VALUES
('Monthly Starter', 1, 1500.00, 'Access to gym equipment, locker room, and initial fitness assessment', 'Active'),
('Quarterly Pro', 3, 4000.00, 'Full gym access, cardio & strength zone, 1 personal training intro session', 'Active'),
('Half-Yearly Elite', 6, 7500.00, 'Unlimited gym access, group classes, sauna, and monthly progress tracking', 'Active'),
('Annual VIP', 12, 13500.00, 'VIP all-inclusive: free personal trainer, diet counseling, spa & lockers', 'Active'),
('Weekend Warrior', 1, 1000.00, 'Weekend-only access (Saturday & Sunday) for busy professionals', 'Inactive');

-- 3. Trainers
INSERT INTO Trainers (first_name, last_name, email, phone, specialty, experience_years, salary, hire_date, status) VALUES
('Vikram', 'Rathore', 'vikram.trainer@ironpulse.com', '+91 98765 43210', 'Strength & Conditioning', 6, 45000.00, '2023-01-15', 'Active'),
('Priya', 'Menon', 'priya.trainer@ironpulse.com', '+91 98765 43211', 'Yoga & Flexibility', 4, 38000.00, '2023-03-01', 'Active'),
('Rahul', 'Kapoor', 'rahul.trainer@ironpulse.com', '+91 98765 43212', 'Bodybuilding & Hypertrophy', 8, 55000.00, '2022-06-10', 'Active'),
('Sneha', 'Patil', 'sneha.trainer@ironpulse.com', '+91 98765 43213', 'HIIT & Weight Loss', 3, 35000.00, '2023-09-20', 'Active'),
('Arjun', 'Das', 'arjun.trainer@ironpulse.com', '+91 98765 43214', 'CrossFit & Functional', 5, 42000.00, '2022-11-05', 'On Leave');

-- 4. Members
INSERT INTO Members (first_name, last_name, email, phone, gender, date_of_birth, join_date, status, address, emergency_contact) VALUES
('Aarav', 'Sharma', 'aarav.s@gmail.com', '+91 91234 56780', 'Male', '1998-04-12', '2024-01-10', 'Active', 'Flat 402, Green Glen Layout, Bengaluru', '+91 91111 22201'),
('Ananya', 'Iyer', 'ananya.i@gmail.com', '+91 91234 56781', 'Female', '2001-08-25', '2024-02-01', 'Active', '12th Main, Indiranagar, Bengaluru', '+91 91111 22202'),
('Rohan', 'Verma', 'rohan.v@yahoo.com', '+91 91234 56782', 'Male', '1995-11-30', '2024-01-15', 'Active', '7th Cross, Koramangala, Bengaluru', '+91 91111 22203'),
('Kavita', 'Nair', 'kavita.n@outlook.com', '+91 91234 56783', 'Female', '1993-02-14', '2024-03-05', 'Active', 'Phase 2, Electronic City, Bengaluru', '+91 91111 22204'),
('Dev', 'Malhotra', 'dev.m@gmail.com', '+91 91234 56784', 'Male', '2000-07-19', '2024-02-18', 'Active', '4th Block, HSR Layout, Bengaluru', '+91 91111 22205'),
('Meera', 'Sen', 'meera.s@gmail.com', '+91 91234 56785', 'Female', '1999-12-04', '2024-01-22', 'Active', 'Whitefield Main Road, Bengaluru', '+91 91111 22206'),
('Aditya', 'Joshi', 'aditya.j@hotmail.com', '+91 91234 56786', 'Male', '1992-09-08', '2023-10-10', 'Inactive', 'Malleshwaram, Bengaluru', '+91 91111 22207'),
('Pooja', 'Chopra', 'pooja.c@gmail.com', '+91 91234 56787', 'Female', '1997-03-29', '2024-04-01', 'Active', 'BTM Layout 2nd Stage, Bengaluru', '+91 91111 22208'),
('Karan', 'Mehta', 'karan.m@gmail.com', '+91 91234 56788', 'Male', '1994-06-16', '2024-04-10', 'Active', 'Jayanagar 4th T Block, Bengaluru', '+91 91111 22209'),
('Simran', 'Kaur', 'simran.k@yahoo.com', '+91 91234 56789', 'Female', '2002-01-05', '2024-04-15', 'Pending', 'Hebbal Ring Road, Bengaluru', '+91 91111 22210');

-- 5. Memberships
INSERT INTO Memberships (member_id, plan_id, trainer_id, start_date, end_date, total_amount, status) VALUES
(1, 4, 1, '2024-01-10', '2025-01-09', 13500.00, 'Active'),
(2, 2, 2, '2024-02-01', '2024-05-01', 4000.00, 'Active'),
(3, 3, 3, '2024-01-15', '2024-07-15', 7500.00, 'Active'),
(4, 1, 4, '2024-03-05', '2024-04-05', 1500.00, 'Expired'),
(4, 2, 4, '2024-04-06', '2024-07-06', 4000.00, 'Active'),
(5, 4, 1, '2024-02-18', '2025-02-17', 13500.00, 'Active'),
(6, 2, NULL, '2024-01-22', '2024-04-22', 4000.00, 'Active'),
(7, 1, NULL, '2023-10-10', '2023-11-10', 1500.00, 'Expired'),
(8, 3, 3, '2024-04-01', '2024-10-01', 7500.00, 'Active'),
(9, 1, 2, '2024-04-10', '2024-05-10', 1500.00, 'Active');

-- 6. Payments
INSERT INTO Payments (membership_id, member_id, amount, payment_date, payment_method, payment_status, transaction_id) VALUES
(1, 1, 13500.00, '2024-01-10', 'Credit Card', 'Paid', 'TXN-20240110-001'),
(2, 2, 4000.00, '2024-02-01', 'UPI', 'Paid', 'TXN-20240201-002'),
(3, 3, 7500.00, '2024-01-15', 'Net Banking', 'Paid', 'TXN-20240115-003'),
(4, 4, 1500.00, '2024-03-05', 'Cash', 'Paid', 'TXN-20240305-004'),
(5, 4, 4000.00, '2024-04-06', 'UPI', 'Paid', 'TXN-20240406-005'),
(6, 5, 13500.00, '2024-02-18', 'Debit Card', 'Paid', 'TXN-20240218-006'),
(7, 6, 4000.00, '2024-01-22', 'UPI', 'Paid', 'TXN-20240122-007'),
(8, 7, 1500.00, '2023-10-10', 'Cash', 'Paid', 'TXN-20231010-008'),
(9, 8, 7500.00, '2024-04-01', 'Credit Card', 'Paid', 'TXN-20240401-009'),
(10, 9, 1500.00, '2024-04-10', 'UPI', 'Paid', 'TXN-20240410-010');

-- 7. Attendance
INSERT INTO Attendance (member_id, date, check_in_time, check_out_time, status) VALUES
(1, CURRENT_DATE, '06:15:00', '07:45:00', 'Present'),
(2, CURRENT_DATE, '07:00:00', '08:15:00', 'Present'),
(3, CURRENT_DATE, '06:30:00', NULL, 'Present'),
(5, CURRENT_DATE, '08:00:00', NULL, 'Present'),
(8, CURRENT_DATE, '08:30:00', '09:40:00', 'Present'),
(1, CURRENT_DATE - INTERVAL '1 day', '06:10:00', '07:35:00', 'Present'),
(2, CURRENT_DATE - INTERVAL '1 day', '07:05:00', '08:20:00', 'Present'),
(3, CURRENT_DATE - INTERVAL '1 day', '06:40:00', '07:50:00', 'Present'),
(4, CURRENT_DATE - INTERVAL '1 day', '08:00:00', '09:15:00', 'Present'),
(6, CURRENT_DATE - INTERVAL '1 day', '18:30:00', '19:45:00', 'Present');

-- 8. Audit_Log seed records
INSERT INTO Audit_Log (table_name, action_type, record_id, details) VALUES
('System', 'INSERT', 1, 'Initial system bootstrap and PostgreSQL database schema created'),
('Memberships', 'INSERT', 1, 'Trigger verified: Auto-activated member ID 1 for Annual VIP plan'),
('Payments', 'INSERT', 1, 'Trigger verified: Payment TXN-20240110-001 logged to audit ledger');

-- Reset sequences so subsequent INSERTs do not collide with seed IDs
SELECT setval('admins_admin_id_seq', (SELECT MAX(admin_id) FROM Admins));
SELECT setval('members_member_id_seq', (SELECT MAX(member_id) FROM Members));
SELECT setval('trainers_trainer_id_seq', (SELECT MAX(trainer_id) FROM Trainers));
SELECT setval('membership_plans_plan_id_seq', (SELECT MAX(plan_id) FROM Membership_Plans));
SELECT setval('memberships_membership_id_seq', (SELECT MAX(membership_id) FROM Memberships));
SELECT setval('payments_payment_id_seq', (SELECT MAX(payment_id) FROM Payments));
SELECT setval('attendance_attendance_id_seq', (SELECT MAX(attendance_id) FROM Attendance));
SELECT setval('audit_log_log_id_seq', (SELECT MAX(log_id) FROM Audit_Log));
