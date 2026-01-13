# 🔧 CLI Refactoring Recommendations

## 📊 Current State Analysis

### **Problem: Monolithic File Structure**
- ❌ **index.js: 2020+ lines** - TOO BIG!
- ❌ All functions in one file
- ❌ Hard to maintain and debug
- ❌ Difficult to test individual components
- ❌ Poor code organization

---

## 🎯 Recommended Structure

### **Option 1: Modular Structure (Recommended)**

```
src/
├── index.js                    # CLI entry point (~100 lines)
├── commands/
│   ├── init.js                # initProject()
│   ├── setup-prisma.js        # setupPrisma()
│   ├── generate.js            # generateCRUD()
│   ├── generate-auth.js       # generateAuth()
│   ├── install-role.js        # installRoleLib()
│   ├── install-mailer.js      # installMailerLib()
│   └── debug.js               # debug command
├── templates/
│   ├── auth/
│   │   ├── register.js        # generateRegisterRoute()
│   │   ├── login.js           # generateLoginRoute()
│   │   ├── me.js              # generateMeRoute()
│   │   ├── logout.js          # generateLogoutRoute()
│   │   ├── verify.js          # generateVerifyRoute()
│   │   └── resend.js          # generateResendVerificationRoute()
│   ├── crud/
│   │   ├── main-route.js      # generateMainRoute()
│   │   └── id-route.js        # generateIdRoute()
│   ├── helpers/
│   │   ├── role.js            # roleTemplate
│   │   └── mailer.js          # mailerTemplate
│   └── prisma/
│       └── schema.js          # defaultSchema template
├── utils/
│   ├── package-manager.js     # detectPackageManager(), checkAndInstallDependencies()
│   ├── prisma-parser.js       # getDMMF wrapper, model validation
│   ├── relation-validator.js  # generateRelationValidation(), modelHasDeletedAt()
│   └── logger.js              # Chalk wrapper for consistent logging
└── config/
    └── constants.js           # Constants, default values
```

---

## 📝 Detailed Breakdown

### **1. Entry Point (src/index.js)**

**Current:** 2020 lines  
**Target:** ~100 lines

```javascript
#!/usr/bin/env node

const { Command } = require('commander');
const chalk = require('chalk');

// Import commands
const initCommand = require('./commands/init');
const setupPrismaCommand = require('./commands/setup-prisma');
const generateCommand = require('./commands/generate');
const generateAuthCommand = require('./commands/generate-auth');
const installRoleCommand = require('./commands/install-role');
const installMailerCommand = require('./commands/install-mailer');
const debugCommand = require('./commands/debug');

const program = new Command();

// Setup CLI
program
  .name('prisma-prenji-v1')
  .description('Generate CRUD routes from Prisma models')
  .version('1.0.0');

// Register commands
program
  .command('init')
  .description('Install required dependencies')
  .action(initCommand);

program
  .command('setup-prisma')
  .description('Setup Prisma 7 with MariaDB adapter')
  .action(setupPrismaCommand);

program
  .command('generate')
  .description('Generate CRUD routes for a Prisma model')
  .option('-m, --model <model>', 'Model name to generate CRUD for')
  .option('-o, --output <path>', 'Output directory', 'app/api')
  .option('--skip-relation-validation', 'Skip FK validation')
  .action(generateCommand);

program
  .command('generate-auth')
  .description('Generate authentication routes')
  .option('-o, --output <path>', 'Output directory', 'app/api/auth')
  .action(generateAuthCommand);

program
  .command('install-role')
  .description('Install role.ts helper in lib folder')
  .action(installRoleCommand);

program
  .command('install-mailer')
  .description('Install mailer.ts helper for email verification')
  .action(installMailerCommand);

program
  .command('debug')
  .description('Show diagnostic information')
  .action(debugCommand);

program.parse();
```

**Benefits:**
- ✅ Clear, readable entry point
- ✅ Easy to add new commands
- ✅ Separation of concerns

---

### **2. Commands Directory**

Each command in separate file:

#### **src/commands/init.js**
```javascript
const { checkAndInstallDependencies } = require('../utils/package-manager');
const { log } = require('../utils/logger');
const { REQUIRED_PACKAGES, DEV_PACKAGES } = require('../config/constants');

module.exports = async function initCommand() {
  try {
    log.info('Initializing prisma-prenji-v1 dependencies...');
    
    // Implementation...
    
    log.success('Initialization complete!');
  } catch (error) {
    log.error('Error during initialization:', error);
    throw error;
  }
};
```

#### **src/commands/generate-auth.js**
```javascript
const { parsePrismaSchema } = require('../utils/prisma-parser');
const { log } = require('../utils/logger');
const registerTemplate = require('../templates/auth/register');
const loginTemplate = require('../templates/auth/login');
// ... other imports

module.exports = async function generateAuthCommand(options) {
  try {
    log.info('Generating authentication routes...');
    
    // Get DMMF
    const dmmf = await parsePrismaSchema();
    
    // Find User model
    const userModel = dmmf.datamodel.models.find(m => m.name === 'User');
    
    // Generate routes
    const registerContent = registerTemplate(userModel);
    const loginContent = loginTemplate();
    // ...
    
    log.success('Authentication routes generated!');
  } catch (error) {
    log.error('Error generating auth routes:', error);
    throw error;
  }
};
```

**Benefits:**
- ✅ Each command is self-contained
- ✅ Easy to test individually
- ✅ Clear responsibilities

---

### **3. Templates Directory**

#### **src/templates/auth/register.js**
```javascript
module.exports = function generateRegisterRoute(userModel) {
  const requiredFields = ['name', 'email', 'password', 'role'];
  // ... logic
  
  return `import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
// ... template code
`;
};
```

**Benefits:**
- ✅ Template code separated from logic
- ✅ Reusable and testable
- ✅ Easy to update templates

---

### **4. Utils Directory**

#### **src/utils/package-manager.js**
```javascript
const fs = require('fs-extra');
const path = require('path');
const { execSync } = require('child_process');

function detectPackageManager() {
  // Implementation
}

async function checkAndInstallDependencies(packages, options = {}) {
  // Implementation
}

module.exports = {
  detectPackageManager,
  checkAndInstallDependencies,
};
```

#### **src/utils/logger.js**
```javascript
const chalk = require('chalk');

module.exports = {
  info: (msg) => console.log(chalk.blue(msg)),
  success: (msg) => console.log(chalk.green(msg)),
  warning: (msg) => console.log(chalk.yellow(msg)),
  error: (msg, error) => {
    console.error(chalk.red(msg), error);
  },
  gray: (msg) => console.log(chalk.gray(msg)),
  cyan: (msg) => console.log(chalk.cyan(msg)),
};
```

#### **src/utils/prisma-parser.js**
```javascript
const { getDMMF } = require('@prisma/internals');
const fs = require('fs-extra');
const path = require('path');
const { log } = require('./logger');

async function parsePrismaSchema() {
  const schemaPath = path.join(process.cwd(), 'prisma', 'schema.prisma');
  
  if (!await fs.pathExists(schemaPath)) {
    throw new Error('schema.prisma not found');
  }

  const schemaContent = await fs.readFile(schemaPath, 'utf8');
  
  // Try multiple methods for compatibility
  try {
    return await getDMMF({ datamodel: schemaContent });
  } catch (error1) {
    try {
      return await getDMMF({ prismaSchema: schemaContent });
    } catch (error2) {
      try {
        return await getDMMF({ datamodelPath: schemaPath });
      } catch (error3) {
        throw new Error('Failed to parse Prisma schema');
      }
    }
  }
}

function validateUserModel(dmmf) {
  const userModel = dmmf.datamodel.models.find(m => m.name === 'User');
  
  if (!userModel) {
    throw new Error('User model not found in schema');
  }

  const requiredFields = ['name', 'email', 'password', 'role'];
  const userFields = userModel.fields.map(f => f.name);
  const missingFields = requiredFields.filter(f => !userFields.includes(f));

  if (missingFields.length > 0) {
    throw new Error(`Missing fields: ${missingFields.join(', ')}`);
  }

  return userModel;
}

module.exports = {
  parsePrismaSchema,
  validateUserModel,
};
```

#### **src/utils/relation-validator.js**
```javascript
function modelHasDeletedAt(dmmf, modelName) {
  const model = dmmf.datamodel.models.find(m => m.name === modelName);
  if (!model) return false;
  return model.fields.some(f => f.name === 'deletedAt');
}

function generateRelationValidation(model, dmmf, operation = 'create') {
  // Implementation
}

module.exports = {
  modelHasDeletedAt,
  generateRelationValidation,
};
```

**Benefits:**
- ✅ Reusable utility functions
- ✅ Single responsibility
- ✅ Easy to test

---

### **5. Config Directory**

#### **src/config/constants.js**
```javascript
module.exports = {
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
  
  DEFAULT_OUTPUT_DIR: 'app/api',
  DEFAULT_AUTH_OUTPUT_DIR: 'app/api/auth',
  
  JWT_EXPIRES_IN: '7d',
  VERIFICATION_TOKEN_EXPIRES_IN: '24h',
  RATE_LIMIT_MINUTES: 5,
  
  MAIL_CONFIG: {
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
  },
};
```

**Benefits:**
- ✅ Centralized configuration
- ✅ Easy to update values
- ✅ Clear defaults

---

## 🚀 Migration Plan

### **Phase 1: Create Directory Structure**
```bash
mkdir -p src/commands
mkdir -p src/templates/auth
mkdir -p src/templates/crud
mkdir -p src/templates/helpers
mkdir -p src/templates/prisma
mkdir -p src/utils
mkdir -p src/config
```

### **Phase 2: Extract Utils (Week 1)**
1. Create `src/utils/logger.js`
2. Create `src/utils/package-manager.js`
3. Create `src/utils/prisma-parser.js`
4. Create `src/utils/relation-validator.js`
5. Create `src/config/constants.js`

### **Phase 3: Extract Templates (Week 2)**
1. Move all `generate*Route()` functions to `src/templates/auth/`
2. Move `generateMainRoute()` and `generateIdRoute()` to `src/templates/crud/`
3. Move `roleTemplate` and `mailerTemplate` to `src/templates/helpers/`
4. Move schema template to `src/templates/prisma/`

### **Phase 4: Extract Commands (Week 3)**
1. Create individual command files
2. Update imports in each command
3. Test each command separately

### **Phase 5: Update Entry Point (Week 4)**
1. Create new slim `src/index.js`
2. Import all commands
3. Register commands
4. Test full CLI

### **Phase 6: Testing & Documentation**
1. Add unit tests for utils
2. Add integration tests for commands
3. Update documentation
4. Create CONTRIBUTING.md

---

## ✅ Benefits of Refactoring

### **Maintainability**
- ✅ Each file < 200 lines
- ✅ Clear separation of concerns
- ✅ Easy to find specific code

### **Testability**
- ✅ Unit test individual functions
- ✅ Mock dependencies easily
- ✅ Integration tests per command

### **Scalability**
- ✅ Add new commands easily
- ✅ Add new templates without touching logic
- ✅ Extend utils without breaking commands

### **Collaboration**
- ✅ Multiple developers can work simultaneously
- ✅ Clearer code review process
- ✅ Easier onboarding for new contributors

### **Performance**
- ✅ Lazy loading of commands
- ✅ Faster startup time
- ✅ Better memory management

---

## 📊 Before vs After Comparison

### **Before:**
```
src/
└── index.js (2020 lines) ❌
```

### **After:**
```
src/
├── index.js (100 lines) ✅
├── commands/ (7 files, ~150 lines each) ✅
├── templates/ (9 files, ~100 lines each) ✅
├── utils/ (4 files, ~100 lines each) ✅
└── config/ (1 file, ~50 lines) ✅

Total: 22 files, well-organized ✅
```

---

## 🎯 Quick Wins (Do First)

### **1. Extract Logger (30 minutes)**
```javascript
// Before
console.log(chalk.blue('message'));
console.log(chalk.green('success'));

// After
log.info('message');
log.success('success');
```

### **2. Extract Constants (30 minutes)**
```javascript
// Before
const requiredPackages = ['bcryptjs', 'jsonwebtoken', ...];

// After
const { REQUIRED_PACKAGES } = require('./config/constants');
```

### **3. Extract Package Manager Utils (1 hour)**
```javascript
// Before
function detectPackageManager() { ... }
async function checkAndInstallDependencies() { ... }

// After
const { detectPackageManager, checkAndInstallDependencies } = 
  require('./utils/package-manager');
```

---

## 🔍 Additional Enhancements

### **1. Add Testing**
```
tests/
├── unit/
│   ├── utils/
│   │   ├── package-manager.test.js
│   │   ├── prisma-parser.test.js
│   │   └── relation-validator.test.js
│   └── templates/
│       ├── auth/
│       └── crud/
└── integration/
    ├── generate.test.js
    └── generate-auth.test.js
```

### **2. Add TypeScript (Optional)**
Convert to TypeScript for better type safety:
```typescript
// src/types/index.ts
export interface UserModel {
  name: string;
  fields: Field[];
}

export interface GenerateOptions {
  output?: string;
  skipRelationValidation?: boolean;
}
```

### **3. Add Progress Indicators**
```javascript
const ora = require('ora');

const spinner = ora('Generating routes...').start();
// ... do work
spinner.succeed('Routes generated!');
```

### **4. Add Validation Schema**
```javascript
const Joi = require('joi');

const generateOptionsSchema = Joi.object({
  model: Joi.string().required(),
  output: Joi.string().default('app/api'),
  skipRelationValidation: Joi.boolean().default(false),
});
```

### **5. Add Plugin System**
Allow custom templates:
```javascript
// .prenji.config.js
module.exports = {
  templates: {
    auth: './custom-templates/auth',
  },
  plugins: [
    require('./plugins/custom-generator'),
  ],
};
```

---

## 📋 Checklist

### **Code Quality**
- [ ] Extract utils to separate files
- [ ] Extract templates to separate files
- [ ] Extract commands to separate files
- [ ] Add JSDoc comments
- [ ] Add error handling
- [ ] Add input validation

### **Testing**
- [ ] Add unit tests for utils
- [ ] Add integration tests for commands
- [ ] Add E2E tests
- [ ] Add test coverage reporting
- [ ] Add CI/CD pipeline

### **Documentation**
- [ ] Update README.md
- [ ] Add CONTRIBUTING.md
- [ ] Add API documentation
- [ ] Add architecture diagram
- [ ] Add migration guide

### **Developer Experience**
- [ ] Add prettier for code formatting
- [ ] Add eslint for linting
- [ ] Add husky for git hooks
- [ ] Add commitlint
- [ ] Add changelog generation

---

## 🎓 Learning Resources

- **Modular CLI Design:** https://github.com/oclif/oclif
- **Commander.js Best Practices:** https://github.com/tj/commander.js
- **Node.js Project Structure:** https://github.com/goldbergyoni/nodebestpractices
- **Testing CLI Apps:** https://github.com/avajs/ava

---

## 💡 Conclusion

**Current CLI is functional but monolithic (2020 lines in one file).**

**Recommended refactoring will:**
- ✅ Improve maintainability (22 small files vs 1 huge file)
- ✅ Enable testing (unit tests for each module)
- ✅ Allow scalability (add features without breaking existing code)
- ✅ Enhance collaboration (multiple devs can work simultaneously)
- ✅ Better performance (lazy loading, faster startup)

**Timeline:** 4 weeks for complete refactoring  
**Effort:** Medium (but high ROI)  
**Priority:** High (technical debt will grow with each new feature)

**Start with Quick Wins (logger, constants, package-manager utils) to see immediate benefits!**
