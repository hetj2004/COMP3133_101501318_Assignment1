const jwt = require('jsonwebtoken');

const authenticate = async (req) => {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.replace('Bearer ', '');
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      return decoded; // user info stored in token
    } catch (err) {
      console.warn('Invalid token', err.message);
      return null;
    }
  }
  return null;
};

module.exports = { authenticate };
