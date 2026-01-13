/**
 * Validation utilities
 */

/**
 * Validate email format
 * @param {string} email - Email address to validate
 * @returns {boolean}
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @param {number} minLength - Minimum password length (default: 6)
 * @returns {object} { valid: boolean, error?: string }
 */
function validatePassword(password, minLength = 6) {
  if (!password) {
    return { valid: false, error: 'Password is required' };
  }
  
  if (password.length < minLength) {
    return { valid: false, error: `Password must be at least ${minLength} characters long` };
  }
  
  return { valid: true };
}

/**
 * Validate required fields in object
 * @param {object} data - Data object to validate
 * @param {string[]} requiredFields - Array of required field names
 * @returns {object} { valid: boolean, missingFields?: string[] }
 */
function validateRequiredFields(data, requiredFields) {
  const missingFields = requiredFields.filter(field => !data[field]);
  
  return {
    valid: missingFields.length === 0,
    missingFields: missingFields.length > 0 ? missingFields : undefined,
  };
}

/**
 * Validate model name format
 * @param {string} modelName - Model name to validate
 * @returns {object} { valid: boolean, error?: string }
 */
function validateModelName(modelName) {
  if (!modelName || typeof modelName !== 'string') {
    return { valid: false, error: 'Model name is required' };
  }
  
  // Should start with capital letter and contain only alphanumeric
  if (!/^[A-Z][a-zA-Z0-9]*$/.test(modelName)) {
    return { 
      valid: false, 
      error: 'Model name must start with capital letter and contain only alphanumeric characters' 
    };
  }
  
  return { valid: true };
}

/**
 * Validate port number
 * @param {number|string} port - Port number to validate
 * @returns {boolean}
 */
function isValidPort(port) {
  const portNum = typeof port === 'string' ? parseInt(port, 10) : port;
  return !isNaN(portNum) && portNum > 0 && portNum <= 65535;
}

/**
 * Sanitize string for safe output
 * @param {string} str - String to sanitize
 * @returns {string}
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/[<>]/g, '');
}

module.exports = {
  isValidEmail,
  validatePassword,
  validateRequiredFields,
  validateModelName,
  isValidPort,
  sanitizeString,
};
