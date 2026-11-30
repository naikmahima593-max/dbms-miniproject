import { pool } from '../config/db.js';

// GET all memberships (INNER JOIN Members & Plans, LEFT JOIN Trainers)
export const getAllMemberships = async (req, res) => {
  try {
    const { status, member_id } = req.query;

    // Auto-update expired memberships whose duration has elapsed
    try {
      await pool.query(`
        UPDATE Memberships 
        SET status = 'Expired' 
        WHERE status = 'Active' AND end_date < CURRENT_DATE
      `);
    } catch (syncErr) {
      console.warn('Membership auto-expiry sync note:', syncErr.message);
    }

    let query = `
      SELECT 
        m.membership_id,
        m.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone AS member_phone,
        mem.email AS member_email,
        m.plan_id,
        p.plan_name,
        p.duration_months,
        m.trainer_id,
        COALESCE(CONCAT(t.first_name, ' ', t.last_name), 'Unassigned') AS trainer_name,
        t.specialty AS trainer_specialty,
        m.start_date,
        m.end_date,
        DATEDIFF(m.end_date, CURRENT_DATE) AS days_remaining,
        m.total_amount,
        CASE 
          WHEN m.end_date < CURRENT_DATE THEN 'Expired' 
          ELSE m.status 
        END AS status,
        CASE 
          WHEN m.end_date < CURRENT_DATE OR m.status = 'Expired' THEN 1 
          ELSE 0 
        END AS is_expired,
        m.created_at
      FROM Memberships m
      INNER JOIN Members mem ON m.member_id = mem.member_id
      INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
      LEFT JOIN Trainers t ON m.trainer_id = t.trainer_id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'All') {
      if (status === 'Expired') {
        query += ` AND (m.status = 'Expired' OR m.end_date < CURRENT_DATE)`;
      } else if (status === 'Active') {
        query += ` AND m.status = 'Active' AND m.end_date >= CURRENT_DATE`;
      } else {
        query += ` AND m.status = ?`;
        params.push(status);
      }
    }

    // Privacy Protection: Members see only their own plan, Trainers see only members who chose them
    if (req.admin && req.admin.user_type === 'Member') {
      query += ` AND m.member_id = ?`;
      params.push(req.admin.admin_id);
    } else if (req.admin && req.admin.user_type === 'Trainer') {
      query += ` AND m.trainer_id = ?`;
      params.push(req.admin.admin_id);
    } else if (member_id) {
      query += ` AND m.member_id = ?`;
      params.push(member_id);
    }

    query += ` ORDER BY m.membership_id DESC`;

    const [memberships] = await pool.query(query, params);
    res.json({ success: true, count: memberships.length, data: memberships });
  } catch (error) {
    console.error('Error fetching memberships:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET single membership by ID
export const getMembershipById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(`
      SELECT 
        m.membership_id,
        m.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone AS member_phone,
        mem.email AS member_email,
        m.plan_id,
        p.plan_name,
        p.duration_months,
        m.trainer_id,
        COALESCE(CONCAT(t.first_name, ' ', t.last_name), 'Unassigned') AS trainer_name,
        m.start_date,
        m.end_date,
        m.total_amount,
        CASE 
          WHEN m.end_date < CURRENT_DATE THEN 'Expired' 
          ELSE m.status 
        END AS status,
        CASE 
          WHEN m.end_date < CURRENT_DATE OR m.status = 'Expired' THEN 1 
          ELSE 0 
        END AS is_expired,
        m.created_at
      FROM Memberships m
      INNER JOIN Members mem ON m.member_id = mem.member_id
      INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
      LEFT JOIN Trainers t ON m.trainer_id = t.trainer_id
      WHERE m.membership_id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Membership not found.' });
    }

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST assign membership with automatic payment logging (ACID Transaction Demonstration)
export const assignMembership = async (req, res) => {
  // Enforce rule: Admins cannot choose membership plans for users; only users can choose their own plans
  if (req.admin && req.admin.user_type === 'Admin') {
    return res.status(403).json({
      success: false,
      message: 'Admins cannot choose or assign membership plans for users. Members must select and subscribe to their own plans directly.',
    });
  }

  let member_id = req.body.member_id;
  if (req.admin && req.admin.user_type === 'Member') {
    member_id = req.admin.admin_id;
  }

  const connection = await pool.getConnection();

  try {
    const {
      plan_id,
      trainer_id,
      start_date,
      payment_method = 'Cash',
      payment_status = 'Paid',
    } = req.body;

    if (!member_id || !plan_id || !start_date) {
      return res.status(400).json({
        success: false,
        message: 'Member ID, Plan ID, and Start Date are required.',
      });
    }

    // 1. Fetch Plan details for duration and price
    const [plans] = await connection.query(
      'SELECT plan_id, plan_name, duration_months, price, status FROM Membership_Plans WHERE plan_id = ?',
      [plan_id]
    );

    if (plans.length === 0) {
      return res.status(404).json({ success: false, message: 'Invalid plan selected.' });
    }

    const plan = plans[0];

    if (plan.status === 'Inactive' || plan.status === 'Expired') {
      return res.status(400).json({
        success: false,
        message: `Plan "${plan.plan_name}" is currently ${plan.status.toLowerCase()} and disabled for new subscriptions.`,
      });
    }

    // 2. Calculate End Date = start_date + duration_months
    const startDateObj = new Date(start_date);
    startDateObj.setMonth(startDateObj.getMonth() + plan.duration_months);
    const calculated_end_date = startDateObj.toISOString().split('T')[0];

    // Single Coach Constraint Enforcement:
    // A member must remain assigned to a single coach until their active subscription ends
    const [activeWithTrainer] = await connection.query(`
      SELECT m.membership_id, m.trainer_id, m.end_date,
             CONCAT(t.first_name, ' ', t.last_name) AS trainer_name
      FROM Memberships m
      LEFT JOIN Trainers t ON m.trainer_id = t.trainer_id
      WHERE m.member_id = ?
        AND m.status = 'Active'
        AND m.end_date >= CURRENT_DATE
        AND m.trainer_id IS NOT NULL
      ORDER BY m.end_date DESC
      LIMIT 1
    `, [member_id]);

    if (activeWithTrainer.length > 0) {
      const assignedCoach = activeWithTrainer[0];
      if (trainer_id && String(trainer_id) !== String(assignedCoach.trainer_id)) {
        return res.status(400).json({
          success: false,
          message: `Single Coach Constraint: You are currently assigned to Coach ${assignedCoach.trainer_name} until your subscription ends on ${assignedCoach.end_date}. Members must remain assigned to their single coach until that subscription ends.`,
        });
      }
    }

    // 3. Begin ACID Transaction
    await connection.beginTransaction();

    // Insert into Memberships
    const [membershipResult] = await connection.query(`
      INSERT INTO Memberships 
      (member_id, plan_id, trainer_id, start_date, end_date, total_amount, status)
      VALUES (?, ?, ?, ?, ?, ?, 'Active')
    `, [member_id, plan_id, trainer_id || null, start_date, calculated_end_date, plan.price]);

    const newMembershipId = membershipResult.insertId;

    // 4. Create Payment Record automatically
    const txnId = `TXN-${Date.now().toString().slice(-8)}-${Math.floor(1000 + Math.random() * 9000)}`;

    await connection.query(`
      INSERT INTO Payments 
      (membership_id, member_id, amount, payment_date, payment_method, payment_status, transaction_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [newMembershipId, member_id, plan.price, start_date, payment_method, payment_status, txnId]);

    // 5. Update Member status to 'Active'
    await connection.query(
      "UPDATE Members SET status = 'Active' WHERE member_id = ?",
      [member_id]
    );

    // Commit Transaction
    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Membership assigned and payment recorded successfully!',
      membership_id: newMembershipId,
      transaction_id: txnId,
    });
  } catch (error) {
    await connection.rollback();
    console.error('Error assigning membership:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign membership.',
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

// PUT update membership status
export const updateMembershipStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['Active', 'Expired', 'Cancelled', 'Pending'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Choose from: ${validStatuses.join(', ')}`,
      });
    }

    const [result] = await pool.query(
      'UPDATE Memberships SET status = ? WHERE membership_id = ?',
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Membership not found.' });
    }

    res.json({ success: true, message: `Membership status updated to ${status}.` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE membership
export const deleteMembership = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query('DELETE FROM Memberships WHERE membership_id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Membership not found.' });
    }

    res.json({ success: true, message: 'Membership deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
