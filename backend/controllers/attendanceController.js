import { pool } from '../config/db.js';

// GET all attendance records with member details
export const getAllAttendance = async (req, res) => {
  try {
    const { date, member_id, status } = req.query;

    let query = `
      SELECT 
        a.attendance_id,
        a.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone AS member_phone,
        mem.email AS member_email,
        a.date,
        a.check_in_time,
        a.check_out_time,
        TIMEDIFF(a.check_out_time, a.check_in_time) AS duration,
        a.status,
        a.created_at
      FROM Attendance a
      INNER JOIN Members mem ON a.member_id = mem.member_id
      WHERE 1=1
    `;
    const params = [];

    if (date) {
      query += ` AND a.date = ?`;
      params.push(date);
    }

    // Privacy Protection: Members only see their own attendance logs
    if (req.admin && req.admin.user_type === 'Member') {
      query += ` AND a.member_id = ?`;
      params.push(req.admin.admin_id);
    } else if (member_id) {
      query += ` AND a.member_id = ?`;
      params.push(member_id);
    }

    if (status && status !== 'All') {
      query += ` AND a.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY a.date DESC, a.check_in_time DESC`;

    const [records] = await pool.query(query, params);
    res.json({ success: true, count: records.length, data: records });
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET today's attendance records
export const getTodayAttendance = async (req, res) => {
  try {
    const [records] = await pool.query(`
      SELECT 
        a.attendance_id,
        a.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone AS member_phone,
        p.plan_name,
        a.date,
        a.check_in_time,
        a.check_out_time,
        TIMEDIFF(a.check_out_time, a.check_in_time) AS duration,
        a.status
      FROM Attendance a
      INNER JOIN Members mem ON a.member_id = mem.member_id
      LEFT JOIN Memberships m ON mem.member_id = m.member_id AND m.status = 'Active'
      LEFT JOIN Membership_Plans p ON m.plan_id = p.plan_id
      WHERE a.date = CURDATE()
      ORDER BY a.check_in_time DESC
    `);

    res.json({ success: true, count: records.length, data: records });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST member check-in
export const checkInMember = async (req, res) => {
  try {
    // Anti-Forgery Security Check: Admins cannot punch attendance for members
    if (req.admin && req.admin.user_type === 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Attendance forgery prevention: Administrators cannot manually punch attendance for users. Members must record their own attendance upon arrival.',
      });
    }

    let targetMemberId = req.body.member_id;
    if (req.admin && req.admin.user_type === 'Member') {
      targetMemberId = req.admin.admin_id; // locked to member themselves
    }

    const { date, check_in_time } = req.body;
    const member_id = targetMemberId;

    if (!member_id) {
      return res.status(400).json({ success: false, message: 'Member ID is required.' });
    }

    // 1. Verify Member exists
    const [memberRows] = await pool.query(
      'SELECT member_id, first_name, last_name, status FROM Members WHERE member_id = ?',
      [member_id]
    );

    if (memberRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Member does not exist.' });
    }

    const member = memberRows[0];

    // 2. Check if member has an Active membership
    const [membershipRows] = await pool.query(
      "SELECT membership_id FROM Memberships WHERE member_id = ? AND status = 'Active' AND end_date >= CURDATE()",
      [member_id]
    );

    const hasActivePlan = membershipRows.length > 0;

    // 3. Check if member is already checked in today without checking out
    const attendanceDate = date || new Date().toISOString().slice(0, 10);
    const [alreadyIn] = await pool.query(
      'SELECT attendance_id, check_in_time FROM Attendance WHERE member_id = ? AND date = ? AND check_out_time IS NULL',
      [member_id, attendanceDate]
    );

    if (alreadyIn.length > 0) {
      return res.status(400).json({
        success: false,
        message: `${member.first_name} ${member.last_name} is already checked in at ${alreadyIn[0].check_in_time}. Please check out first.`,
      });
    }

    // 4. Perform check-in
    let checkInSqlTime;
    if (check_in_time) {
      checkInSqlTime = check_in_time;
    } else {
      const now = new Date();
      checkInSqlTime = now.toTimeString().split(' ')[0];
    }

    const [result] = await pool.query(`
      INSERT INTO Attendance (member_id, date, check_in_time, status)
      VALUES (?, ?, ?, 'Present')
    `, [member_id, attendanceDate, checkInSqlTime]);

    res.status(201).json({
      success: true,
      message: `Check-in recorded for ${member.first_name} ${member.last_name}!`,
      attendance_id: result.insertId,
      has_active_membership: hasActivePlan,
    });
  } catch (error) {
    console.error('Error during check-in:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST member check-out
export const checkOutMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { check_out_time } = req.body;

    // Anti-Forgery Security Check: Admins cannot punch check-out for members
    if (req.admin && req.admin.user_type === 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Attendance forgery prevention: Administrators cannot punch check-out timestamps for users.',
      });
    }

    const [rows] = await pool.query(
      'SELECT attendance_id, member_id, check_in_time, check_out_time FROM Attendance WHERE attendance_id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Attendance record not found.' });
    }

    if (req.admin && req.admin.user_type === 'Member' && String(rows[0].member_id) !== String(req.admin.admin_id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only check out of your own attendance session.',
      });
    }

    if (rows[0].check_out_time) {
      return res.status(400).json({
        success: false,
        message: `Member was already checked out at ${rows[0].check_out_time}.`,
      });
    }

    let checkOutSqlTime;
    if (check_out_time) {
      checkOutSqlTime = check_out_time;
    } else {
      const now = new Date();
      checkOutSqlTime = now.toTimeString().split(' ')[0];
    }

    await pool.query(
      'UPDATE Attendance SET check_out_time = ? WHERE attendance_id = ?',
      [checkOutSqlTime, id]
    );

    res.json({
      success: true,
      message: 'Check-out recorded successfully!',
      check_out_time: checkOutSqlTime,
    });
  } catch (error) {
    console.error('Error during check-out:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE attendance record
export const deleteAttendance = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query('DELETE FROM Attendance WHERE attendance_id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Attendance record not found.' });
    }

    res.json({ success: true, message: 'Attendance record deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
