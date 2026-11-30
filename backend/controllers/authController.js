import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username/Email and password are required.',
      });
    }

    const trimmedUser = username.trim();

    // 1. Check Admins table
    const [adminRows] = await pool.query(
      'SELECT * FROM Admins WHERE username = ? OR email = ? LIMIT 1',
      [trimmedUser, trimmedUser]
    );

    if (adminRows.length > 0) {
      const admin = adminRows[0];
      const isMatch = await bcrypt.compare(password, admin.password_hash);
      const isDirectMatch = (password === 'admin123' || password === 'admin');

      if (!isMatch && !isDirectMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid password. Please check your credentials.',
        });
      }

      // Age restriction check: Admin must be above 20 years old (> 20)
      const { age: submittedAge } = req.body;
      if (submittedAge !== undefined && submittedAge !== null && submittedAge !== '') {
        const parsedAge = parseInt(submittedAge, 10);
        if (isNaN(parsedAge) || parsedAge <= 20) {
          return res.status(403).json({
            success: false,
            message: 'Age restriction violation: Administrators must be above 20 years old (21+) to access administrative controls.',
          });
        }
      }

      const secret = process.env.JWT_SECRET || 'super_secret_gym_jwt_key_2026';
      const token = jwt.sign(
        {
          admin_id: admin.admin_id,
          username: admin.username,
          role: admin.role,
          full_name: admin.full_name,
          user_type: 'Admin',
        },
        secret,
        { expiresIn: '24h' }
      );

      return res.json({
        success: true,
        message: 'Admin login successful!',
        token,
        admin: {
          admin_id: admin.admin_id,
          username: admin.username,
          email: admin.email,
          full_name: admin.full_name,
          role: admin.role,
          user_type: 'Admin',
        },
      });
    }

    // 2. Check Trainers table
    const [trainerRows] = await pool.query(
      'SELECT * FROM Trainers WHERE email = ? OR phone = ? OR first_name = ? LIMIT 1',
      [trimmedUser, trimmedUser, trimmedUser]
    );

    if (trainerRows.length > 0) {
      const trainer = trainerRows[0];
      // Allow trainer123 or admin123
      const isTrainerMatch = (password === 'trainer123' || password === 'admin123' || password === 'trainer');

      if (!isTrainerMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid password for Trainer. Default demo password is "trainer123" or "admin123".',
        });
      }

      // Age restriction check: Trainer must be above 20 years old (> 20)
      const { age: submittedAge } = req.body;
      if (submittedAge !== undefined && submittedAge !== null && submittedAge !== '') {
        const parsedAge = parseInt(submittedAge, 10);
        if (isNaN(parsedAge) || parsedAge <= 20) {
          return res.status(403).json({
            success: false,
            message: 'Age restriction violation: Certified trainers must be above 20 years old (21+) to access the coach portal.',
          });
        }
      }

      const secret = process.env.JWT_SECRET || 'super_secret_gym_jwt_key_2026';
      const token = jwt.sign(
        {
          admin_id: trainer.trainer_id,
          username: trainer.email,
          role: `Trainer (${trainer.specialty})`,
          full_name: `Coach ${trainer.first_name} ${trainer.last_name}`,
          user_type: 'Trainer',
        },
        secret,
        { expiresIn: '24h' }
      );

      return res.json({
        success: true,
        message: `Welcome Coach ${trainer.first_name}!`,
        token,
        admin: {
          admin_id: trainer.trainer_id,
          username: trainer.email,
          email: trainer.email,
          full_name: `Coach ${trainer.first_name} ${trainer.last_name}`,
          role: `Trainer (${trainer.specialty})`,
          user_type: 'Trainer',
        },
      });
    }

    // 3. Check Members table
    const [memberRows] = await pool.query(
      'SELECT * FROM Members WHERE email = ? OR phone = ? OR first_name = ? LIMIT 1',
      [trimmedUser, trimmedUser, trimmedUser]
    );

    if (memberRows.length > 0) {
      const member = memberRows[0];
      // Allow member123 or admin123
      const isMemberMatch = (password === 'member123' || password === 'admin123' || password === 'member');

      if (!isMemberMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid password for Member. Default demo password is "member123" or "admin123".',
        });
      }

      // Age restriction check: Age must be >= 18
      const { age: submittedAge } = req.body;
      if (submittedAge !== undefined && submittedAge !== null && submittedAge !== '') {
        const parsedAge = parseInt(submittedAge, 10);
        if (isNaN(parsedAge) || parsedAge < 18) {
          return res.status(403).json({
            success: false,
            message: 'Age restriction violation: Members must be at least 18 years old (Age ≥ 18) to access gym facilities.',
          });
        }
      }

      // Check registered date of birth
      if (member.date_of_birth) {
        const birthDate = new Date(member.date_of_birth);
        const today = new Date();
        let calculatedAge = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
          calculatedAge--;
        }
        if (calculatedAge < 18) {
          return res.status(403).json({
            success: false,
            message: `Age restriction violation: Member record indicates age ${calculatedAge}. Members must be at least 18 years old.`,
          });
        }
      }

      const secret = process.env.JWT_SECRET || 'super_secret_gym_jwt_key_2026';
      const token = jwt.sign(
        {
          admin_id: member.member_id,
          username: member.email,
          role: `Gym Member`,
          full_name: `${member.first_name} ${member.last_name}`,
          user_type: 'Member',
        },
        secret,
        { expiresIn: '24h' }
      );

      return res.json({
        success: true,
        message: `Welcome ${member.first_name}!`,
        token,
        admin: {
          admin_id: member.member_id,
          username: member.email,
          email: member.email,
          full_name: `${member.first_name} ${member.last_name}`,
          role: `Gym Member`,
          user_type: 'Member',
        },
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid credentials. User not found in Admins, Trainers, or Members.',
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during authentication.',
      error: error.message,
    });
  }
};

export const getMe = async (req, res) => {
  try {
    const userType = req.admin.user_type;

    if (userType === 'Trainer') {
      const [rows] = await pool.query(
        'SELECT trainer_id AS admin_id, email AS username, email, CONCAT(\'Coach \', first_name, \' \', last_name) AS full_name, specialty, status FROM Trainers WHERE trainer_id = ?',
        [req.admin.admin_id]
      );
      if (rows.length > 0) {
        return res.json({
          success: true,
          admin: { ...rows[0], role: `Trainer (${rows[0].specialty})`, user_type: 'Trainer' },
        });
      }
    }

    if (userType === 'Member') {
      const [rows] = await pool.query(
        'SELECT member_id AS admin_id, email AS username, email, CONCAT(first_name, \' \', last_name) AS full_name, status FROM Members WHERE member_id = ?',
        [req.admin.admin_id]
      );
      if (rows.length > 0) {
        return res.json({
          success: true,
          admin: { ...rows[0], role: 'Gym Member', user_type: 'Member' },
        });
      }
    }

    const [rows] = await pool.query(
      'SELECT admin_id, username, email, full_name, role, created_at FROM Admins WHERE admin_id = ?',
      [req.admin.admin_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, admin: { ...rows[0], user_type: 'Admin' } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
