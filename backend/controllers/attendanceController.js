import { pool } from '../config/db.js';

// GET all attendance records with member and trainer details
export const getAllAttendance = async (req, res) => {
  try {
    const { date, month, member_id, status } = req.query;

    let query = `
      SELECT 
        a.attendance_id,
        a.member_id,
        a.trainer_id,
        COALESCE(
          CONCAT(mem.first_name, ' ', mem.last_name),
          CONCAT(t.first_name, ' ', t.last_name)
        ) AS attendee_name,
        COALESCE(
          CONCAT(mem.first_name, ' ', mem.last_name),
          CONCAT('Coach ', t.first_name, ' ', t.last_name)
        ) AS member_name,
        COALESCE(mem.phone, t.phone) AS member_phone,
        COALESCE(mem.email, t.email) AS member_email,
        CASE WHEN a.trainer_id IS NOT NULL THEN 'Trainer' ELSE 'Member' END AS attendee_type,
        a.date,
        a.check_in_time,
        a.check_out_time,
        TIMEDIFF(a.check_out_time, a.check_in_time) AS duration,
        a.status,
        a.created_at
      FROM Attendance a
      LEFT JOIN Members mem ON a.member_id = mem.member_id
      LEFT JOIN Trainers t ON a.trainer_id = t.trainer_id
      WHERE 1=1
    `;
    const params = [];

    if (date) {
      query += ` AND a.date = ?`;
      params.push(date);
    } else if (month) {
      query += ` AND TO_CHAR(a.date, 'YYYY-MM') = ?`;
      params.push(month);
    }

    // Role-based visibility
    if (req.admin && req.admin.user_type === 'Member') {
      query += ` AND a.member_id = ?`;
      params.push(req.admin.admin_id);
    } else if (req.admin && req.admin.user_type === 'Trainer') {
      query += ` AND a.trainer_id = ?`;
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
        a.trainer_id,
        COALESCE(
          CONCAT(mem.first_name, ' ', mem.last_name),
          CONCAT('Coach ', t.first_name, ' ', t.last_name)
        ) AS member_name,
        COALESCE(mem.phone, t.phone) AS member_phone,
        CASE WHEN a.trainer_id IS NOT NULL THEN 'Trainer' ELSE 'Member' END AS attendee_type,
        p.plan_name,
        a.date,
        a.check_in_time,
        a.check_out_time,
        TIMEDIFF(a.check_out_time, a.check_in_time) AS duration,
        a.status
      FROM Attendance a
      LEFT JOIN Members mem ON a.member_id = mem.member_id
      LEFT JOIN Trainers t ON a.trainer_id = t.trainer_id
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

// GET Monthly Attendance Summary (Aggregate days attended & durations)
export const getMonthlyAttendanceSummary = async (req, res) => {
  try {
    const { month = new Date().toISOString().slice(0, 7) } = req.query; // YYYY-MM

    // Member attendance query for the month
    let memberQuery = `
      SELECT 
        mem.member_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS attendee_name,
        'Member' AS attendee_type,
        mem.phone,
        COUNT(a.attendance_id) AS total_visits,
        MIN(a.date) AS first_visit_date,
        MAX(a.date) AS last_visit_date,
        COUNT(CASE WHEN a.check_out_time IS NOT NULL THEN 1 END) AS completed_sessions
      FROM Members mem
      INNER JOIN Attendance a ON mem.member_id = a.member_id
      WHERE TO_CHAR(a.date, 'YYYY-MM') = ?
    `;
    const memberParams = [month];

    if (req.admin && req.admin.user_type === 'Member') {
      memberQuery += ` AND mem.member_id = ?`;
      memberParams.push(req.admin.admin_id);
    }

    memberQuery += ` GROUP BY mem.member_id, mem.first_name, mem.last_name, mem.phone ORDER BY total_visits DESC`;

    // Trainer attendance query for the month
    let trainerQuery = `
      SELECT 
        t.trainer_id AS member_id,
        CONCAT('Coach ', t.first_name, ' ', t.last_name) AS attendee_name,
        'Trainer' AS attendee_type,
        t.phone,
        COUNT(a.attendance_id) AS total_visits,
        MIN(a.date) AS first_visit_date,
        MAX(a.date) AS last_visit_date,
        COUNT(CASE WHEN a.check_out_time IS NOT NULL THEN 1 END) AS completed_sessions
      FROM Trainers t
      INNER JOIN Attendance a ON t.trainer_id = a.trainer_id
      WHERE TO_CHAR(a.date, 'YYYY-MM') = ?
    `;
    const trainerParams = [month];

    if (req.admin && req.admin.user_type === 'Trainer') {
      trainerQuery += ` AND t.trainer_id = ?`;
      trainerParams.push(req.admin.admin_id);
    }

    trainerQuery += ` GROUP BY t.trainer_id, t.first_name, t.last_name, t.phone ORDER BY total_visits DESC`;

    if (req.admin && req.admin.user_type === 'Trainer') {
      const [trainers] = await pool.query(trainerQuery, trainerParams);
      return res.json({ success: true, month, count: trainers.length, data: trainers });
    }

    if (req.admin && req.admin.user_type === 'Member') {
      const [members] = await pool.query(memberQuery, memberParams);
      return res.json({ success: true, month, count: members.length, data: members });
    }

    // Admin View: Combined summary
    const [members] = await pool.query(memberQuery, memberParams);
    const [trainers] = await pool.query(trainerQuery, trainerParams);
    const combined = [...members, ...trainers];

    res.json({
      success: true,
      month,
      count: combined.length,
      data: combined,
    });
  } catch (error) {
    console.error('Error fetching monthly attendance summary:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST check-in (Only for Members and Trainers)
export const checkInMember = async (req, res) => {
  try {
    // Anti-Forgery Security Check: Admins cannot punch attendance
    if (req.admin && req.admin.user_type === 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Attendance forgery prevention: Administrators cannot punch attendance. Only members and trainers can record their own attendance.',
      });
    }

    const { date, check_in_time } = req.body;
    const attendanceDate = date || new Date().toISOString().slice(0, 10);
    const now = new Date();
    const checkInSqlTime = check_in_time || now.toTimeString().split(' ')[0];

    // CASE 1: Trainer Check-In
    if (req.admin && req.admin.user_type === 'Trainer') {
      const trainer_id = req.admin.admin_id;

      // 1. Verify Trainer exists
      const [trainerRows] = await pool.query(
        'SELECT trainer_id, first_name, last_name, status FROM Trainers WHERE trainer_id = ?',
        [trainer_id]
      );

      if (trainerRows.length === 0) {
        return res.status(404).json({ success: false, message: 'Trainer does not exist.' });
      }

      const trainer = trainerRows[0];

      // 2. Check if already checked in today without checkout
      const [alreadyIn] = await pool.query(
        'SELECT attendance_id, check_in_time FROM Attendance WHERE trainer_id = ? AND date = ? AND check_out_time IS NULL',
        [trainer_id, attendanceDate]
      );

      if (alreadyIn.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Coach ${trainer.first_name} is already checked in at ${alreadyIn[0].check_in_time}. Please punch out first.`,
        });
      }

      // 3. Record attendance for trainer
      const [result] = await pool.query(`
        INSERT INTO Attendance (trainer_id, date, check_in_time, status)
        VALUES (?, ?, ?, 'Present')
      `, [trainer_id, attendanceDate, checkInSqlTime]);

      return res.status(201).json({
        success: true,
        message: `Attendance punch-in recorded for Coach ${trainer.first_name} ${trainer.last_name}!`,
        attendance_id: result.insertId,
      });
    }

    // CASE 2: Member Check-In
    let member_id = req.body.member_id;
    if (req.admin && req.admin.user_type === 'Member') {
      member_id = req.admin.admin_id; // locked to member themselves
    }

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
      "SELECT membership_id, end_date FROM Memberships WHERE member_id = ? AND status = 'Active' AND end_date >= CURRENT_DATE",
      [member_id]
    );

    const hasActivePlan = membershipRows.length > 0;

    if (!hasActivePlan) {
      // Look up latest membership to provide expiry date context
      const [latest] = await pool.query(
        "SELECT end_date, status FROM Memberships WHERE member_id = ? ORDER BY end_date DESC LIMIT 1",
        [member_id]
      );
      if (latest.length > 0) {
        return res.status(403).json({
          success: false,
          is_expired: true,
          message: `Your subscription is expired! (Expired on ${latest[0].end_date}). Please renew your membership package in "Choose My Plan" to punch attendance.`,
        });
      }
      return res.status(403).json({
        success: false,
        is_expired: true,
        message: 'Your subscription is expired! Please subscribe to a membership plan in "Choose My Plan" to punch attendance.',
      });
    }

    // 3. Check if member is already checked in today without checking out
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

// POST check-out (Only for Members and Trainers)
export const checkOutMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { check_out_time } = req.body;

    // Anti-Forgery Security Check: Admins cannot punch check-out
    if (req.admin && req.admin.user_type === 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Attendance forgery prevention: Administrators cannot punch check-out timestamps.',
      });
    }

    const [rows] = await pool.query(
      'SELECT attendance_id, member_id, trainer_id, check_in_time, check_out_time FROM Attendance WHERE attendance_id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Attendance record not found.' });
    }

    const record = rows[0];

    // Ownership verification
    if (req.admin && req.admin.user_type === 'Member' && String(record.member_id) !== String(req.admin.admin_id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only check out of your own attendance session.',
      });
    }

    if (req.admin && req.admin.user_type === 'Trainer' && String(record.trainer_id) !== String(req.admin.admin_id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only check out of your own trainer session.',
      });
    }

    if (record.check_out_time) {
      return res.status(400).json({
        success: false,
        message: `Already checked out at ${record.check_out_time}.`,
      });
    }

    let checkOutSqlTime = check_out_time;
    if (!checkOutSqlTime) {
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

// DELETE attendance record: FORBIDDEN!
// Admins are strictly prohibited from removing or deleting attendance records.
// Attendance records are immutable to prevent tampering or forgery.
export const deleteAttendance = async (req, res) => {
  return res.status(403).json({
    success: false,
    message: 'Attendance tampering prevention: Administrators cannot delete or remove attendance records. View-only access is permitted.',
  });
};
