/**
 * Configuration constants for prisma-prenji-v1 CLI
 */

module.exports = {
  // Package dependencies
  REQUIRED_PACKAGES: [
    'bcryptjs',
    'jsonwebtoken',
    '@prisma/client',
    '@prisma/adapter-mariadb',
    'dotenv',
    'nodemailer',
  ],

  DEV_PACKAGES: [
    '@types/bcryptjs',
    '@types/jsonwebtoken',
    '@types/node',
    '@types/nodemailer',
    'prisma',
  ],

  // Default directories
  DEFAULT_OUTPUT_DIR: 'app/api',
  DEFAULT_AUTH_OUTPUT_DIR: 'app/api/auth',
  DEFAULT_LIB_DIR: 'lib',
  DEFAULT_PRISMA_DIR: 'prisma',

  // JWT & Authentication
  JWT_SECRET_DEFAULT: 'default-secret-key',
  JWT_EXPIRES_IN: '7d',
  VERIFICATION_TOKEN_EXPIRES_IN: '24h',

  // Email verification rate limiting
  RATE_LIMIT_MINUTES: 5,

  // Mail configuration defaults
  MAIL_CONFIG: {
    HOST: 'smtp.gmail.com',
    PORT: 587,
    SECURE: false, // true for 465, false for other ports
  },

  // Default app URL
  DEFAULT_APP_URL: 'http://localhost:3000',

  // User model required fields
  USER_REQUIRED_FIELDS: ['name', 'email', 'password', 'role'],

  // Prisma defaults
  PRISMA_OUTPUT_PATH: '../generated/prisma',
  PRISMA_PROVIDER: 'mysql',

  // Database defaults
  DB_DEFAULTS: {
    USERNAME: 'root',
    DATABASE: 'mydb',
    HOST: 'localhost',
    PORT: 3306,
  },
};
