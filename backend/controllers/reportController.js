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
          {
            name: 'trg_enforce_member_age',
            type: 'BEFORE INSERT OR UPDATE ON Members',
            role: 'Age Restriction Enforcement Trigger (Age ≥ 18)',
            purpose: 'Enforces business rule: All members must be at least 18 years old. Aborts transaction if date_of_birth indicates under 18 years.',
            sql: `CREATE TRIGGER trg_enforce_member_age
BEFORE INSERT OR UPDATE ON Members
FOR EACH ROW
BEGIN
    IF NEW.date_of_birth > (CURRENT_DATE - INTERVAL '18 years') THEN
        RAISE EXCEPTION 'Age restriction violation: Gym members must be at least 18 years old.';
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

// GET Objectives & Formal Report Generator
export const generateCustomReport = async (req, res) => {
  try {
    const { report_type = 'monthly_attendance', month = new Date().toISOString().slice(0, 7), start_date, end_date } = req.query;

    let title = '';
    let subtitle = '';
    let columns = [];
    let rows = [];
    let summary = {};

    if (report_type === 'monthly_attendance') {
      title = `Monthly Gym Attendance Audit Report (${month})`;
      subtitle = `Complete record of gym floor attendance and member check-in frequency for the month of ${month}`;
      columns = [
        { key: 'attendee_name', label: 'Attendee Name' },
        { key: 'attendee_type', label: 'Role' },
        { key: 'phone', label: 'Contact Phone' },
        { key: 'days_present', label: 'Days Attended' },
        { key: 'first_visit', label: 'First Visit' },
        { key: 'last_visit', label: 'Latest Visit' },
      ];

      const [memberData] = await pool.query(`
        SELECT 
          CONCAT(m.first_name, ' ', m.last_name) AS attendee_name,
          'Member' AS attendee_type,
          m.phone,
          COUNT(a.attendance_id) AS days_present,
          MIN(a.date) AS first_visit,
          MAX(a.date) AS last_visit
        FROM Members m
        INNER JOIN Attendance a ON m.member_id = a.member_id
        WHERE TO_CHAR(a.date, 'YYYY-MM') = ?
        GROUP BY m.member_id, m.first_name, m.last_name, m.phone
      `, [month]);

      const [trainerData] = await pool.query(`
        SELECT 
          CONCAT('Coach ', t.first_name, ' ', t.last_name) AS attendee_name,
          'Trainer' AS attendee_type,
          t.phone,
          COUNT(a.attendance_id) AS days_present,
          MIN(a.date) AS first_visit,
          MAX(a.date) AS last_visit
        FROM Trainers t
        INNER JOIN Attendance a ON t.trainer_id = a.trainer_id
        WHERE TO_CHAR(a.date, 'YYYY-MM') = ?
        GROUP BY t.trainer_id, t.first_name, t.last_name, t.phone
      `, [month]);

      rows = [...memberData, ...trainerData];
      summary = {
        total_attendees: rows.length,
        total_gym_visits: rows.reduce((acc, r) => acc + Number(r.days_present || 0), 0),
        report_period: month,
      };
    } else if (report_type === 'active_memberships') {
      title = 'Active Subscriptions & Member Plans Ledger';
      subtitle = 'Comprehensive audit of members, assigned gym tiers, validity periods, and coaches';
      columns = [
        { key: 'member_name', label: 'Member Name' },
        { key: 'plan_name', label: 'Plan Tier' },
        { key: 'trainer_name', label: 'Assigned Coach' },
        { key: 'start_date', label: 'Start Date' },
        { key: 'end_date', label: 'Expiry Date' },
        { key: 'days_remaining', label: 'Days Remaining' },
        { key: 'total_amount', label: 'Amount (INR)' },
        { key: 'membership_status', label: 'Status' },
      ];
      const [memberships] = await pool.query('SELECT * FROM vw_active_memberships ORDER BY start_date DESC');
      rows = memberships;
      summary = {
        total_active_subscriptions: rows.length,
        total_subscription_value: rows.reduce((acc, r) => acc + Number(r.total_amount || 0), 0),
      };
    } else if (report_type === 'revenue_financial') {
      title = 'Financial Transactions & Revenue Audit Report';
      subtitle = 'Detailed accounting ledger of membership payments, verified transaction IDs, and payment methods';
      columns = [
        { key: 'transaction_id', label: 'Transaction ID' },
        { key: 'member_name', label: 'Member Name' },
        { key: 'plan_name', label: 'Plan' },
        { key: 'amount', label: 'Amount (INR)' },
        { key: 'payment_method', label: 'Method' },
        { key: 'payment_date', label: 'Payment Date' },
        { key: 'payment_status', label: 'Status' },
      ];
      let sql = `
        SELECT 
          p.transaction_id,
          CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
          pl.plan_name,
          p.amount,
          p.payment_method,
          p.payment_date,
          p.payment_status
        FROM Payments p
        INNER JOIN Members mem ON p.member_id = mem.member_id
        INNER JOIN Memberships m ON p.membership_id = m.membership_id
        INNER JOIN Membership_Plans pl ON m.plan_id = pl.plan_id
        WHERE 1=1
      `;
      const pParams = [];
      if (start_date) {
        sql += ` AND p.payment_date >= ?`;
        pParams.push(start_date);
      }
      if (end_date) {
        sql += ` AND p.payment_date <= ?`;
        pParams.push(end_date);
      }
      sql += ` ORDER BY p.payment_date DESC`;
      const [payments] = await pool.query(sql, pParams);
      rows = payments;
      summary = {
        total_transactions: rows.length,
        total_revenue: rows.reduce((acc, r) => acc + Number(r.amount || 0), 0),
      };
    } else if (report_type === 'trainer_performance') {
      title = 'Trainer Roster & Athlete Allocation Report';
      subtitle = 'Overview of instructors, specialties, salary brackets, and active client loads';
      columns = [
        { key: 'trainer_id', label: 'ID' },
        { key: 'trainer_name', label: 'Coach Name' },
        { key: 'specialty', label: 'Specialization' },
        { key: 'experience_years', label: 'Experience (Yrs)' },
        { key: 'salary', label: 'Salary (INR)' },
        { key: 'active_trainees', label: 'Assigned Athletes' },
        { key: 'status', label: 'Status' },
      ];
      const [roster] = await pool.query('SELECT * FROM vw_trainer_roster ORDER BY active_trainees DESC');
      rows = roster;
      summary = {
        total_trainers: rows.length,
        total_athletes_coached: rows.reduce((acc, r) => acc + Number(r.active_trainees || 0), 0),
      };
    } else if (report_type === 'audit_security') {
      title = 'System Security & Database Audit Log Report';
      subtitle = 'Immutable ledger of automated actions recorded by SQL triggers and assertions';
      columns = [
        { key: 'log_id', label: 'Log ID' },
        { key: 'table_name', label: 'Target Table' },
        { key: 'action_type', label: 'Action (DML)' },
        { key: 'record_id', label: 'Record ID' },
        { key: 'details', label: 'Audit Details' },
        { key: 'logged_at', label: 'Timestamp' },
      ];
      const [logs] = await pool.query('SELECT * FROM Audit_Log ORDER BY log_id DESC LIMIT 50');
      rows = logs;
      summary = {
        total_audit_events: rows.length,
      };
    }

    res.json({
      success: true,
      report: {
        type: report_type,
        title,
        subtitle,
        generated_at: new Date().toISOString(),
        columns,
        rows,
        summary,
      },
    });
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
