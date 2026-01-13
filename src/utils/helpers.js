/**
 * Helper utilities for string manipulation and formatting
 */

/**
 * Capitalize first letter of string
 * @param {string} str - String to capitalize
 * @returns {string}
 */
function capitalize(str) {
  if (!str || typeof str !== 'string') return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Convert string to lowercase
 * @param {string} str - String to convert
 * @returns {string}
 */
function lowercase(str) {
  if (!str || typeof str !== 'string') return '';
  return str.toLowerCase();
}

/**
 * Convert camelCase to snake_case
 * @param {string} str - CamelCase string
 * @returns {string}
 */
function camelToSnake(str) {
  if (!str || typeof str !== 'string') return '';
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

/**
 * Convert snake_case to camelCase
 * @param {string} str - Snake_case string
 * @returns {string}
 */
function snakeToCamel(str) {
  if (!str || typeof str !== 'string') return '';
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Convert PascalCase to camelCase
 * @param {string} str - PascalCase string
 * @returns {string}
 */
function pascalToCamel(str) {
  if (!str || typeof str !== 'string') return '';
  return str.charAt(0).toLowerCase() + str.slice(1);
}

/**
 * Convert PascalCase to kebab-case
 * @param {string} str - PascalCase string (e.g., "ForumCategory")
 * @returns {string} kebab-case string (e.g., "forum-category")
 */
function pascalToKebab(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/([A-Z])/g, '-$1')
    .toLowerCase()
    .replace(/^-/, ''); // Remove leading dash
}

/**
 * Simple pluralize (adds 's' or handles common cases)
 * @param {string} word - Word to pluralize
 * @returns {string}
 */
function pluralize(word) {
  if (!word || typeof word !== 'string') return '';
  
  const lower = word.toLowerCase();
  
  // Common irregular plurals
  const irregulars = {
    person: 'people',
    child: 'children',
    man: 'men',
    woman: 'women',
    tooth: 'teeth',
    foot: 'feet',
    mouse: 'mice',
    goose: 'geese',
  };
  
  if (irregulars[lower]) {
    return irregulars[lower];
  }
  
  // Words ending in 'y' preceded by consonant: city → cities
  if (/[^aeiou]y$/i.test(word)) {
    return word.slice(0, -1) + 'ies';
  }
  
  // Words ending in 's', 'x', 'z', 'ch', 'sh': box → boxes
  if (/(?:s|x|z|ch|sh)$/i.test(word)) {
    return word + 'es';
  }
  
  // Words ending in 'f' or 'fe': knife → knives
  if (/fe?$/i.test(word)) {
    return word.replace(/fe?$/i, 'ves');
  }
  
  // Default: add 's'
  return word + 's';
}

/**
 * Format model name for file path (lowercase)
 * @param {string} modelName - Model name
 * @returns {string}
 */
function formatModelPath(modelName) {
  return lowercase(modelName);
}

/**
 * Format model name for variable (camelCase)
 * @param {string} modelName - Model name
 * @returns {string}
 */
function formatModelVariable(modelName) {
  return pascalToCamel(modelName);
}

/**
 * Truncate string to max length with ellipsis
 * @param {string} str - String to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string}
 */
function truncate(str, maxLength = 100) {
  if (!str || typeof str !== 'string') return '';
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength - 3) + '...';
}

/**
 * Remove extra whitespace and normalize
 * @param {string} str - String to normalize
 * @returns {string}
 */
function normalizeWhitespace(str) {
  if (!str || typeof str !== 'string') return '';
  return str.replace(/\s+/g, ' ').trim();
}

/**
 * Check if string is empty or whitespace
 * @param {string} str - String to check
 * @returns {boolean}
 */
function isEmpty(str) {
  return !str || /^\s*$/.test(str);
}

/**
 * Format database URL from components
 * @param {object} config - Database configuration
 * @returns {string}
 */
function formatDatabaseUrl(config) {
  const { provider = 'mysql', username, password, host, port, database } = config;
  
  if (password) {
    return `${provider}://${username}:${password}@${host}:${port}/${database}`;
  }
  return `${provider}://${username}@${host}:${port}/${database}`;
}

/**
 * Extract file extension from filename
 * @param {string} filename - Filename
 * @returns {string}
 */
function getFileExtension(filename) {
  if (!filename || typeof filename !== 'string') return '';
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

/**
 * Remove file extension from filename
 * @param {string} filename - Filename
 * @returns {string}
 */
function removeFileExtension(filename) {
  if (!filename || typeof filename !== 'string') return '';
  return filename.replace(/\.[^/.]+$/, '');
}

module.exports = {
  capitalize,
  lowercase,
  camelToSnake,
  snakeToCamel,
  pascalToCamel,
  pascalToKebab,
  pluralize,
  formatModelPath,
  formatModelVariable,
  truncate,
  normalizeWhitespace,
  isEmpty,
  formatDatabaseUrl,
  getFileExtension,
  removeFileExtension,
};
