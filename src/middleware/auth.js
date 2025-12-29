/**
 * Authentication Middleware
 * 
 * Validates API key from request header.
 * Expects: Authorization: Bearer YOUR_API_KEY
 */

const API_KEY = process.env.API_KEY || 'default-api-key-change-me';

/**
 * Validate API key from request
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Next middleware function
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  // Check if Authorization header exists
  if (!authHeader) {
    return res.status(401).json({
      status: 'error',
      error: {
        code: 'UNAUTHORIZED',
        message: 'Missing Authorization header. Expected: Bearer YOUR_API_KEY'
      }
    });
  }
  
  // Check Bearer token format
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({
      status: 'error',
      error: {
        code: 'INVALID_AUTH_FORMAT',
        message: 'Invalid Authorization header format. Expected: Bearer YOUR_API_KEY'
      }
    });
  }
  
  const token = parts[1];
  
  // Validate API key
  if (token !== API_KEY) {
    return res.status(401).json({
      status: 'error',
      error: {
        code: 'INVALID_API_KEY',
        message: 'Invalid API key provided'
      }
    });
  }
  
  // Authentication successful
  next();
};

/**
 * Optional: Check if authentication should be bypassed (for development)
 */
const isAuthBypassed = () => {
  return process.env.BYPASS_AUTH === 'true';
};

/**
 * Combined middleware that can be bypassed in development
 */
const optionalAuth = (req, res, next) => {
  if (isAuthBypassed()) {
    return next();
  }
  return authenticate(req, res, next);
};

module.exports = {
  authenticate,
  optionalAuth,
  isAuthBypassed,
  API_KEY
};
