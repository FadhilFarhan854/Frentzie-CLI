/**
 * CRUD route templates generator
 */

const { pascalToCamel } = require('../../utils/helpers');
const { modelHasDeletedAt } = require('../../utils/prisma');

/**
 * Generate relation validation code
 * @param {object} model - Model object from DMMF
 * @param {object} dmmf - DMMF object
 * @param {string} operation - Operation type: 'create' or 'update'
 * @returns {string} Validation code
 */
function generateRelationValidation(model, dmmf, operation = 'create') {
  // Filter relation fields yang punya foreign key
  const relationFields = model.fields.filter(f => 
    f.kind === 'object' && 
    f.relationFromFields && 
    f.relationFromFields.length > 0
  );

  if (relationFields.length === 0) return '';

  const validations = relationFields.map(f => {
    const fkField = f.relationFromFields[0]; // e.g., 'forumCategoryId'
    const relatedModel = f.type; // e.g., 'ForumCategory'
    const relatedModelLower = pascalToCamel(relatedModel);
    const isRequired = f.isRequired;
    const relatedHasDeletedAt = modelHasDeletedAt(dmmf, relatedModel);

    // Build where clause
    const whereClause = relatedHasDeletedAt
      ? `{
                id: ${fkField},
                deletedAt: null,
            }`
      : `{ id: ${fkField} }`;

    // For update operation, check if field is being updated
    const checkCondition = operation === 'update' 
      ? `${fkField} !== undefined` 
      : isRequired ? `!${fkField}` : `${fkField}`;

    if (operation === 'create' && isRequired) {
      // Required field on create
      return `
        // Validasi ${fkField} (required)
        if (!${fkField}) {
            return NextResponse.json(
                { error: '${relatedModel} ID is required' },
                { status: 400 }
            );
        }
        
        const ${f.name}Exists = await prisma.${relatedModelLower}.findFirst({
            where: ${whereClause},
        });

        if (!${f.name}Exists) {
            return NextResponse.json(
                { error: '${relatedModel} not found' },
                { status: 404 }
            );
        }`;
    } else {
      // Optional field or update operation
      return `
        // Validasi ${fkField}${operation === 'update' ? ' (if updating)' : ' (optional)'}
        if (${checkCondition}) {
            const ${f.name}Exists = await prisma.${relatedModelLower}.findFirst({
                where: ${whereClause},
            });

            if (!${f.name}Exists) {
                return NextResponse.json(
                    { error: '${relatedModel} not found' },
                    { status: 404 }
                );
            }
        }`;
    }
  }).join('\n');

  return validations;
}

/**
 * Generate main route.ts for CRUD (GET all, POST)
 */
function generateMainRoute(model, modelName, dmmf, skipRelationValidation = false, roleAccess = 'ADMIN') {
  const lowerModelName = pascalToCamel(modelName); // ForumCategory → forumCategory
  const hasDeletedAt = model.fields.some((f) => f.name === 'deletedAt');
  
  // Determine auth check based on role
  let authCheck = '';
  let authImport = '';
  
  if (roleAccess === 'public') {
    authCheck = ''; // No auth check
    authImport = '';
  } else if (roleAccess === 'SUPERADMIN') {
    authCheck = `    const authResult = await checkRole(request, ['SUPERADMIN']);
    if (!authResult.authorized) {
        return unauthorizedResponse(authResult.error || 'SuperAdmin access required');
    }
    `;
    authImport = `import { checkRole, unauthorizedResponse } from '@/lib/role';`;
  } else if (roleAccess === 'ADMIN') {
    authCheck = `    const authResult = await checkRole(request, ['ADMIN', 'SUPERADMIN']);
    if (!authResult.authorized) {
        return unauthorizedResponse(authResult.error || 'Admin access required');
    }
    `;
    authImport = `import { checkRole, unauthorizedResponse } from '@/lib/role';`;
  } else if (roleAccess === 'MEMBER') {
    authCheck = `    const authResult = await checkRole(request, ['MEMBER', 'ADMIN', 'SUPERADMIN']);
    if (!authResult.authorized) {
        return unauthorizedResponse(authResult.error || 'Member access required');
    }
    `;
    authImport = `import { checkRole, unauthorizedResponse } from '@/lib/role';`;
  } else {
    // Custom role from enum
    authCheck = `    const authResult = await checkRole(request, ['${roleAccess}', 'ADMIN', 'SUPERADMIN']);
    if (!authResult.authorized) {
        return unauthorizedResponse(authResult.error || '${roleAccess} access required');
    }
    `;
    authImport = `import { checkRole, unauthorizedResponse } from '@/lib/role';`;
  }
  
  // Ambil field yang bukan relation dan bukan password
  const selectFields = model.fields
    .filter((f) => f.kind !== 'object' && f.name !== 'password')
    .map((f) => `                ${f.name}: true,`)
    .join('\n');

  // Deteksi enum fields
  const enumFields = model.fields
    .filter((f) => f.kind === 'enum')
    .map((f) => f.type);
  
  const uniqueEnums = [...new Set(enumFields)];
  const enumImports = uniqueEnums.length > 0 
    ? `import { ${uniqueEnums.join(', ')} } from '@/generated/prisma/enums';` 
    : '';

  // Ambil required fields (exclude id, createdAt, updatedAt, deletedAt, password, dan relation fields)
  const requiredFields = model.fields
    .filter((f) => 
      f.kind !== 'object' && // Exclude relation fields
      f.isRequired && 
      !f.hasDefaultValue && 
      !['id', 'createdAt', 'updatedAt', 'deletedAt'].includes(f.name)
    )
    .map((f) => f.name);

  const validationChecks = requiredFields.length > 0
    ? `
        // Validasi input
        if (!${requiredFields.join(' || !')}) {
            return NextResponse.json(
                { error: '${requiredFields.join(', ')} are required' },
                { status: 400 }
            );
        }`
    : '';

  // Generate destructuring untuk body
  const bodyFields = model.fields
    .filter((f) => 
      f.kind !== 'object' && 
      !['id', 'createdAt', 'updatedAt', 'deletedAt'].includes(f.name)
    )
    .map((f) => f.name)
    .join(', ');

  // Generate data object untuk create
  const createDataFields = model.fields
    .filter((f) => 
      f.kind !== 'object' && 
      !['id', 'createdAt', 'updatedAt', 'deletedAt'].includes(f.name)
    )
    .map((f) => {
      if (f.kind === 'enum') {
        return `                ${f.name}: (${f.name} as ${f.type}) || undefined,`;
      }
      if (!f.isRequired && f.name !== 'password') {
        return `                ${f.name}: ${f.name} || null,`;
      }
      if (f.name === 'password') {
        return `                password: hashedPassword,`;
      }
      return `                ${f.name},`;
    })
    .join('\n');

  const hasPassword = model.fields.some((f) => f.name === 'password');
  const bcryptImport = hasPassword ? `import bcrypt from 'bcryptjs';` : '';
  const passwordHash = hasPassword ? `
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
` : '';

  // Generate relation validation
  const relationValidation = skipRelationValidation ? '' : generateRelationValidation(model, dmmf, 'create');

  return `/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from '@/lib/prisma';
${authImport}
import { NextRequest, NextResponse } from 'next/server';
${bcryptImport}
${enumImports}

export async function GET(request: NextRequest) {
${authCheck}    
    const page = request.nextUrl.searchParams.get('page') || '1';
    const limit = request.nextUrl.searchParams.get('limit') || '10';
    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const offset = (pageNumber - 1) * limitNumber;

    try {
        const total${modelName}s = await prisma.${lowerModelName}.count({${hasDeletedAt ? `
            where: {
                deletedAt: null,
            }` : ''}
        });
        
        const ${lowerModelName}s = await prisma.${lowerModelName}.findMany({
            skip: offset,
            take: limitNumber,${hasDeletedAt ? `
            where: {
                deletedAt: null,
            },` : ''}
            select: {
${selectFields}
            },
            orderBy: {
                createdAt: 'desc',
            }
        });
        
        const totalPages = Math.ceil(total${modelName}s / limitNumber);
        
        return NextResponse.json({
            data: ${lowerModelName}s,
            pagination: {
                page: pageNumber,
                limit: limitNumber,
                total: total${modelName}s,
                totalPages: totalPages,
            }
        });
    } catch (error) {
        console.error('Error fetching ${lowerModelName}s:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
${authCheck}
    try {
        const body = await request.json();
        const { ${bodyFields} } = body;
${validationChecks}
${relationValidation}
${passwordHash}
        // Buat ${lowerModelName} baru
        const ${lowerModelName} = await prisma.${lowerModelName}.create({
            data: {
${createDataFields}
            },
            select: {
${selectFields}
            },
        });

        return NextResponse.json(
            {
                message: '${modelName} created successfully',
                data: ${lowerModelName},
            },
            { status: 201 }
        );
    } catch (error) {
        console.error('Error creating ${lowerModelName}:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}`;
}

/**
 * Generate [id]/route.ts for CRUD (GET by id, PUT, DELETE)
 */
function generateIdRoute(model, modelName, dmmf, skipRelationValidation = false, roleAccess = 'ADMIN') {
  const lowerModelName = pascalToCamel(modelName); // ForumCategory → forumCategory
  const hasDeletedAt = model.fields.some((f) => f.name === 'deletedAt');
  
  // Determine auth check based on role
  let authCheck = '';
  let authImport = '';
  
  if (roleAccess === 'public') {
    authCheck = ''; // No auth check
    authImport = '';
  } else if (roleAccess === 'SUPERADMIN') {
    authCheck = `    const authResult = await checkRole(request, ['SUPERADMIN']);
    if (!authResult.authorized) {
        return unauthorizedResponse(authResult.error || 'SuperAdmin access required');
    }
`;
    authImport = `import { checkRole, unauthorizedResponse } from '@/lib/role';`;
  } else if (roleAccess === 'ADMIN') {
    authCheck = `    const authResult = await checkRole(request, ['ADMIN', 'SUPERADMIN']);
    if (!authResult.authorized) {
        return unauthorizedResponse(authResult.error || 'Admin access required');
    }
`;
    authImport = `import { checkRole, unauthorizedResponse } from '@/lib/role';`;
  } else if (roleAccess === 'MEMBER') {
    authCheck = `    const authResult = await checkRole(request, ['MEMBER', 'ADMIN', 'SUPERADMIN']);
    if (!authResult.authorized) {
        return unauthorizedResponse(authResult.error || 'Member access required');
    }
`;
    authImport = `import { checkRole, unauthorizedResponse } from '@/lib/role';`;
  } else {
    // Custom role from enum
    authCheck = `    const authResult = await checkRole(request, ['${roleAccess}', 'ADMIN', 'SUPERADMIN']);
    if (!authResult.authorized) {
        return unauthorizedResponse(authResult.error || '${roleAccess} access required');
    }
`;
    authImport = `import { checkRole, unauthorizedResponse } from '@/lib/role';`;
  }
  
  const selectFields = model.fields
    .filter((f) => f.kind !== 'object' && f.name !== 'password')
    .map((f) => `                ${f.name}: true,`)
    .join('\n');

  const enumFields = model.fields
    .filter((f) => f.kind === 'enum')
    .map((f) => f.type);
  
  const uniqueEnums = [...new Set(enumFields)];
  const enumImports = uniqueEnums.length > 0 
    ? `import { ${uniqueEnums.join(', ')} } from '@/generated/prisma/enums';` 
    : '';

  const bodyFields = model.fields
    .filter((f) => 
      f.kind !== 'object' && 
      !['id', 'createdAt', 'updatedAt', 'deletedAt'].includes(f.name)
    )
    .map((f) => f.name)
    .join(', ');

  // Generate update data logic
  const updateDataFields = model.fields
    .filter((f) => 
      f.kind !== 'object' && 
      !['id', 'createdAt', 'updatedAt', 'deletedAt'].includes(f.name)
    )
    .map((f) => {
      if (f.kind === 'enum') {
        return `        if (${f.name}) updateData.${f.name} = ${f.name} as ${f.type};`;
      }
      if (!f.isRequired && f.name !== 'password') {
        return `        if (${f.name} !== undefined) updateData.${f.name} = ${f.name} || null;`;
      }
      if (f.name === 'password') {
        return ''; // Handle password separately
      }
      return `        if (${f.name}) updateData.${f.name} = ${f.name};`;
    })
    .filter(Boolean)
    .join('\n');

  const hasPassword = model.fields.some((f) => f.name === 'password');
  const bcryptImport = hasPassword ? `import bcrypt from 'bcryptjs';` : '';
  const passwordUpdate = hasPassword ? `
        // Hash password jika diupdate
        if (password) {
            if (password.length < 6) {
                return NextResponse.json(
                    { error: 'Password must be at least 6 characters long' },
                    { status: 400 }
                );
            }
            updateData.password = await bcrypt.hash(password, 10);
        }` : '';

  // Generate relation validation for update
  const relationValidation = skipRelationValidation ? '' : generateRelationValidation(model, dmmf, 'update');

  return `/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from '@/lib/prisma';
${authImport}
import { NextRequest, NextResponse } from 'next/server';
${bcryptImport}
${enumImports}

interface RouteContext {
    params: Promise<{
        id: string;
    }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
${authCheck}
    const { id } = await context.params;

    try {
        const ${lowerModelName} = await prisma.${lowerModelName}.findFirst({
            where: {
                id: id,${hasDeletedAt ? `
                deletedAt: null,` : ''}
            },
            select: {
${selectFields}
            },
        });

        if (!${lowerModelName}) {
            return NextResponse.json(
                { error: '${modelName} not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            data: ${lowerModelName},
        });
    } catch (error) {
        console.error('Error fetching ${lowerModelName}:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest, context: RouteContext) {
${authCheck}
    const { id } = await context.params;

    try {
        const body = await request.json();
        const { ${bodyFields} } = body;

        // Cek apakah ${lowerModelName} exists
        const existing${modelName} = await prisma.${lowerModelName}.findFirst({
            where: {
                id: id,${hasDeletedAt ? `
                deletedAt: null,` : ''}
            },
        });

        if (!existing${modelName}) {
            return NextResponse.json(
                { error: '${modelName} not found' },
                { status: 404 }
            );
        }
${relationValidation}

        // Prepare update data
        const updateData: any = {};
${updateDataFields}
${passwordUpdate}

        // Update ${lowerModelName}
        const ${lowerModelName} = await prisma.${lowerModelName}.update({
            where: { id: id },
            data: updateData,
            select: {
${selectFields}
            },
        });

        return NextResponse.json({
            message: '${modelName} updated successfully',
            data: ${lowerModelName},
        });
    } catch (error) {
        console.error('Error updating ${lowerModelName}:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
${authCheck}
    const { id } = await context.params;

    try {
        // Cek apakah ${lowerModelName} exists
        const existing${modelName} = await prisma.${lowerModelName}.findFirst({
            where: {
                id: id,${hasDeletedAt ? `
                deletedAt: null,` : ''}
            },
        });

        if (!existing${modelName}) {
            return NextResponse.json(
                { error: '${modelName} not found' },
                { status: 404 }
            );
        }

        ${hasDeletedAt ? `// Soft delete
        await prisma.${lowerModelName}.update({
            where: { id: id },
            data: {
                deletedAt: new Date(),
            },
        });` : `// Hard delete
        await prisma.${lowerModelName}.delete({
            where: { id: id },
        });`}

        return NextResponse.json({
            message: '${modelName} deleted successfully',
        });
    } catch (error) {
        console.error('Error deleting ${lowerModelName}:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}`;
}

module.exports = {
  generateMainRoute,
  generateIdRoute,
  generateRelationValidation,
};
