import jwt from 'jsonwebtoken';

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Authentication token required.',
    });
  }

  try {
    const secret = process.env.JWT_SECRET || 'super_secret_gym_jwt_key_2026';
    const decoded = jwt.verify(token, secret);
    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired token. Please log in again.',
    });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.admin || req.admin.user_type !== 'Admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Admin privileges required to perform this modification.',
    });
  }
  next();
};
