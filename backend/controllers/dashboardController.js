import { pool } from '../config/db.js';

export const getDashboardStats = async (req, res) => {
  try {
    // Restrict dashboard access for trainers and members
    if (req.admin && (req.admin.user_type === 'Trainer' || req.admin.user_type === 'Member')) {
      return res.status(403).json({
        success: false,
        message: 'Dashboard access is restricted for this account type.',
      });
    }
    // Auto-update expired memberships
    try {
      await pool.query("UPDATE Memberships SET status = 'Expired' WHERE status = 'Active' AND end_date < CURRENT_DATE");
    } catch (e) {
      // ignore
    }

    // 1. Total Members
    const [[{ total_members }]] = await pool.query(
      'SELECT COUNT(*) AS total_members FROM Members'
    );

    // 2. Active Trainers
    const [[{ total_trainers }]] = await pool.query(
      "SELECT COUNT(*) AS total_trainers FROM Trainers WHERE status = 'Active'"
    );

    // 3. Active Memberships
    const [[{ active_memberships }]] = await pool.query(
      "SELECT COUNT(*) AS active_memberships FROM Memberships WHERE status = 'Active' AND end_date >= CURRENT_DATE"
    );

    // 4. Total Revenue (SUM aggregate)
    const [[{ total_revenue }]] = await pool.query(
      "SELECT COALESCE(SUM(amount), 0) AS total_revenue FROM Payments WHERE payment_status = 'Paid'"
    );

    // 5. Today's Attendance Count
    const [[{ today_attendance }]] = await pool.query(
      'SELECT COUNT(*) AS today_attendance FROM Attendance WHERE date = CURDATE()'
    );

    // 6. Recent Memberships (INNER JOIN demonstration)
    let recentQuery = `
      SELECT 
        m.membership_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone AS member_phone,
        p.plan_name,
        m.start_date,
        m.end_date,
        CASE WHEN m.end_date < CURRENT_DATE THEN 'Expired' ELSE m.status END AS status,
        m.total_amount
      FROM Memberships m
      INNER JOIN Members mem ON m.member_id = mem.member_id
      INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
    `;
    const recentParams = [];
    if (req.admin && req.admin.user_type === 'Member') {
      recentQuery += ` WHERE m.member_id = ?`;
      recentParams.push(req.admin.admin_id);
    }
    recentQuery += ` ORDER BY m.membership_id DESC LIMIT 5`;
    const [recent_memberships] = await pool.query(recentQuery, recentParams);

    // 7. Monthly Revenue Trends (GROUP BY, SUM demonstration)
    const [monthly_revenue] = await pool.query(`
      SELECT 
        DATE_FORMAT(payment_date, '%b %Y') AS month_label,
        SUM(amount) AS revenue,
        COUNT(*) AS transactions
      FROM Payments
      WHERE payment_status = 'Paid'
      GROUP BY DATE_FORMAT(payment_date, '%b %Y'), YEAR(payment_date), MONTH(payment_date)
      ORDER BY YEAR(payment_date) ASC, MONTH(payment_date) ASC
      LIMIT 6
    `);

    // 8. Plan Distribution (LEFT JOIN, COUNT, GROUP BY demonstration)
    const [plan_distribution] = await pool.query(`
      SELECT 
        p.plan_name,
        COUNT(m.membership_id) AS active_subscribers
      FROM Membership_Plans p
      LEFT JOIN Memberships m ON p.plan_id = m.plan_id AND m.status = 'Active'
      GROUP BY p.plan_id, p.plan_name
      ORDER BY active_subscribers DESC
    `);

    // 9. Today's Active Workouts (members currently checked in without check-out)
    const [current_gym_attendees] = await pool.query(`
      SELECT 
        a.attendance_id,
        CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
        mem.phone,
        a.check_in_time,
        a.check_out_time,
        a.status
      FROM Attendance a
      INNER JOIN Members mem ON a.member_id = mem.member_id
      WHERE a.date = CURDATE()
      ORDER BY a.check_in_time DESC
      LIMIT 5
    `);

    res.json({
      success: true,
      data: {
        metrics: {
          total_members: Number(total_members),
          total_trainers: Number(total_trainers),
          active_memberships: Number(active_memberships),
          total_revenue: Number(total_revenue),
          today_attendance: Number(today_attendance),
        },
        recent_memberships,
        monthly_revenue,
        plan_distribution,
        current_gym_attendees,
      },
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics.',
      error: error.message,
    });
  }
};
