const { getDMMF } = require('@prisma/internals');
const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

/**
 * Get DMMF from Prisma schema with multiple fallback methods
 * @param {string} schemaPath - Path to schema.prisma file
 * @param {string} schemaContent - Content of schema.prisma
 * @param {boolean} verbose - Show detailed parsing attempts
 * @returns {Promise<object>} DMMF object
 */
async function getPrismaDMMF(schemaPath, schemaContent, verbose = false) {
  let dmmf = null;

  try {
    if (verbose) console.log(chalk.gray('Attempting: Direct schema content...'));
    dmmf = await getDMMF({
      datamodel: schemaContent,
    });
    if (verbose) console.log(chalk.green('✓ Success with datamodel parameter'));
    return dmmf;
  } catch (error1) {
    if (verbose) console.log(chalk.yellow('✗ Failed, trying prismaSchema...'));
    
    try {
      dmmf = await getDMMF({
        prismaSchema: schemaContent,
      });
      if (verbose) console.log(chalk.green('✓ Success with prismaSchema parameter'));
      return dmmf;
    } catch (error2) {
      if (verbose) console.log(chalk.yellow('✗ Failed, trying datamodelPath...'));
      
      try {
        dmmf = await getDMMF({
          datamodelPath: schemaPath,
        });
        if (verbose) console.log(chalk.green('✓ Success with datamodelPath parameter'));
        return dmmf;
      } catch (error3) {
        if (verbose) console.log(chalk.yellow('✗ Failed, trying direct object...'));
        
        try {
          dmmf = await getDMMF(schemaContent);
          if (verbose) console.log(chalk.green('✓ Success with direct schema'));
          return dmmf;
        } catch (error4) {
          console.error(chalk.red('❌ All parsing methods failed!'));
          if (verbose) {
            console.log(chalk.yellow('\n🔍 Debug information:'));
            console.log(chalk.gray('Error 1 (datamodel):', error1.message.substring(0, 100)));
            console.log(chalk.gray('Error 2 (prismaSchema):', error2.message.substring(0, 100)));
            console.log(chalk.gray('Error 3 (datamodelPath):', error3.message.substring(0, 100)));
            console.log(chalk.gray('Error 4 (direct):', error4.message.substring(0, 100)));
          }
          console.log(chalk.yellow('\n💡 Possible solutions:'));
          console.log(chalk.gray('1. Check @prisma/internals version: npm list @prisma/internals'));
          console.log(chalk.gray('2. Try reinstall: npm uninstall @prisma/internals && npm install @prisma/internals@latest'));
          console.log(chalk.gray('3. Verify schema: npx prisma validate'));
          console.log(chalk.gray('4. Check schema path:', schemaPath));
          throw new Error('Failed to parse Prisma schema');
        }
      }
    }
  }
}

/**
 * Find a model in DMMF by name (case-insensitive)
 * @param {object} dmmf - DMMF object
 * @param {string} modelName - Model name to find
 * @returns {object|null} Model object or null
 */
function findModel(dmmf, modelName) {
  return dmmf.datamodel.models.find(
    (m) => m.name.toLowerCase() === modelName.toLowerCase()
  );
}

/**
 * Get all model names from DMMF
 * @param {object} dmmf - DMMF object
 * @returns {string[]} Array of model names
 */
function getModelNames(dmmf) {
  return dmmf.datamodel.models.map((m) => m.name);
}

/**
 * Get all field names from a model
 * @param {object} model - Model object from DMMF
 * @returns {string[]} Array of field names
 */
function getModelFieldNames(model) {
  return model.fields.map((f) => f.name);
}

/**
 * Check if model has a specific field
 * @param {object} model - Model object from DMMF
 * @param {string} fieldName - Field name to check
 * @returns {boolean}
 */
function modelHasField(model, fieldName) {
  return model.fields.some((f) => f.name === fieldName);
}

/**
 * Check if model has deletedAt field (soft delete)
 * @param {object} dmmf - DMMF object
 * @param {string} modelName - Model name
 * @returns {boolean}
 */
function modelHasDeletedAt(dmmf, modelName) {
  const model = findModel(dmmf, modelName);
  if (!model) return false;
  return modelHasField(model, 'deletedAt');
}

/**
 * Get relation fields from a model
 * @param {object} model - Model object from DMMF
 * @returns {object[]} Array of relation fields
 */
function getRelationFields(model) {
  return model.fields.filter(f => 
    f.kind === 'object' && 
    f.relationFromFields && 
    f.relationFromFields.length > 0
  );
}

/**
 * Validate required fields exist in model
 * @param {object} model - Model object from DMMF
 * @param {string[]} requiredFields - Array of required field names
 * @returns {object} { valid: boolean, missingFields: string[] }
 */
function validateRequiredFields(model, requiredFields) {
  const modelFields = getModelFieldNames(model);
  const missingFields = requiredFields.filter((f) => !modelFields.includes(f));
  
  return {
    valid: missingFields.length === 0,
    missingFields,
  };
}

/**
 * Read schema.prisma file from standard locations
 * @param {string} customPath - Optional custom path to schema
 * @returns {Promise<object>} { schemaPath: string, schemaContent: string }
 */
async function readPrismaSchema(customPath = null) {
  const possiblePaths = customPath 
    ? [customPath]
    : [
        path.join(process.cwd(), 'prisma', 'schema.prisma'),
        path.join(process.cwd(), 'schema.prisma'),
      ];

  for (const schemaPath of possiblePaths) {
    if (await fs.pathExists(schemaPath)) {
      const schemaContent = await fs.readFile(schemaPath, 'utf-8');
      return { schemaPath, schemaContent };
    }
  }

  throw new Error('schema.prisma not found. Please run this command in a project with Prisma initialized.');
}

/**
 * Parse Prisma schema and get DMMF
 * @param {string} customPath - Optional custom path to schema
 * @param {boolean} verbose - Show detailed parsing attempts
 * @returns {Promise<object>} { dmmf: object, schemaPath: string, schemaContent: string }
 */
async function parsePrismaSchema(customPath = null, verbose = false) {
  const { schemaPath, schemaContent } = await readPrismaSchema(customPath);
  
  if (verbose) {
    console.log(chalk.gray('Parsing Prisma schema...'));
  }
  
  const dmmf = await getPrismaDMMF(schemaPath, schemaContent, verbose);
  
  if (verbose) {
    console.log(chalk.green('✓ Schema parsed successfully\n'));
  }
  
  return { dmmf, schemaPath, schemaContent };
}

module.exports = {
  getPrismaDMMF,
  parsePrismaSchema,
  readPrismaSchema,
  findModel,
  getModelNames,
  getModelFieldNames,
  modelHasField,
  modelHasDeletedAt,
  getRelationFields,
  validateRequiredFields,
};
