#!/usr/bin/env node

const { Command } = require('commander');
const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const { execSync } = require('child_process');
const prompts = require('prompts');

// Import utilities and config
const log = require('./utils/logger');
const { detectPackageManager, checkAndInstallDependencies } = require('./utils/package-manager');
const {
  parsePrismaSchema,
  findModel,
  getModelNames,
  modelHasDeletedAt,
  getRelationFields,
  validateRequiredFields,
} = require('./utils/prisma');
const { isValidEmail, validatePassword } = require('./utils/validators');
const { lowercase, pascalToCamel, pascalToKebab, formatDatabaseUrl } = require('./utils/helpers');
const { generateMainRoute, generateIdRoute } = require('./templates/crud');
const generateRegisterRoute = require('./templates/auth/register');
const generateLoginRoute = require('./templates/auth/login');
const generateMeRoute = require('./templates/auth/me');
const generateLogoutRoute = require('./templates/auth/logout');
const generateVerifyRoute = require('./templates/auth/verify');
const generateResendVerificationRoute = require('./templates/auth/resend-verification');
const roleTemplate = require('./templates/helpers/role');
const mailerTemplate = require('./templates/helpers/mailer');
const {
  REQUIRED_PACKAGES,
  DEV_PACKAGES,
  DEFAULT_OUTPUT_DIR,
  DEFAULT_AUTH_OUTPUT_DIR,
  JWT_SECRET_DEFAULT,
  JWT_EXPIRES_IN,
  VERIFICATION_TOKEN_EXPIRES_IN,
  RATE_LIMIT_MINUTES,
  MAIL_CONFIG,
  DEFAULT_APP_URL,
  USER_REQUIRED_FIELDS,
  PRISMA_OUTPUT_PATH,
  PRISMA_PROVIDER,
  DB_DEFAULTS,
} = require('./config/constants');

const program = new Command();

// Command untuk init (install all required packages)
async function initProject() {
  try {
    log.info('🚀 Initializing prisma-prenji-v1 dependencies...\n');

    const requiredPackages = REQUIRED_PACKAGES;
    const devPackages = DEV_PACKAGES;

    // Check if TypeScript project
    const hasTsConfig = await fs.pathExists(path.join(process.cwd(), 'tsconfig.json'));
    
    log.cyan('📋 Required packages:');
    log.gray(`   Production: ${requiredPackages.join(', ')}`);
    if (hasTsConfig) {
      log.gray(`   Development: ${devPackages.join(', ')}`);
    }
    console.log('');

    // Install production dependencies
    const success = await checkAndInstallDependencies(requiredPackages, { dev: false });
    
    if (!success) {
      log.error('❌ Failed to install production dependencies');
      return;
    }

    // Install dev dependencies for TypeScript projects
    if (hasTsConfig) {
      console.log('');
      await checkAndInstallDependencies(devPackages, { dev: true });
    }

    log.success('\n✨ Dependencies installed successfully!');
    log.cyan('\n📝 Next steps:');
    log.gray('   1. Run: npx prisma-prenji-v1 setup-database');
    log.gray('   2. Define your models in prisma/schema.prisma');
    log.gray('   3. Run: npx prisma-prenji-v1 install-role-helper');
    log.gray('   4. Run: npx prisma-prenji-v1 install-email-helper');
    log.gray('   5. Run: npx prisma-prenji-v1 generate-auth');
    log.gray('   6. Run: npx prisma-prenji-v1 generate-crud --model YourModel');
    
  } catch (error) {
    log.error('❌ Error during initialization:', error);
    throw error;
  }
}

// Command untuk setup Prisma 7 dengan MariaDB adapter
async function setupPrisma() {
  try {
    log.info('🔧 Setting up Prisma 7 with MariaDB adapter...\n');

    // 1. Check if package.json exists
    const packageJsonPath = path.join(process.cwd(), 'package.json');
    if (!await fs.pathExists(packageJsonPath)) {
      console.error(chalk.red('❌ package.json not found. Please run this command in a Node.js project.'));
      return;
    }

    // 2. Interactive prompts untuk database config
    console.log(chalk.cyan('📝 Database Configuration:\n'));
    
    const response = await prompts([
      {
        type: 'text',
        name: 'username',
        message: 'Database username:',
        initial: 'root',
      },
      {
        type: 'password',
        name: 'password',
        message: 'Database password (leave empty if none):',
      },
      {
        type: 'text',
        name: 'database',
        message: 'Database name:',
        initial: 'mydb',
        validate: value => value.length > 0 ? true : 'Database name is required',
      },
      {
        type: 'text',
        name: 'host',
        message: 'Database host:',
        initial: 'localhost',
      },
      {
        type: 'number',
        name: 'port',
        message: 'Database port:',
        initial: 3306,
      },
    ]);

    // Check if user cancelled
    if (!response.database) {
      console.log(chalk.yellow('\n⚠️  Setup cancelled'));
      return;
    }

    const { username, password, database, host, port } = response;

    console.log(chalk.blue('\n📦 Initializing Prisma...\n'));

    // 3. Run prisma init
    try {
      execSync('npx prisma init --datasource-provider mysql --output ../generated/prisma', {
        stdio: 'inherit',
        cwd: process.cwd(),
      });
      console.log(chalk.green('✅ Prisma initialized\n'));
    } catch (error) {
      console.error(chalk.red('❌ Failed to initialize Prisma:'), error.message);
      return;
    }

    // 3.1 Update schema.prisma with default User model
    const schemaPath = path.join(process.cwd(), 'prisma', 'schema.prisma');
    const defaultSchema = `generator client {
  provider = "prisma-client-js"
  output   = "../generated/prisma"
}

datasource db {
  provider = "mysql"
}

// Role Enum for type-safe role management
enum Role {
  MEMBER
  ADMIN
  SUPERADMIN
}

// Default User Model
model User {
  id         String    @id @default(uuid())
  name       String
  email      String    @unique
  password   String
  role       Role      @default(MEMBER)
  verifiedAt DateTime?
  createdAt  DateTime  @default(now())
  updatedAt  DateTime  @updatedAt
  deletedAt  DateTime?

  @@index([email])
  @@map("users")
}
`;

    await fs.writeFile(schemaPath, defaultSchema);
    console.log(chalk.green('✅ Default User model added to schema'));

    // 4. Create/Update .env file
    const envPath = path.join(process.cwd(), '.env');
    
    // Generate DATABASE_URL based on whether password is empty or not
    const databaseUrl = password 
      ? `mysql://${username}:${password}@${host}:${port}/${database}`
      : `mysql://${username}@${host}:${port}/${database}`;
    
    const envContent = `DATABASE_URL="${databaseUrl}"

# Database Configuration (for Prisma 7 with MariaDB Adapter)
DATABASE_USER="${username}"
DATABASE_PASSWORD="${password}"
DATABASE_NAME="${database}"
DATABASE_HOST="${host}"
DATABASE_PORT=${port}

# JWT Secret (change this in production!)
JWT_SECRET="your-secret-key-change-this-in-production"

# Application URL
APP_URL="http://localhost:3000"

# Email Configuration (Gmail SMTP)
# Note: For Gmail, you need to use App Password, not your regular password
# 1. Enable 2-Factor Authentication in your Google Account
# 2. Generate App Password: https://myaccount.google.com/apppasswords
# 3. Use the generated 16-character password below
MAIL_HOST="smtp.gmail.com"
MAIL_PORT=587
MAIL_USER="your-email@gmail.com"
MAIL_PASSWORD="your-app-password-here"
MAIL_FROM="Your App <your-email@gmail.com>"
`;

    await fs.writeFile(envPath, envContent);
    console.log(chalk.green('✅ .env file created'));

    // 5. Create lib/prisma.ts
    const libPath = path.join(process.cwd(), 'lib');
    await fs.ensureDir(libPath);

    const prismaClientContent = `import "dotenv/config";
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client';

const adapter = new PrismaMariaDb({
  host: process.env.DATABASE_HOST,
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  connectionLimit: 5
});

const prisma = new PrismaClient({ adapter });

export { prisma };
`;

    const prismaClientPath = path.join(libPath, 'prisma.ts');
    await fs.writeFile(prismaClientPath, prismaClientContent);
    console.log(chalk.green('✅ lib/prisma.ts created'));

    // 7. Success message & next steps
    console.log(chalk.green('\n✨ Prisma setup complete!\n'));
    console.log(chalk.cyan('📋 Configuration:'));
    console.log(chalk.gray(`   Database: ${database}`));
    console.log(chalk.gray(`   Host: ${host}:${port}`));
    console.log(chalk.gray(`   User: ${username}`));
    console.log(chalk.gray(`   Adapter: @prisma/adapter-mariadb`));

    console.log(chalk.yellow('\n📝 Next steps:'));
    console.log(chalk.gray('   1. Review prisma/schema.prisma (User model included)'));
    console.log(chalk.gray('   2. Update .env with your Gmail SMTP credentials'));
    console.log(chalk.gray('   3. Add more models if needed'));
    console.log(chalk.gray('   4. Run: npx prisma migrate dev --name init'));
    console.log(chalk.gray('   5. Run: npx prisma generate'));
    console.log(chalk.gray('   6. Run: npx prisma-prenji-v1 install-role'));
    console.log(chalk.gray('   7. Run: npx prisma-prenji-v1 install-mailer'));
    console.log(chalk.gray('   8. Run: npx prisma-prenji-v1 generate-auth'));

  } catch (error) {
    console.error(chalk.red('❌ Error during Prisma setup:'), error);
    throw error;
  }
}

// Command untuk install role lib
async function installRoleLib() {
  try {
    const libPath = path.join(process.cwd(), 'lib');
    const rolePath = path.join(libPath, 'role.ts');

    // Cek apakah lib folder exists
    await fs.ensureDir(libPath);

    // Cek apakah role.ts sudah ada
    if (await fs.pathExists(rolePath)) {
      console.log(chalk.yellow('⚠️  role.ts already exists, skipping...'));
      return;
    }

    // Buat role.ts
    await fs.writeFile(rolePath, roleTemplate);
    console.log(chalk.green('✅ role.ts created successfully in lib/role.ts'));
  } catch (error) {
    console.error(chalk.red('❌ Error installing role lib:'), error);
    throw error;
  }
}

// Command untuk install mailer lib
async function installMailerLib() {
  try {
    console.log(chalk.blue('📧 Installing mailer helper...\n'));

    const libPath = path.join(process.cwd(), 'lib');
    const mailerPath = path.join(libPath, 'mailer.ts');

    // Cek apakah lib folder exists
    await fs.ensureDir(libPath);

    // Cek apakah mailer.ts sudah ada
    if (await fs.pathExists(mailerPath)) {
      console.log(chalk.yellow('⚠️  mailer.ts already exists, skipping...'));
      return;
    }

    // Buat mailer.ts
    await fs.writeFile(mailerPath, mailerTemplate);
    console.log(chalk.green('✅ mailer.ts created successfully in lib/mailer.ts'));

    console.log(chalk.yellow('\n⚠️  Important:'));
    console.log(chalk.gray('   1. Update .env with your Gmail SMTP credentials'));
    console.log(chalk.gray('   2. For Gmail, use App Password (not regular password)'));
    console.log(chalk.gray('   3. Enable 2FA: https://myaccount.google.com/security'));
    console.log(chalk.gray('   4. Generate App Password: https://myaccount.google.com/apppasswords'));
    console.log(chalk.gray('   5. Update APP_URL in .env for verification links'));

  } catch (error) {
    console.error(chalk.red('❌ Error installing mailer lib:'), error);
    throw error;
  }
}

// Command untuk generate authentication routes
async function generateAuth(options) {
  try {
    console.log(chalk.blue('🔐 Generating authentication routes...\n'));

    // 1. Parse Prisma schema
    const { dmmf, schemaPath } = await parsePrismaSchema(null, true);

    // 2. Cari User model
    const userModel = findModel(dmmf, 'user');

    if (!userModel) {
      console.error(chalk.red('❌ User model not found in schema.prisma'));
      console.log(chalk.yellow('Available models:'), getModelNames(dmmf).join(', '));
      return;
    }

    // 3. Validasi required fields
    const validation = validateRequiredFields(userModel, USER_REQUIRED_FIELDS);

    if (!validation.valid) {
      console.error(chalk.red('❌ User model is missing required fields:'), validation.missingFields.join(', '));
      console.log(chalk.yellow('Please add these fields to your User model in schema.prisma'));
      return;
    }

    console.log(chalk.green('✓ User model validation passed\n'));

    // 4. Generate folder structure
    const outputDir = options.output || path.join(process.cwd(), 'app', 'api', 'auth');
    const registerFolder = path.join(outputDir, 'register');
    const loginFolder = path.join(outputDir, 'login');
    const meFolder = path.join(outputDir, 'me');
    const logoutFolder = path.join(outputDir, 'logout');
    const verifyFolder = path.join(outputDir, 'verify');
    const resendFolder = path.join(outputDir, 'resend-verification');

    await fs.ensureDir(registerFolder);
    await fs.ensureDir(loginFolder);
    await fs.ensureDir(meFolder);
    await fs.ensureDir(logoutFolder);
    await fs.ensureDir(verifyFolder);
    await fs.ensureDir(resendFolder);

    // 5. Generate routes
    console.log(chalk.cyan('📝 Generating routes...'));
    
    const registerContent = generateRegisterRoute(userModel);
    const loginContent = generateLoginRoute();
    const meContent = generateMeRoute(userModel);
    const logoutContent = generateLogoutRoute();
    const verifyContent = generateVerifyRoute();
    const resendContent = generateResendVerificationRoute();

    await fs.writeFile(path.join(registerFolder, 'route.ts'), registerContent);
    console.log(chalk.gray('   ✓ register/route.ts'));
    
    await fs.writeFile(path.join(loginFolder, 'route.ts'), loginContent);
    console.log(chalk.gray('   ✓ login/route.ts'));
    
    await fs.writeFile(path.join(meFolder, 'route.ts'), meContent);
    console.log(chalk.gray('   ✓ me/route.ts'));
    
    await fs.writeFile(path.join(logoutFolder, 'route.ts'), logoutContent);
    console.log(chalk.gray('   ✓ logout/route.ts'));

    await fs.writeFile(path.join(verifyFolder, 'route.ts'), verifyContent);
    console.log(chalk.gray('   ✓ verify/route.ts'));

    await fs.writeFile(path.join(resendFolder, 'route.ts'), resendContent);
    console.log(chalk.gray('   ✓ resend-verification/route.ts'));

    console.log(chalk.green('\n✅ Authentication routes generated successfully!'));
    console.log(chalk.cyan(`📁 Output directory: ${path.relative(process.cwd(), outputDir)}`));
    
    console.log(chalk.blue('\n📋 Generated endpoints:'));
    console.log(chalk.gray('   POST   /api/auth/register             - Register new user'));
    console.log(chalk.gray('   POST   /api/auth/login                - Login and get JWT token'));
    console.log(chalk.gray('   GET    /api/auth/me                   - Get current user data'));
    console.log(chalk.gray('   POST   /api/auth/logout               - Logout and clear cookie'));
    console.log(chalk.gray('   POST   /api/auth/verify               - Verify email with token'));
    console.log(chalk.gray('   POST   /api/auth/resend-verification  - Resend verification email'));

    console.log(chalk.yellow('\n⚠️  Important:'));
    console.log(chalk.gray('   1. Add JWT_SECRET to your .env file'));
    console.log(chalk.gray('   2. Configure Gmail SMTP in .env (MAIL_HOST, MAIL_USER, MAIL_PASSWORD)'));
    console.log(chalk.gray('   3. Make sure to run: npx prisma-prenji-v1 init'));
    console.log(chalk.gray('   4. Make sure to run: npx prisma-prenji-v1 install-mailer'));
    console.log(chalk.gray('   5. Users must verify email before they can login'));

  } catch (error) {
    console.error(chalk.red('❌ Error generating auth routes:'), error);
    throw error;
  }
}

// Helper function untuk generate CRUD untuk satu model
async function generateCRUDForModel(modelName, dmmf, options, roleAccess) {
  const model = findModel(dmmf, modelName);

  if (!model) {
    console.error(chalk.red(`❌ Model "${modelName}" not found in schema.prisma`));
    return false;
  }

  // Generate folder structure - gunakan camelCase untuk path
  const outputDir = options.output || path.join(process.cwd(), 'app', 'api');
  const modelPath = pascalToCamel(modelName); // ForumCategory → forumCategory
  const modelFolder = path.join(outputDir, modelPath);
  const idFolder = path.join(modelFolder, '[id]');

  await fs.ensureDir(modelFolder);
  await fs.ensureDir(idFolder);

  // Generate routes
  const skipRelationValidation = options.skipRelationValidation || false;
  const mainRouteContent = generateMainRoute(model, modelName, dmmf, skipRelationValidation, roleAccess);
  const idRouteContent = generateIdRoute(model, modelName, dmmf, skipRelationValidation, roleAccess);

  await fs.writeFile(path.join(modelFolder, 'route.ts'), mainRouteContent);
  await fs.writeFile(path.join(idFolder, 'route.ts'), idRouteContent);

  console.log(chalk.green(`✅ ${modelName} routes generated!`));
  console.log(chalk.cyan(`   📁 ${path.relative(process.cwd(), modelFolder)}/route.ts`));
  console.log(chalk.cyan(`   📁 ${path.relative(process.cwd(), idFolder)}/route.ts`));
  console.log(chalk.gray(`   🛡️  Access: ${roleAccess === 'public' ? 'Public' : roleAccess + ' and above'}`));
  
  // Show relation info
  const relationFields = getRelationFields(model);
  
  if (relationFields.length > 0 && !skipRelationValidation) {
    console.log(chalk.gray('   🔗 Relation validations:'));
    relationFields.forEach(f => {
      const fkField = f.relationFromFields[0];
      console.log(chalk.gray(`      ✓ ${fkField} → ${f.type}`));
    });
  } else if (skipRelationValidation && relationFields.length > 0) {
    console.log(chalk.yellow('   ⚠️  Relation validation skipped'));
  }
  
  console.log(chalk.gray('   📋 Endpoints:'));
  console.log(chalk.gray(`      GET    /api/${modelPath}`));
  console.log(chalk.gray(`      POST   /api/${modelPath}`));
  console.log(chalk.gray(`      GET    /api/${modelPath}/[id]`));
  console.log(chalk.gray(`      PUT    /api/${modelPath}/[id]`));
  console.log(chalk.gray(`      DELETE /api/${modelPath}/[id]`));
  console.log('');

  return true;
}

// Main command untuk generate CRUD
async function generateCRUD(modelName, options) {
  try {
    // Parse Prisma schema
    const { dmmf } = await parsePrismaSchema(null, true);
    const availableModels = getModelNames(dmmf);

    // Cari Role enum di schema
    const roleEnum = dmmf.datamodel.enums.find(e => e.name === 'Role');
    let roleChoices = [{ title: 'Public (No authentication required)', value: 'public' }];
    
    if (roleEnum) {
      roleEnum.values.forEach((val, index) => {
        roleChoices.push({
          title: `${val.name} (and above)`,
          value: val.name
        });
      });
    } else {
      // Fallback jika tidak ada Role enum
      roleChoices.push(
        { title: 'MEMBER (and above)', value: 'MEMBER' },
        { title: 'ADMIN (and above)', value: 'ADMIN' },
        { title: 'SUPERADMIN only', value: 'SUPERADMIN' }
      );
    }

    // Tanya role access
    const roleResponse = await prompts({
      type: 'select',
      name: 'roleAccess',
      message: 'What role can access this API?',
      choices: roleChoices,
      initial: 1 // Default ke role pertama setelah public
    });

    if (!roleResponse.roleAccess) {
      console.log(chalk.yellow('❌ Operation cancelled'));
      return;
    }

    const roleAccess = roleResponse.roleAccess;

    // Jika tidak ada model name, generate untuk semua model
    if (!modelName) {
      console.log(chalk.blue(`\n🚀 Generating CRUD for ALL models...\n`));
      console.log(chalk.cyan(`📋 Found ${availableModels.length} models: ${availableModels.join(', ')}`));
      console.log(chalk.cyan(`🛡️  Access Level: ${roleAccess === 'public' ? 'Public' : roleAccess + ' and above'}\n`));

      let successCount = 0;
      let failCount = 0;

      for (const model of availableModels) {
        console.log(chalk.blue(`\n🔧 Generating CRUD for: ${model}`));
        const success = await generateCRUDForModel(model, dmmf, options, roleAccess);
        if (success) {
          successCount++;
        } else {
          failCount++;
        }
      }

      console.log(chalk.green(`\n✨ Generation complete!`));
      console.log(chalk.cyan(`   ✅ Success: ${successCount} models`));
      if (failCount > 0) {
        console.log(chalk.red(`   ❌ Failed: ${failCount} models`));
      }

      return;
    }

    // Generate untuk satu model saja
    console.log(chalk.blue(`\n🚀 Generating CRUD for model: ${modelName}`));
    console.log(chalk.cyan(`🛡️  Access Level: ${roleAccess === 'public' ? 'Public' : roleAccess + ' and above'}\n`));

    const model = findModel(dmmf, modelName);

    if (!model) {
      console.error(chalk.red(`❌ Model "${modelName}" not found in schema.prisma`));
      console.log(chalk.yellow('Available models:'), availableModels.join(', '));
      return;
    }

    // 3. Generate folder structure - gunakan camelCase untuk path
    const outputDir = options.output || path.join(process.cwd(), 'app', 'api');
    const modelPath = pascalToCamel(modelName); // ForumCategory → forumCategory
    const modelFolder = path.join(outputDir, modelPath);
    const idFolder = path.join(modelFolder, '[id]');

    await fs.ensureDir(modelFolder);
    await fs.ensureDir(idFolder);

    // 4. Generate routes
    const skipRelationValidation = options.skipRelationValidation || false;
    const mainRouteContent = generateMainRoute(model, modelName, dmmf, skipRelationValidation, roleAccess);
    const idRouteContent = generateIdRoute(model, modelName, dmmf, skipRelationValidation, roleAccess);

    await fs.writeFile(path.join(modelFolder, 'route.ts'), mainRouteContent);
    await fs.writeFile(path.join(idFolder, 'route.ts'), idRouteContent);

    console.log(chalk.green(`✅ CRUD routes generated successfully!`));
    console.log(chalk.cyan(`📁 Main route: ${path.relative(process.cwd(), modelFolder)}/route.ts`));
    console.log(chalk.cyan(`📁 ID route: ${path.relative(process.cwd(), idFolder)}/route.ts`));
    console.log(chalk.gray(`🛡️  Access: ${roleAccess === 'public' ? 'Public' : roleAccess + ' and above'}`));
    
    // Show relation info
    const relationFields = getRelationFields(model);
    
    if (relationFields.length > 0 && !skipRelationValidation) {
      console.log(chalk.blue('\n🔗 Relation validations:'));
      relationFields.forEach(f => {
        const fkField = f.relationFromFields[0];
        console.log(chalk.gray(`   ✓ ${fkField} → ${f.type} (validated)`));
      });
    } else if (skipRelationValidation && relationFields.length > 0) {
      console.log(chalk.yellow('\n⚠️  Relation validation skipped'));
    }
    
    console.log(chalk.blue('\n📋 Generated endpoints:'));
    console.log(chalk.gray(`   GET    /api/${modelPath}       - Get all ${modelName}s (paginated)`));
    console.log(chalk.gray(`   POST   /api/${modelPath}       - Create ${modelName}`));
    console.log(chalk.gray(`   GET    /api/${modelPath}/[id]  - Get ${modelName} by ID`));
    console.log(chalk.gray(`   PUT    /api/${modelPath}/[id]  - Update ${modelName}`));
    console.log(chalk.gray(`   DELETE /api/${modelPath}/[id]  - Delete ${modelName}`));

  } catch (error) {
    console.error(chalk.red('❌ Error generating CRUD:'), error);
    throw error;
  }
}

// Setup CLI commands
program
  .name('prisma-prenji-v1')
  .description('🚀 CLI for generating Next.js 16 + Prisma 7 CRUD & Auth routes with MariaDB')
  .version('1.0.0');

// Command: install-deps
program
  .command('install-deps')
  .description('📦 Install all required dependencies (Step 1)')
  .action(async () => {
    await initProject();
  });

// Command: setup-database
program
  .command('setup-database')
  .description('🗄️  Setup Prisma 7 with MariaDB adapter and configure database (Step 2)')
  .action(async () => {
    await setupPrisma();
  });

// Command: generate-crud
program
  .command('generate-crud')
  .description('🔧 Generate CRUD API routes for Prisma model(s) (Step 4)')
  .option('-m, --model <model>', 'Model name (optional: if not specified, generates for ALL models)')
  .option('-o, --output <path>', 'Output directory (default: app/api)', 'app/api')
  .option('--skip-relation-validation', 'Skip foreign key validation for related models')
  .action(async (options) => {
    await generateCRUD(options.model, options);
  });

// Command: generate-auth
program
  .command('generate-auth')
  .description('🔐 Generate authentication API routes (register, login, verify, etc.) (Step 3b)')
  .option('-o, --output <path>', 'Output directory (default: app/api/auth)', 'app/api/auth')
  .action(async (options) => {
    await generateAuth(options);
  });

// Command: install-role-helper
program
  .command('install-role-helper')
  .description('🛡️  Install role-based access control (RBAC) helper in lib/role.ts (Step 3a)')
  .action(async () => {
    await installRoleLib();
  });

// Command: install-email-helper
program
  .command('install-email-helper')
  .description('📧 Install email verification helper in lib/mailer.ts (Step 3a)')
  .action(async () => {
    await installMailerLib();
  });

// Legacy command aliases (for backward compatibility)
program
  .command('init')
  .description('(Alias for install-deps)')
  .action(async () => {
    await initProject();
  });

program
  .command('setup-prisma')
  .description('(Alias for setup-database)')
  .action(async () => {
    await setupPrisma();
  });

program
  .command('generate')
  .description('(Alias for generate-crud)')
  .option('-m, --model <model>', 'Model name (optional: if not specified, generates for ALL models)')
  .option('-o, --output <path>', 'Output directory (default: app/api)', 'app/api')
  .option('--skip-relation-validation', 'Skip foreign key validation for related models')
  .action(async (options) => {
    await generateCRUD(options.model, options);
  });

program
  .command('install-role')
  .description('(Alias for install-role-helper)')
  .action(async () => {
    await installRoleLib();
  });

program
  .command('install-auth-helper')
  .description('(Alias for install-role-helper)')
  .action(async () => {
    await installRoleLib();
  });

program
  .command('install-mailer')
  .description('(Alias for install-email-helper)')
  .action(async () => {
    await installMailerLib();
  });

program
  .command('debug')
  .description('Show diagnostic information')
  .action(async () => {
    console.log(chalk.blue('🔍 Diagnostic Information:\n'));
    
    // Node version
    console.log(chalk.cyan('Node.js:'), process.version);
    
    // CLI version
    const cliPackageJson = require(path.join(__dirname, '..', 'package.json'));
    console.log(chalk.cyan('CLI Version:'), cliPackageJson.version);
    
    // @prisma/internals version
    try {
      const prismaInternalsPackage = require('@prisma/internals/package.json');
      console.log(chalk.cyan('@prisma/internals:'), prismaInternalsPackage.version);
    } catch (e) {
      console.log(chalk.red('@prisma/internals:'), 'Not found');
    }
    
    // Check if in a Prisma project
    const schemaPath = path.join(process.cwd(), 'prisma', 'schema.prisma');
    const hasSchema = await fs.pathExists(schemaPath);
    console.log(chalk.cyan('Prisma Schema:'), hasSchema ? chalk.green('Found') : chalk.red('Not found'));
    
    if (hasSchema) {
      const schemaContent = await fs.readFile(schemaPath, 'utf8');
      const models = schemaContent.match(/model\s+(\w+)/g) || [];
      console.log(chalk.cyan('Models found:'), models.map(m => m.replace('model ', '')).join(', ') || 'None');
    }
    
    // Project Prisma version
    try {
      const projectPackageJson = require(path.join(process.cwd(), 'package.json'));
      if (projectPackageJson.dependencies?.prisma) {
        console.log(chalk.cyan('Project Prisma:'), projectPackageJson.dependencies.prisma);
      }
      if (projectPackageJson.dependencies?.['@prisma/client']) {
        console.log(chalk.cyan('Prisma Client:'), projectPackageJson.dependencies['@prisma/client']);
      }
    } catch (e) {
      console.log(chalk.yellow('Project package.json not found'));
    }
    
    console.log(chalk.gray('\n💡 Run "npm install @prisma/internals@latest" to update'));
  });

program.parse();