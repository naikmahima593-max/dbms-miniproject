import { pool } from '../config/db.js';

// GET Database Views demonstration
export const getViewsData = async (req, res) => {
  try {
    const { view } = req.query;

    if (view === 'active_memberships') {
      const [data] = await pool.query('SELECT * FROM vw_active_memberships');
      return res.json({
        success: true,
        view_name: 'vw_active_memberships',
        description: 'Multi-table INNER and LEFT JOIN computing active plans, assigned trainers, and remaining days',
        sql: `SELECT * FROM vw_active_memberships;`,
        count: data.length,
        data,
      });
    }

    if (view === 'attendance_summary') {
      const [data] = await pool.query('SELECT * FROM vw_member_attendance_summary ORDER BY total_visits DESC');
      return res.json({
        success: true,
        view_name: 'vw_member_attendance_summary',
        description: 'LEFT JOIN with GROUP BY and aggregate functions (COUNT, MAX, MIN visit dates)',
        sql: `SELECT * FROM vw_member_attendance_summary ORDER BY total_visits DESC;`,
        count: data.length,
        data,
      });
    }

    if (view === 'revenue_summary') {
      const [data] = await pool.query('SELECT * FROM vw_revenue_summary');
      return res.json({
        success: true,
        view_name: 'vw_revenue_summary',
        description: 'INNER JOIN grouped by plan with financial aggregates (SUM, AVG, MIN, MAX)',
        sql: `SELECT * FROM vw_revenue_summary;`,
        count: data.length,
        data,
      });
    }

    if (view === 'trainer_roster') {
      const [data] = await pool.query('SELECT * FROM vw_trainer_roster');
      return res.json({
        success: true,
        view_name: 'vw_trainer_roster',
        description: 'Trainers with aggregated count of currently assigned active members',
        sql: `SELECT * FROM vw_trainer_roster;`,
        count: data.length,
        data,
      });
    }

    // Default: return all 4 views summary
    const [active] = await pool.query('SELECT * FROM vw_active_memberships LIMIT 5');
    const [att] = await pool.query('SELECT * FROM vw_member_attendance_summary LIMIT 5');
    const [rev] = await pool.query('SELECT * FROM vw_revenue_summary');
    const [trainers] = await pool.query('SELECT * FROM vw_trainer_roster');

    res.json({
      success: true,
      data: {
        active_memberships: active,
        attendance_summary: att,
        revenue_summary: rev,
        trainer_roster: trainers,
      },
    });
  } catch (error) {
    console.error('Error fetching views:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET Joins demonstration (INNER JOIN vs LEFT JOIN comparison)
export const getJoinsComparison = async (req, res) => {
  try {
    // 1. INNER JOIN Query
    const innerSql = `
      SELECT 
        mem.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone,
        p.plan_name,
        m.start_date,
        m.end_date,
        m.status AS membership_status
      FROM Members mem
      INNER JOIN Memberships m ON mem.member_id = m.member_id
      INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
      ORDER BY mem.member_id ASC
    `;
    const [innerResults] = await pool.query(innerSql);

    // 2. LEFT JOIN Query
    const leftSql = `
      SELECT 
        mem.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone,
        COALESCE(p.plan_name, 'NO PLAN ASSIGNED') AS plan_name,
        m.start_date,
        m.end_date,
        COALESCE(m.status, 'None') AS membership_status
      FROM Members mem
      LEFT JOIN Memberships m ON mem.member_id = m.member_id
      LEFT JOIN Membership_Plans p ON m.plan_id = p.plan_id
      ORDER BY mem.member_id ASC
    `;
    const [leftResults] = await pool.query(leftSql);

    res.json({
      success: true,
      data: {
        inner_join: {
          concept: 'INNER JOIN: Returns ONLY records that have matching values in both tables (members who have a membership)',
          sql: innerSql.trim(),
          count: innerResults.length,
          results: innerResults,
        },
        left_join: {
          concept: 'LEFT JOIN: Returns ALL records from left table (Members), and matched records from right (Memberships). Unmatched rows show NULL',
          sql: leftSql.trim(),
          count: leftResults.length,
          results: leftResults,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET Aggregates demonstration (COUNT, SUM, AVG, MIN, MAX with GROUP BY & ORDER BY)
export const getAggregatesDemo = async (req, res) => {
  try {
    // 1. Payment Aggregates by Method
    const sqlPayments = `
      SELECT 
        payment_method,
        COUNT(payment_id) AS total_transactions,
        SUM(amount) AS total_amount,
        ROUND(AVG(amount), 2) AS average_amount,
        MIN(amount) AS minimum_amount,
        MAX(amount) AS maximum_amount
      FROM Payments
      WHERE payment_status = 'Paid'
      GROUP BY payment_method
      ORDER BY total_amount DESC
    `;
    const [paymentsByMethod] = await pool.query(sqlPayments);

    // 2. Trainer Salaries Aggregates by Specialty
    const sqlTrainers = `
      SELECT 
        specialty,
        COUNT(trainer_id) AS trainer_count,
        SUM(salary) AS total_payroll,
        ROUND(AVG(salary), 2) AS avg_salary,
        MIN(salary) AS min_salary,
        MAX(salary) AS max_salary,
        ROUND(AVG(experience_years), 1) AS avg_experience
      FROM Trainers
      GROUP BY specialty
      ORDER BY avg_salary DESC
    `;
    const [trainersBySpecialty] = await pool.query(sqlTrainers);

    // 3. Plan Enrollment Aggregates
    const sqlPlans = `
      SELECT 
        p.plan_name,
        p.price,
        p.duration_months,
        COUNT(m.membership_id) AS total_enrolled,
        COALESCE(SUM(m.total_amount), 0) AS total_revenue_generated
      FROM Membership_Plans p
      LEFT JOIN Memberships m ON p.plan_id = m.plan_id
      GROUP BY p.plan_id, p.plan_name, p.price, p.duration_months
      ORDER BY total_revenue_generated DESC
    `;
    const [plansEnrolled] = await pool.query(sqlPlans);

    res.json({
      success: true,
      data: {
        payments_by_method: {
          sql: sqlPayments.trim(),
          results: paymentsByMethod,
        },
        trainers_by_specialty: {
          sql: sqlTrainers.trim(),
          results: trainersBySpecialty,
        },
        plans_enrolled: {
          sql: sqlPlans.trim(),
          results: plansEnrolled,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET Subqueries demonstration
export const getSubqueriesDemo = async (req, res) => {
  try {
    // Subquery 1: Members who paid more than the overall average payment
    const sqlAboveAvg = `
      SELECT 
        mem.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.email,
        pay.amount,
        pay.payment_date,
        pay.payment_method
      FROM Payments pay
      INNER JOIN Members mem ON pay.member_id = mem.member_id
      WHERE pay.amount > (SELECT AVG(amount) FROM Payments WHERE payment_status = 'Paid')
      ORDER BY pay.amount DESC
    `;
    const [aboveAvgResults] = await pool.query(sqlAboveAvg);

    // Subquery 2: Members with NO attendance record (NOT IN subquery)
    const sqlNeverAttended = `
      SELECT 
        member_id,
        CONCAT(first_name, ' ', last_name) AS member_name,
        email,
        phone,
        join_date,
        status
      FROM Members
      WHERE member_id NOT IN (
        SELECT DISTINCT member_id 
        FROM Attendance
      )
    `;
    const [neverAttendedResults] = await pool.query(sqlNeverAttended);

    // Subquery 3: Correlated subquery for total visits inline
    const sqlCorrelated = `
      SELECT 
        mem.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone,
        (SELECT COUNT(*) FROM Attendance a WHERE a.member_id = mem.member_id) AS attendance_count,
        (SELECT COALESCE(SUM(amount), 0) FROM Payments p WHERE p.member_id = mem.member_id AND p.payment_status = 'Paid') AS total_spent
      FROM Members mem
      ORDER BY attendance_count DESC
      LIMIT 10
    `;
    const [correlatedResults] = await pool.query(sqlCorrelated);

    res.json({
      success: true,
      data: {
        above_average_payments: {
          title: 'Single-Row Subquery with WHERE amount > (SELECT AVG...)',
          explanation: 'Finds payments strictly greater than the average of all gym payments.',
          sql: sqlAboveAvg.trim(),
          results: aboveAvgResults,
        },
        never_attended_members: {
          title: 'Multi-Row Subquery with NOT IN (SELECT DISTINCT...)',
          explanation: 'Identifies members who have enrolled but never once logged an attendance check-in.',
          sql: sqlNeverAttended.trim(),
          results: neverAttendedResults,
        },
        correlated_subquery: {
          title: 'Correlated Subquery in SELECT clause',
          explanation: 'Executes an inner query for each outer member row calculating attendance count and total expenditure.',
          sql: sqlCorrelated.trim(),
          results: correlatedResults,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET Triggers & Assertions demonstration
export const getTriggersAndAuditData = async (req, res) => {
  try {
    // 1. Fetch Audit Logs created by Triggers
    const [auditLogs] = await pool.query(
      'SELECT * FROM Audit_Log ORDER BY log_id DESC LIMIT 20'
    );

    // 2. Query information_schema to get live trigger status
    let dbTriggers = [];
    try {
      const [rows] = await pool.query(`
        SELECT 
          trigger_name, 
          event_manipulation, 
          event_object_table, 
          action_timing, 
          action_statement
        FROM information_schema.triggers
        WHERE trigger_schema = 'public'
      `);
      dbTriggers = rows || [];
    } catch (e) {
      dbTriggers = [];
    }

    res.json({
      success: true,
      data: {
        theory: {
          assertion_vs_trigger: 'In SQL standard (SQL-92), CREATE ASSERTION is a schema-level constraint for multi-table predicates. However, MySQL 8.0 (like PostgreSQL and Oracle) does NOT support CREATE ASSERTION. Instead, MySQL enforces assertions using table CHECK constraints and BEFORE INSERT/UPDATE Triggers with SIGNAL SQLSTATE "45000".',
          trigger_purpose: 'Triggers automatically execute in response to INSERT, UPDATE, or DELETE events, providing business logic automation and audit trails.',
        },
        triggers: [
          {
            name: 'trg_after_membership_insert',
            type: 'AFTER INSERT ON Memberships',
            role: 'Business Automation Trigger',
            purpose: 'When a new membership is created, automatically updates Members.status = "Active" and logs the event in Audit_Log.',
            sql: `CREATE TRIGGER trg_after_membership_insert
AFTER INSERT ON Memberships
FOR EACH ROW
BEGIN
    UPDATE Members SET status = 'Active' WHERE member_id = NEW.member_id;
    INSERT INTO Audit_Log (table_name, action_type, record_id, details)
    VALUES ('Memberships', 'INSERT', NEW.membership_id, 
            CONCAT('Auto-activated member ID ', NEW.member_id, ' for plan ID ', NEW.plan_id));
END;`,
          },
          {
            name: 'trg_assertion_membership_dates',
            type: 'BEFORE INSERT ON Memberships',
            role: 'Assertion Enforcement Trigger',
            purpose: 'Emulates schema Assertion: Ensures end_date > start_date. Aborts transaction and raises error with SIGNAL SQLSTATE "45000".',
            sql: `CREATE TRIGGER trg_assertion_membership_dates
BEFORE INSERT ON Memberships
FOR EACH ROW
BEGIN
    IF NEW.end_date <= NEW.start_date THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Assertion Violation: Membership end_date must be strictly after start_date!';
    END IF;
END;`,
          },
          {
            name: 'trg_audit_membership_update',
            type: 'AFTER UPDATE ON Memberships',
            role: 'Audit Trail Trigger',
            purpose: 'Detects whenever a membership status changes (e.g. Active -> Expired) and writes an immutable record to Audit_Log.',
            sql: `CREATE TRIGGER trg_audit_membership_update
AFTER UPDATE ON Memberships
FOR EACH ROW
BEGIN
    IF OLD.status != NEW.status THEN
        INSERT INTO Audit_Log (table_name, action_type, record_id, details)
        VALUES ('Memberships', 'UPDATE', NEW.membership_id, 
                CONCAT('Membership status changed from "', OLD.status, '" to "', NEW.status, '"'));
    END IF;
END;`,
          },
          {
            name: 'trg_after_payment_status',
            type: 'AFTER INSERT ON Payments',
            role: 'Payment Synchronization Trigger',
            purpose: 'When a payment is marked "Paid", automatically logs the payment verification to Audit_Log.',
            sql: `CREATE TRIGGER trg_after_payment_status
AFTER INSERT ON Payments
FOR EACH ROW
BEGIN
    IF NEW.payment_status = 'Paid' THEN
        INSERT INTO Audit_Log (table_name, action_type, record_id, details)
        VALUES ('Payments', 'INSERT', NEW.payment_id,
                CONCAT('Payment of Rs.', NEW.amount, ' verified via ', NEW.payment_method, ' (TXN: ', NEW.transaction_id, ')'));
    END IF;
END;`,
          },
        ],
        active_triggers_in_mysql: dbTriggers,
        audit_logs: auditLogs,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
