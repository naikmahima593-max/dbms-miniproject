-- =====================================================================
-- GYM MANAGEMENT SYSTEM - DATABASE SCHEMA & SAMPLE DATA
-- DBMS Mini-Project | MySQL 8.0
-- =====================================================================

-- Step 1: Create Database
CREATE DATABASE IF NOT EXISTS gym_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gym_db;

-- Step 2: Drop Tables in reverse dependency order (if they exist)
DROP TABLE IF EXISTS Audit_Log;
DROP TABLE IF EXISTS Attendance;
DROP TABLE IF EXISTS Payments;
DROP TABLE IF EXISTS Memberships;
DROP TABLE IF EXISTS Membership_Plans;
DROP TABLE IF EXISTS Trainers;
DROP TABLE IF EXISTS Members;
DROP TABLE IF EXISTS Admins;

-- Drop Views if they exist
DROP VIEW IF EXISTS vw_active_memberships;
DROP VIEW IF EXISTS vw_member_attendance_summary;
DROP VIEW IF EXISTS vw_revenue_summary;
DROP VIEW IF EXISTS vw_trainer_roster;

-- Drop Triggers if they exist
DROP TRIGGER IF EXISTS trg_after_membership_insert;
DROP TRIGGER IF EXISTS trg_assertion_membership_dates;
DROP TRIGGER IF EXISTS trg_audit_membership_update;
DROP TRIGGER IF EXISTS trg_after_payment_status;

-- =====================================================================
-- TABLE 1: Admins
-- Purpose: Authentication and administration access
-- =====================================================================
CREATE TABLE Admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('Super Admin', 'Admin', 'Staff') DEFAULT 'Admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================================
-- TABLE 2: Members
-- Purpose: Stores gym members personal and contact details
-- =====================================================================
CREATE TABLE Members (
    member_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    date_of_birth DATE NOT NULL,
    join_date DATE NOT NULL,
    status ENUM('Active', 'Inactive', 'Pending') DEFAULT 'Active',
    address VARCHAR(255),
    emergency_contact VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================================
-- TABLE 3: Trainers
-- Purpose: Certified gym instructors and their specializations
-- =====================================================================
CREATE TABLE Trainers (
    trainer_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL UNIQUE,
    specialty VARCHAR(100) NOT NULL,
    experience_years INT NOT NULL DEFAULT 1 CHECK (experience_years >= 0),
    salary DECIMAL(10,2) NOT NULL CHECK (salary >= 0),
    hire_date DATE NOT NULL,
    status ENUM('Active', 'On Leave', 'Inactive') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================================
-- TABLE 4: Membership_Plans
-- Purpose: Gym plan tiers (Monthly, Quarterly, Half-Yearly, Yearly)
-- =====================================================================
CREATE TABLE Membership_Plans (
    plan_id INT AUTO_INCREMENT PRIMARY KEY,
    plan_name VARCHAR(50) NOT NULL UNIQUE,
    duration_months INT NOT NULL CHECK (duration_months > 0),
    price DECIMAL(10,2) NOT NULL CHECK (price >= 0),
    description TEXT,
    status ENUM('Active', 'Inactive', 'Expired') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================================
-- TABLE 5: Memberships
-- Purpose: Subscriptions assigned to members linking plan and trainer
-- Relationships: Many-to-One with Members, Membership_Plans, Trainers
-- =====================================================================
CREATE TABLE Memberships (
    membership_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NOT NULL,
    plan_id INT NOT NULL,
    trainer_id INT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL CHECK (total_amount >= 0),
    status ENUM('Active', 'Expired', 'Cancelled', 'Pending') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_memberships_member FOREIGN KEY (member_id) 
        REFERENCES Members(member_id) ON DELETE CASCADE,
    CONSTRAINT fk_memberships_plan FOREIGN KEY (plan_id) 
        REFERENCES Membership_Plans(plan_id) ON DELETE RESTRICT,
    CONSTRAINT fk_memberships_trainer FOREIGN KEY (trainer_id) 
        REFERENCES Trainers(trainer_id) ON DELETE SET NULL,
    CONSTRAINT chk_dates CHECK (end_date >= start_date)
) ENGINE=InnoDB;

-- =====================================================================
-- TABLE 6: Payments
-- Purpose: Financial records of transactions for memberships
-- =====================================================================
CREATE TABLE Payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    membership_id INT NOT NULL,
    member_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    payment_date DATE NOT NULL,
    payment_method ENUM('Cash', 'Credit Card', 'Debit Card', 'UPI', 'Net Banking') NOT NULL,
    payment_status ENUM('Paid', 'Pending', 'Failed', 'Refunded') DEFAULT 'Paid',
    transaction_id VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_membership FOREIGN KEY (membership_id) 
        REFERENCES Memberships(membership_id) ON DELETE CASCADE,
    CONSTRAINT fk_payments_member FOREIGN KEY (member_id) 
        REFERENCES Members(member_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- TABLE 7: Attendance
-- Purpose: Logs daily check-in and check-out timestamps of members
-- =====================================================================
CREATE TABLE Attendance (
    attendance_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id INT NULL,
    trainer_id INT NULL,
    date DATE NOT NULL,
    check_in_time TIME NOT NULL,
    check_out_time TIME NULL,
    status ENUM('Present', 'Late', 'Half-Day') DEFAULT 'Present',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_attendance_member FOREIGN KEY (member_id) 
        REFERENCES Members(member_id) ON DELETE CASCADE,
    CONSTRAINT fk_attendance_trainer FOREIGN KEY (trainer_id) 
        REFERENCES Trainers(trainer_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- TABLE 8: Audit_Log (Triggers & System Auditing)
-- Purpose: Records automatic actions triggered by business rules & events
-- =====================================================================
CREATE TABLE Audit_Log (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    table_name VARCHAR(50) NOT NULL,
    action_type ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    record_id INT NOT NULL,
    details TEXT,
    logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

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
-- Demonstrates: Multi-table INNER & LEFT JOIN, Date arithmetic, Computed columns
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
    DATEDIFF(m.end_date, CURDATE()) AS days_remaining,
    m.total_amount,
    m.status AS membership_status
FROM Memberships m
INNER JOIN Members mem ON m.member_id = mem.member_id
INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
LEFT JOIN Trainers t ON m.trainer_id = t.trainer_id
WHERE m.status = 'Active';

-- VIEW 2: Member Attendance Summary
-- Demonstrates: LEFT JOIN, GROUP BY, Aggregate functions (COUNT, MAX, MIN)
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
-- Demonstrates: INNER JOIN, GROUP BY, Aggregate functions (SUM, COUNT, AVG)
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
-- Demonstrates: LEFT JOIN with conditional aggregation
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
-- TRIGGERS & ASSERTIONS (DBMS ADVANCED REQUIREMENT)
-- =====================================================================

-- TRIGGER 1: Business Automation Trigger
-- When a membership is created, automatically sets member status to 'Active'
-- and writes an audit event into Audit_Log
DELIMITER //
CREATE TRIGGER trg_after_membership_insert
AFTER INSERT ON Memberships
FOR EACH ROW
BEGIN
    UPDATE Members 
    SET status = 'Active' 
    WHERE member_id = NEW.member_id;
    
    INSERT INTO Audit_Log (table_name, action_type, record_id, details)
    VALUES ('Memberships', 'INSERT', NEW.membership_id, 
            CONCAT('Auto-activated member ID ', NEW.member_id, ' for plan ID ', NEW.plan_id));
END;
//
DELIMITER ;

-- TRIGGER 2: Complex Assertion Enforcement Trigger
-- Enforces Assertion: 'Membership end_date must be strictly after start_date'
-- In MySQL 8.0, CREATE ASSERTION is not supported; triggers with SIGNAL SQLSTATE '45000'
-- are the standard industrial way to enforce multi-attribute schema-level assertions.
DELIMITER //
CREATE TRIGGER trg_assertion_membership_dates
BEFORE INSERT ON Memberships
FOR EACH ROW
BEGIN
    IF NEW.end_date <= NEW.start_date THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Assertion Violation: Membership end_date must be strictly after start_date!';
    END IF;
END;
//
DELIMITER ;

-- TRIGGER 3: Audit Trail Trigger
-- When membership status changes (e.g. Active -> Expired/Cancelled), automatically logs the change
DELIMITER //
CREATE TRIGGER trg_audit_membership_update
AFTER UPDATE ON Memberships
FOR EACH ROW
BEGIN
    IF OLD.status != NEW.status THEN
        INSERT INTO Audit_Log (table_name, action_type, record_id, details)
        VALUES ('Memberships', 'UPDATE', NEW.membership_id, 
                CONCAT('Membership status changed from "', OLD.status, '" to "', NEW.status, '"'));
    END IF;
END;
//
DELIMITER ;

-- TRIGGER 4: Payment Verification Trigger
-- Automatically records verified payments in the Audit_Log table
DELIMITER //
CREATE TRIGGER trg_after_payment_status
AFTER INSERT ON Payments
FOR EACH ROW
BEGIN
    IF NEW.payment_status = 'Paid' THEN
        INSERT INTO Audit_Log (table_name, action_type, record_id, details)
        VALUES ('Payments', 'INSERT', NEW.payment_id,
                CONCAT('Payment of Rs.', NEW.amount, ' verified via ', NEW.payment_method, ' (TXN: ', NEW.transaction_id, ')'));
    END IF;
END;
//
DELIMITER ;

-- TRIGGER 5: Age Restriction Enforcement Trigger (Age >= 18)
DELIMITER //
CREATE TRIGGER trg_enforce_member_age
BEFORE INSERT ON Members
FOR EACH ROW
BEGIN
    IF NEW.date_of_birth > DATE_SUB(CURDATE(), INTERVAL 18 YEAR) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Age restriction violation: Member must be at least 18 years of age.';
    END IF;
END;
//
DELIMITER ;

-- TRIGGER 6: Single Coach Assignment Assertion Trigger
-- Enforces Assertion: 'A member must remain assigned to a single coach until their active subscription ends'
DELIMITER //
CREATE TRIGGER trg_assertion_single_coach
BEFORE INSERT ON Memberships
FOR EACH ROW
BEGIN
    DECLARE v_existing_coach_id INT DEFAULT NULL;
    
    IF NEW.trainer_id IS NOT NULL AND NEW.status = 'Active' AND NEW.end_date >= CURDATE() THEN
        SELECT m.trainer_id
        INTO v_existing_coach_id
        FROM Memberships m
        WHERE m.member_id = NEW.member_id
          AND m.status = 'Active'
          AND m.end_date >= CURDATE()
          AND m.trainer_id IS NOT NULL
        ORDER BY m.end_date DESC
        LIMIT 1;
        
        IF v_existing_coach_id IS NOT NULL AND v_existing_coach_id != NEW.trainer_id THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Assertion Violation: Member is already assigned to an active coach. A member must remain assigned to a single coach until their subscription ends!';
        END IF;
    END IF;
END;
//
DELIMITER ;


-- =====================================================================
-- SAMPLE DATA INSERTION (FOR TESTING & DEMONSTRATION)
-- =====================================================================

-- 1. Admins
-- Password for all seed admins is: admin123 (hashed with bcrypt $2a$10$w... or fallback)
INSERT INTO Admins (username, email, password_hash, full_name, role) VALUES
('admin', 'admin@ironpulse.com', '$2a$10$7Z7Wk8kPv6vP/3Z3q.bUe.jV9r6p0R1G5Z7V8bB9x0c1e2f3g4h5i', 'System Administrator', 'Super Admin'),
('fitness_manager', 'manager@ironpulse.com', '$2a$10$7Z7Wk8kPv6vP/3Z3q.bUe.jV9r6p0R1G5Z7V8bB9x0c1e2f3g4h5i', 'Rajesh Sharma', 'Admin');

-- 2. Membership Plans (Monthly, Quarterly, Half-Yearly, Yearly)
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
-- Linking members to plans and trainers with realistic valid dates
INSERT INTO Memberships (member_id, plan_id, trainer_id, start_date, end_date, total_amount, status) VALUES
(1, 4, 1, '2024-01-10', '2025-01-09', 13500.00, 'Active'), -- Aarav: Annual VIP with Vikram
(2, 2, 2, '2024-02-01', '2024-05-01', 4000.00, 'Active'),  -- Ananya: Quarterly with Priya
(3, 3, 3, '2024-01-15', '2024-07-15', 7500.00, 'Active'),  -- Rohan: Half-Yearly with Rahul
(4, 1, 4, '2024-03-05', '2024-04-05', 1500.00, 'Expired'), -- Kavita: Monthly (Expired)
(4, 2, 4, '2024-04-06', '2024-07-06', 4000.00, 'Active'),  -- Kavita: Renewed Quarterly
(5, 4, 1, '2024-02-18', '2025-02-17', 13500.00, 'Active'), -- Dev: Annual VIP with Vikram
(6, 2, NULL, '2024-01-22', '2024-04-22', 4000.00, 'Active'),-- Meera: Quarterly without trainer
(7, 1, NULL, '2023-10-10', '2023-11-10', 1500.00, 'Expired'),-- Aditya: Expired
(8, 3, 3, '2024-04-01', '2024-10-01', 7500.00, 'Active'),  -- Pooja: Half-Yearly with Rahul
(9, 1, 2, '2024-04-10', '2024-05-10', 1500.00, 'Active');  -- Karan: Monthly with Priya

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

-- 7. Attendance (Realistic recent and today check-ins)
INSERT INTO Attendance (member_id, date, check_in_time, check_out_time, status) VALUES
(1, CURDATE(), '06:15:00', '07:45:00', 'Present'),
(2, CURDATE(), '07:00:00', '08:15:00', 'Present'),
(3, CURDATE(), '06:30:00', NULL, 'Present'),       -- Currently working out
(5, CURDATE(), '08:00:00', NULL, 'Present'),       -- Currently working out
(8, CURDATE(), '08:30:00', '09:40:00', 'Present'),
(1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '06:10:00', '07:35:00', 'Present'),
(2, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '07:05:00', '08:20:00', 'Present'),
(3, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '06:45:00', '08:00:00', 'Present'),
(4, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '17:30:00', '18:45:00', 'Present'),
(5, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '08:10:00', '09:25:00', 'Present'),
(6, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '18:00:00', '19:15:00', 'Present'),
(9, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '07:15:00', '08:30:00', 'Present'),
(1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '06:20:00', '07:50:00', 'Present'),
(2, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '07:10:00', '08:15:00', 'Present'),
(3, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '06:35:00', '07:55:00', 'Present'),
(4, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '17:45:00', '19:00:00', 'Present'),
(8, DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:20:00', '09:30:00', 'Present'),
(1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '06:15:00', '07:30:00', 'Present'),
(5, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '08:05:00', '09:20:00', 'Present'),
(6, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '18:10:00', '19:25:00', 'Present');


-- =====================================================================
-- DBMS MINI-PROJECT SHOWCASE & VIVA DEMONSTRATION QUERIES
-- =====================================================================

-- DEMO 1: INSERT, UPDATE, DELETE & SELECT
-- ---------------------------------------------------------------------
-- SELECT:
-- SELECT * FROM Members WHERE status = 'Active';
-- UPDATE:
-- UPDATE Members SET phone = '+91 99999 88888' WHERE member_id = 1;
-- DELETE:
-- DELETE FROM Attendance WHERE attendance_id = 999;

-- DEMO 2: INNER JOIN
-- Retrieve members who have an active membership with their plan and trainer
-- SELECT 
--     m.membership_id,
--     mem.first_name,
--     mem.last_name,
--     p.plan_name,
--     p.price,
--     t.first_name AS trainer_first_name
-- FROM Memberships m
-- INNER JOIN Members mem ON m.member_id = mem.member_id
-- INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
-- INNER JOIN Trainers t ON m.trainer_id = t.trainer_id;

-- DEMO 3: LEFT JOIN
-- Retrieve ALL members and any membership they might have (including members without a membership)
-- SELECT 
--     mem.member_id,
--     mem.first_name,
--     mem.last_name,
--     m.membership_id,
--     COALESCE(m.status, 'No Membership') AS membership_status
-- FROM Members mem
-- LEFT JOIN Memberships m ON mem.member_id = m.member_id;

-- DEMO 4: GROUP BY and ORDER BY with Aggregates (COUNT, SUM, AVG, MIN, MAX)
-- Calculate total revenue, transaction count, average amount, min and max by payment method
-- SELECT 
--     payment_method,
--     COUNT(*) AS total_transactions,
--     SUM(amount) AS total_amount_collected,
--     ROUND(AVG(amount), 2) AS average_transaction_value,
--     MIN(amount) AS minimum_payment,
--     MAX(amount) AS maximum_payment
-- FROM Payments
-- WHERE payment_status = 'Paid'
-- GROUP BY payment_method
-- ORDER BY total_amount_collected DESC;

-- DEMO 5: SUBQUERIES
-- 5A. Single-row subquery: Find members whose total payments exceed the average payment
-- SELECT 
--     mem.member_id,
--     CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
--     pay.amount
-- FROM Payments pay
-- JOIN Members mem ON pay.member_id = mem.member_id
-- WHERE pay.amount > (SELECT AVG(amount) FROM Payments);

-- 5B. NOT IN Subquery: Find members who have never attended a workout session
-- SELECT member_id, first_name, last_name, email, phone
-- FROM Members
-- WHERE member_id NOT IN (SELECT DISTINCT member_id FROM Attendance);

-- 5C. Correlated Subquery: Count total attendance for each member inline
-- SELECT 
--     mem.member_id,
--     CONCAT(mem.first_name, ' ', mem.last_name) AS full_name,
--     (SELECT COUNT(*) FROM Attendance a WHERE a.member_id = mem.member_id) AS visit_count
-- FROM Members mem
-- ORDER BY visit_count DESC;

-- =====================================================================
-- DATABASE NORMALIZATION SUMMARY
-- =====================================================================
-- 1NF (First Normal Form):
--   - Each table has a defined Primary Key (member_id, plan_id, etc.).
--   - All attributes contain atomic (indivisible) values. No multi-valued attributes
--     (e.g., phones are stored in single atomic columns or normalized).
--   - No repeating groups of columns.
--
-- 2NF (Second Normal Form):
--   - Satisfies 1NF.
--   - All non-key attributes are fully functionally dependent on the entire primary key.
--   - No partial dependencies (since all tables use single-column surrogate primary keys).
--
-- 3NF (Third Normal Form):
--   - Satisfies 2NF.
--   - No transitive dependencies (e.g., plan price and duration depend strictly on plan_id,
--     not duplicated inside Memberships table; member contact details depend on member_id).
--   - Foreign keys maintain referential integrity without data duplication.
-- =====================================================================
