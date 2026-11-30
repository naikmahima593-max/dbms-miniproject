import { pool } from '../config/db.js';

// GET all membership plans
export const getAllPlans = async (req, res) => {
  try {
    const [plans] = await pool.query(`
      SELECT 
        p.plan_id,
        p.plan_name,
        p.duration_months,
        p.price,
        p.description,
        p.status,
        p.created_at,
        COUNT(CASE WHEN m.status = 'Active' AND m.end_date >= CURRENT_DATE THEN m.membership_id END) AS active_subscribers_count
      FROM Membership_Plans p
      LEFT JOIN Memberships m ON p.plan_id = m.plan_id
      GROUP BY p.plan_id, p.plan_name, p.duration_months, p.price, p.description, p.status, p.created_at
      ORDER BY p.duration_months ASC
    `);

    res.json({ success: true, count: plans.length, data: plans });
  } catch (error) {
    console.error('Error fetching plans:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET single plan by ID
export const getPlanById = async (req, res) => {
  try {
    const { id } = req.params;
    const [plans] = await pool.query('SELECT * FROM Membership_Plans WHERE plan_id = ?', [id]);

    if (plans.length === 0) {
      return res.status(404).json({ success: false, message: 'Membership plan not found.' });
    }

    res.json({ success: true, data: plans[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST create plan
export const createPlan = async (req, res) => {
  try {
    const { plan_name, duration_months, price, description, status = 'Active' } = req.body;

    if (!plan_name || !duration_months || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Plan name, duration (in months), and price are required.',
      });
    }

    const [result] = await pool.query(`
      INSERT INTO Membership_Plans (plan_name, duration_months, price, description, status)
      VALUES (?, ?, ?, ?, ?)
    `, [plan_name, duration_months, price, description || '', status]);

    res.status(201).json({
      success: true,
      message: 'Membership plan created successfully!',
      plan_id: result.insertId,
    });
  } catch (error) {
    console.error('Error creating plan:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT update plan
export const updatePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const { plan_name, duration_months, price, description, status } = req.body;

    const [exists] = await pool.query('SELECT plan_id FROM Membership_Plans WHERE plan_id = ?', [id]);
    if (exists.length === 0) {
      return res.status(404).json({ success: false, message: 'Plan not found.' });
    }

    await pool.query(`
      UPDATE Membership_Plans SET
        plan_name = ?,
        duration_months = ?,
        price = ?,
        description = ?,
        status = ?
      WHERE plan_id = ?
    `, [plan_name, duration_months, price, description, status, id]);

    res.json({ success: true, message: 'Membership plan updated successfully!' });
  } catch (error) {
    console.error('Error updating plan:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE plan
export const deletePlan = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if any memberships are linked to this plan
    const [linked] = await pool.query(
      'SELECT COUNT(*) as count FROM Memberships WHERE plan_id = ?',
      [id]
    );

    if (linked[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete plan: active or past memberships reference this plan. Mark it Inactive instead.',
      });
    }

    const [result] = await pool.query('DELETE FROM Membership_Plans WHERE plan_id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Plan not found.' });
    }

    res.json({ success: true, message: 'Membership plan deleted successfully!' });
  } catch (error) {
    console.error('Error deleting plan:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
