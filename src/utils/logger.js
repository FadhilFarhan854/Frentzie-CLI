/**
 * Logger utility with consistent styling using chalk
 */

const chalk = require('chalk');

/**
 * Log info message in blue
 */
function info(message) {
  console.log(chalk.blue(message));
}

/**
 * Log success message in green
 */
function success(message) {
  console.log(chalk.green(message));
}

/**
 * Log warning message in yellow
 */
function warning(message) {
  console.log(chalk.yellow(message));
}

/**
 * Log error message in red
 */
function error(message, err) {
  if (err) {
    console.error(chalk.red(message), err);
  } else {
    console.error(chalk.red(message));
  }
}

/**
 * Log gray message (for secondary info)
 */
function gray(message) {
  console.log(chalk.gray(message));
}

/**
 * Log cyan message (for highlights)
 */
function cyan(message) {
  console.log(chalk.cyan(message));
}

/**
 * Log with custom chalk style
 */
function custom(chalkFn, message) {
  console.log(chalkFn(message));
}

module.exports = {
  info,
  success,
  warning,
  error,
  gray,
  cyan,
  custom,
  // Export chalk for special cases
  chalk,
};
