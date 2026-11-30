import { pool } from '../config/db.js';

// GET all members with optional search and filter
export const getAllMembers = async (req, res) => {
  try {
    // Privacy Protection: Members cannot view the directory of other members
    if (req.admin && req.admin.user_type === 'Member') {
      return res.status(403).json({
        success: false,
        message: 'Access restricted: Members cannot view other members directory.',
      });
    }

    const { q, status } = req.query;

    let query = `
      SELECT 
        mem.member_id,
        mem.first_name,
        mem.last_name,
        CONCAT(mem.first_name, ' ', mem.last_name) AS full_name,
        mem.email,
        mem.phone,
        mem.gender,
        mem.date_of_birth,
        mem.join_date,
        mem.status,
        mem.address,
        mem.emergency_contact,
        mem.created_at,
        p.plan_name AS active_plan,
        m.end_date AS plan_expiry
      FROM Members mem
      LEFT JOIN Memberships m ON mem.member_id = m.member_id AND m.status = 'Active' AND m.end_date >= CURRENT_DATE
      LEFT JOIN Membership_Plans p ON m.plan_id = p.plan_id
      WHERE 1=1
    `;
    const params = [];

    if (q) {
      query += ` AND (mem.first_name LIKE ? OR mem.last_name LIKE ? OR mem.email LIKE ? OR mem.phone LIKE ?)`;
      const searchTerm = `%${q}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    if (status && status !== 'All') {
      query += ` AND mem.status = ?`;
      params.push(status);
    }

    // Trainer Isolation: Trainers only see members who chose them as their coach
    if (req.admin && req.admin.user_type === 'Trainer') {
      query += ` AND mem.member_id IN (
        SELECT member_id FROM Memberships WHERE trainer_id = ?
      )`;
      params.push(req.admin.admin_id);
    }

    query += ` ORDER BY mem.member_id DESC`;

    const [members] = await pool.query(query, params);

    // Privacy Protection: If a Member is requesting, hide other members' plan details
    if (req.admin && req.admin.user_type === 'Member') {
      const sanitized = members.map((m) => {
        if (String(m.member_id) !== String(req.admin.admin_id)) {
          return {
            ...m,
            active_plan: m.active_plan ? 'Active Member' : 'No Active Plan',
            plan_expiry: undefined,
          };
        }
        return m;
      });
      return res.json({ success: true, count: sanitized.length, data: sanitized });
    }

    res.json({ success: true, count: members.length, data: members });
  } catch (error) {
    console.error('Error fetching members:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET single member details by ID
export const getMemberById = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Basic Member info
    const [members] = await pool.query(
      'SELECT * FROM Members WHERE member_id = ?',
      [id]
    );

    if (members.length === 0) {
      return res.status(404).json({ success: false, message: 'Member not found.' });
    }

    const member = members[0];

    // Trainer Access Check: Trainers can only view profiles of members assigned to them
    if (req.admin && req.admin.user_type === 'Trainer') {
      const [assignedCheck] = await pool.query(
        'SELECT membership_id FROM Memberships WHERE member_id = ? AND trainer_id = ? LIMIT 1',
        [id, req.admin.admin_id]
      );
      if (assignedCheck.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You can only view athletes who selected you as their personal coach.',
        });
      }
    }

    // Privacy Protection: Members cannot view other members' profiles
    if (req.admin && req.admin.user_type === 'Member' && String(req.admin.admin_id) !== String(id)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You cannot view another member's private information.",
      });
    }

    const isAuthorized = req.admin && (req.admin.user_type === 'Admin' || req.admin.user_type === 'Trainer' || String(req.admin.admin_id) === String(id));
    if (!isAuthorized) {
      return res.json({
        success: true,
        data: {
          ...member,
          memberships: [],
          payments: [],
          attendance: [],
        },
      });
    }

    // 2. Memberships history (JOIN with Plans and Trainers)
    const [memberships] = await pool.query(`
      SELECT 
        m.membership_id,
        m.plan_id,
        p.plan_name,
        p.duration_months,
        m.trainer_id,
        CONCAT(t.first_name, ' ', t.last_name) AS trainer_name,
        m.start_date,
        m.end_date,
        m.total_amount,
        CASE WHEN m.end_date < CURRENT_DATE THEN 'Expired' ELSE m.status END AS status
      FROM Memberships m
      INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
      LEFT JOIN Trainers t ON m.trainer_id = t.trainer_id
      WHERE m.member_id = ?
      ORDER BY m.start_date DESC
    `, [id]);

    // 3. Payment history
    const [payments] = await pool.query(`
      SELECT 
        payment_id,
        amount,
        payment_date,
        payment_method,
        payment_status,
        transaction_id
      FROM Payments
      WHERE member_id = ?
      ORDER BY payment_date DESC
    `, [id]);

    // 4. Recent attendance
    const [attendance] = await pool.query(`
      SELECT 
        attendance_id,
        date,
        check_in_time,
        check_out_time,
        status
      FROM Attendance
      WHERE member_id = ?
      ORDER BY date DESC, check_in_time DESC
      LIMIT 10
    `, [id]);

    res.json({
      success: true,
      data: {
        ...member,
        memberships,
        payments,
        attendance,
      },
    });
  } catch (error) {
    console.error('Error fetching member details:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST add new member (INSERT demonstration)
export const createMember = async (req, res) => {
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      gender,
      date_of_birth,
      join_date,
      status = 'Active',
      address,
      emergency_contact,
    } = req.body;

    if (!first_name || !last_name || !email || !phone || !gender || !date_of_birth || !join_date) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: first_name, last_name, email, phone, gender, date_of_birth, join_date.',
      });
    }

    // Age restriction: Must be >= 18
    const birthDate = new Date(date_of_birth);
    const today = new Date();
    let calculatedAge = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      calculatedAge--;
    }
    if (calculatedAge < 18) {
      return res.status(400).json({
        success: false,
        message: `Age restriction violation: Members must be at least 18 years old (provided date of birth indicates age ${calculatedAge}).`,
      });
    }

    // Check unique constraints for email and phone
    const [existing] = await pool.query(
      'SELECT email, phone FROM Members WHERE email = ? OR phone = ?',
      [email, phone]
    );

    if (existing.length > 0) {
      const matchEmail = existing.some((e) => e.email === email);
      return res.status(409).json({
        success: false,
        message: matchEmail
          ? 'Email address is already registered.'
          : 'Phone number is already registered.',
      });
    }

    const [result] = await pool.query(`
      INSERT INTO Members 
      (first_name, last_name, email, phone, gender, date_of_birth, join_date, status, address, emergency_contact)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [first_name, last_name, email, phone, gender, date_of_birth, join_date, status, address || null, emergency_contact || null]);

    res.status(201).json({
      success: true,
      message: 'Member registered successfully!',
      member_id: result.insertId,
    });
  } catch (error) {
    console.error('Error creating member:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT update member (UPDATE demonstration)
export const updateMember = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      first_name,
      last_name,
      email,
      phone,
      gender,
      date_of_birth,
      join_date,
      status,
      address,
      emergency_contact,
    } = req.body;

    // Check if member exists
    const [exists] = await pool.query('SELECT member_id FROM Members WHERE member_id = ?', [id]);
    if (exists.length === 0) {
      return res.status(404).json({ success: false, message: 'Member not found.' });
    }

    // Check unique email/phone excluding current member
    const [conflict] = await pool.query(
      'SELECT member_id, email, phone FROM Members WHERE (email = ? OR phone = ?) AND member_id != ?',
      [email, phone, id]
    );

    if (conflict.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email or phone is already in use by another member.',
      });
    }

    await pool.query(`
      UPDATE Members SET
        first_name = ?,
        last_name = ?,
        email = ?,
        phone = ?,
        gender = ?,
        date_of_birth = ?,
        join_date = ?,
        status = ?,
        address = ?,
        emergency_contact = ?
      WHERE member_id = ?
    `, [first_name, last_name, email, phone, gender, date_of_birth, join_date, status, address, emergency_contact, id]);

    res.json({
      success: true,
      message: 'Member details updated successfully!',
    });
  } catch (error) {
    console.error('Error updating member:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE member (DELETE demonstration, triggers CASCADE on memberships, payments, attendance)
export const deleteMember = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query('DELETE FROM Members WHERE member_id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Member not found.' });
    }

    res.json({
      success: true,
      message: 'Member and associated records deleted successfully!',
    });
  } catch (error) {
    console.error('Error deleting member:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
