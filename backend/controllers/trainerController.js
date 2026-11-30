import { pool } from '../config/db.js';

// GET all trainers with assigned member count (LEFT JOIN & GROUP BY)
export const getAllTrainers = async (req, res) => {
  try {
    // Privacy & Isolation: Trainers cannot see other trainers' list or details
    if (req.admin && req.admin.user_type === 'Trainer') {
      return res.status(403).json({
        success: false,
        message: 'Access restricted: Trainers cannot view the list or directory of other trainers.',
      });
    }

    const { specialty, status, for_selection } = req.query;
    const isMember = req.admin && req.admin.user_type === 'Member';
    const isAdmin = req.admin && req.admin.user_type === 'Admin';

    let query = `
      SELECT 
        t.trainer_id,
        t.first_name,
        t.last_name,
        CONCAT(t.first_name, ' ', t.last_name) AS full_name,
        t.email,
        t.phone,
        t.specialty,
        t.experience_years,
        ${isAdmin ? 't.salary' : 'NULL AS salary'},
        t.hire_date,
        t.status,
        t.created_at,
        COUNT(CASE WHEN m.status = 'Active' THEN m.membership_id END) AS active_clients_count
      FROM Trainers t
      LEFT JOIN Memberships m ON t.trainer_id = m.trainer_id
      WHERE 1=1
    `;
    const params = [];

    // Privacy rule: Members can ONLY see the single coach assigned to their current active subscription (no past coaches)
    if (isMember && for_selection !== 'true') {
      query += ` AND t.trainer_id = (
        SELECT trainer_id 
        FROM Memberships 
        WHERE member_id = ? 
          AND status = 'Active' 
          AND end_date >= CURRENT_DATE 
          AND trainer_id IS NOT NULL
        ORDER BY membership_id DESC 
        LIMIT 1
      )`;
      params.push(req.admin.admin_id);
    }

    if (specialty) {
      query += ` AND t.specialty = ?`;
      params.push(specialty);
    }

    if (status && status !== 'All') {
      query += ` AND t.status = ?`;
      params.push(status);
    }

    query += `
      GROUP BY 
        t.trainer_id, t.first_name, t.last_name, t.email, t.phone, 
        t.specialty, t.experience_years, t.salary, t.hire_date, t.status, t.created_at
      ORDER BY t.trainer_id DESC
    `;

    const [trainers] = await pool.query(query, params);
    res.json({ success: true, count: trainers.length, data: trainers });
  } catch (error) {
    console.error('Error fetching trainers:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET single trainer by ID with list of assigned members
export const getTrainerById = async (req, res) => {
  try {
    const { id } = req.params;

    // Isolation: Trainers can only view their own profile, not other trainers
    if (req.admin && req.admin.user_type === 'Trainer' && String(req.admin.admin_id) !== String(id)) {
      return res.status(403).json({
        success: false,
        message: 'Access restricted: Trainers cannot view details of other trainers.',
      });
    }

    // Privacy: Members can only view the single coach assigned to their active subscription
    if (req.admin && req.admin.user_type === 'Member') {
      const [chosen] = await pool.query(
        `SELECT trainer_id 
         FROM Memberships 
         WHERE member_id = ? 
           AND status = 'Active' 
           AND end_date >= CURRENT_DATE 
           AND trainer_id IS NOT NULL
         ORDER BY membership_id DESC 
         LIMIT 1`,
        [req.admin.admin_id]
      );
      if (chosen.length === 0 || String(chosen[0].trainer_id) !== String(id)) {
        return res.status(403).json({
          success: false,
          message: 'Access restricted: You can only view details of your currently assigned active personal coach.',
        });
      }
    }

    const [trainers] = await pool.query('SELECT * FROM Trainers WHERE trainer_id = ?', [id]);
    if (trainers.length === 0) {
      return res.status(404).json({ success: false, message: 'Trainer not found.' });
    }

    const trainer = trainers[0];
    if (req.admin && req.admin.user_type !== 'Admin') {
      trainer.salary = null;
    }

    // Get active trainees (only for Admin and Trainer themselves)
    let trainees = [];
    if (req.admin && (req.admin.user_type === 'Admin' || (req.admin.user_type === 'Trainer' && String(req.admin.admin_id) === String(id)))) {
      const [traineeRows] = await pool.query(`
        SELECT 
          mem.member_id,
          CONCAT(mem.first_name, ' ', mem.last_name) AS member_name,
          mem.phone,
          p.plan_name,
          m.start_date,
          m.end_date,
          m.status AS membership_status
        FROM Memberships m
        INNER JOIN Members mem ON m.member_id = mem.member_id
        INNER JOIN Membership_Plans p ON m.plan_id = p.plan_id
        WHERE m.trainer_id = ?
        ORDER BY m.start_date DESC
      `, [id]);
      trainees = traineeRows;
    }

    res.json({
      success: true,
      data: {
        ...trainer,
        trainees,
      },
    });
  } catch (error) {
    console.error('Error fetching trainer details:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST create trainer
export const createTrainer = async (req, res) => {
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      specialty,
      experience_years = 1,
      salary = 30000,
      hire_date,
      status = 'Active',
    } = req.body;

    if (!first_name || !last_name || !email || !phone || !specialty || !hire_date) {
      return res.status(400).json({
        success: false,
        message: 'Please provide first_name, last_name, email, phone, specialty, and hire_date.',
      });
    }

    // Check unique email/phone
    const [existing] = await pool.query(
      'SELECT email, phone FROM Trainers WHERE email = ? OR phone = ?',
      [email, phone]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Trainer with this email or phone already exists.',
      });
    }

    const [result] = await pool.query(`
      INSERT INTO Trainers 
      (first_name, last_name, email, phone, specialty, experience_years, salary, hire_date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [first_name, last_name, email, phone, specialty, experience_years, salary, hire_date, status]);

    res.status(201).json({
      success: true,
      message: 'Trainer registered successfully!',
      trainer_id: result.insertId,
    });
  } catch (error) {
    console.error('Error creating trainer:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT update trainer
export const updateTrainer = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      first_name,
      last_name,
      email,
      phone,
      specialty,
      experience_years,
      salary,
      hire_date,
      status,
    } = req.body;

    const [exists] = await pool.query('SELECT trainer_id FROM Trainers WHERE trainer_id = ?', [id]);
    if (exists.length === 0) {
      return res.status(404).json({ success: false, message: 'Trainer not found.' });
    }

    // Check email/phone uniqueness excluding current
    const [conflict] = await pool.query(
      'SELECT trainer_id FROM Trainers WHERE (email = ? OR phone = ?) AND trainer_id != ?',
      [email, phone, id]
    );

    if (conflict.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email or phone already in use by another trainer.',
      });
    }

    await pool.query(`
      UPDATE Trainers SET
        first_name = ?,
        last_name = ?,
        email = ?,
        phone = ?,
        specialty = ?,
        experience_years = ?,
        salary = ?,
        hire_date = ?,
        status = ?
      WHERE trainer_id = ?
    `, [first_name, last_name, email, phone, specialty, experience_years, salary, hire_date, status, id]);

    res.json({
      success: true,
      message: 'Trainer details updated successfully!',
    });
  } catch (error) {
    console.error('Error updating trainer:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE trainer
export const deleteTrainer = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query('DELETE FROM Trainers WHERE trainer_id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Trainer not found.' });
    }

    res.json({
      success: true,
      message: 'Trainer deleted successfully (assigned memberships updated).',
    });
  } catch (error) {
    console.error('Error deleting trainer:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
