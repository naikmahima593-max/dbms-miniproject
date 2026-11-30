import { pool } from '../config/db.js';

// GET all payments with member and plan details
export const getAllPayments = async (req, res) => {
  try {
    // Access Restriction: Trainers cannot view payments or financial transactions
    if (req.admin && req.admin.user_type === 'Trainer') {
      return res.status(403).json({
        success: false,
        message: 'Access restricted: Trainers cannot access payment records or financial ledgers.',
      });
    }

    const { status, payment_method, member_id } = req.query;

    let query = `
      SELECT 
        pay.payment_id,
        pay.membership_id,
        pay.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone AS member_phone,
        mem.email AS member_email,
        p.plan_name,
        pay.amount,
        pay.payment_date,
        pay.payment_method,
        pay.payment_status,
        pay.transaction_id,
        pay.created_at
      FROM Payments pay
      INNER JOIN Members mem ON pay.member_id = mem.member_id
      INNER JOIN Memberships m ON pay.membership_id = m.membership_id
      INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'All') {
      query += ` AND pay.payment_status = ?`;
      params.push(status);
    }

    if (payment_method && payment_method !== 'All') {
      query += ` AND pay.payment_method = ?`;
      params.push(payment_method);
    }

    // Privacy Protection: Members can ONLY see their own payment transactions
    if (req.admin && req.admin.user_type === 'Member') {
      query += ` AND pay.member_id = ?`;
      params.push(req.admin.admin_id);
    } else if (member_id) {
      query += ` AND pay.member_id = ?`;
      params.push(member_id);
    }

    query += ` ORDER BY pay.payment_id DESC`;

    const [payments] = await pool.query(query, params);
    res.json({ success: true, count: payments.length, data: payments });
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET single payment by ID
export const getPaymentById = async (req, res) => {
  try {
    if (req.admin && req.admin.user_type === 'Trainer') {
      return res.status(403).json({
        success: false,
        message: 'Access restricted: Trainers cannot view payment details.',
      });
    }

    const { id } = req.params;

    const [rows] = await pool.query(`
      SELECT 
        pay.payment_id,
        pay.membership_id,
        pay.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone AS member_phone,
        mem.email AS member_email,
        mem.address AS member_address,
        p.plan_name,
        m.start_date,
        m.end_date,
        pay.amount,
        pay.payment_date,
        pay.payment_method,
        pay.payment_status,
        pay.transaction_id,
        pay.created_at
      FROM Payments pay
      INNER JOIN Members mem ON pay.member_id = mem.member_id
      INNER JOIN Memberships m ON pay.membership_id = m.membership_id
      INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
      WHERE pay.payment_id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST record new payment manually
export const recordPayment = async (req, res) => {
  try {
    if (req.admin && req.admin.user_type === 'Trainer') {
      return res.status(403).json({
        success: false,
        message: 'Access restricted: Trainers cannot record payments.',
      });
    }
    // Security Restriction: Admins cannot manually create payments for members
    if (req.admin && req.admin.user_type === 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Admins cannot create payments for members. Payments are securely initiated only by members when purchasing their desired subscription plan.',
      });
    }

    let {
      membership_id,
      member_id,
      amount,
      payment_date = new Date().toISOString().slice(0, 10),
      payment_method = 'Cash',
      payment_status = 'Paid',
      transaction_id,
    } = req.body;

    if (req.admin && req.admin.user_type === 'Member') {
      member_id = req.admin.admin_id;
    }

    if (!membership_id || !member_id || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Membership ID, Member ID, and Amount are required.',
      });
    }

    const txnId = transaction_id || `TXN-${Date.now().toString().slice(-8)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const [result] = await pool.query(`
      INSERT INTO Payments 
      (membership_id, member_id, amount, payment_date, payment_method, payment_status, transaction_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [membership_id, member_id, amount, payment_date, payment_method, payment_status, txnId]);

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully!',
      payment_id: result.insertId,
      transaction_id: txnId,
    });
  } catch (error) {
    console.error('Error recording payment:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET payment analytics (COUNT, SUM, AVG, MIN, MAX & GROUP BY)
export const getPaymentStats = async (req, res) => {
  try {
    // 1. Overall Aggregates
    const [[aggregates]] = await pool.query(`
      SELECT 
        COUNT(*) AS total_transactions,
        COALESCE(SUM(amount), 0) AS total_revenue,
        COALESCE(ROUND(AVG(amount), 2), 0) AS average_payment,
        COALESCE(MIN(amount), 0) AS min_payment,
        COALESCE(MAX(amount), 0) AS max_payment
      FROM Payments
      WHERE payment_status = 'Paid'
    `);

    // 2. Group by payment method
    const [byMethod] = await pool.query(`
      SELECT 
        payment_method,
        COUNT(*) AS count,
        SUM(amount) AS total
      FROM Payments
      WHERE payment_status = 'Paid'
      GROUP BY payment_method
      ORDER BY total DESC
    `);

    res.json({
      success: true,
      data: {
        aggregates,
        byMethod,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
