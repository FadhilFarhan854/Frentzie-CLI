/**
 * Role helper template for lib/role.ts
 */

const roleTemplate = `import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';

interface JWTPayload {
  userId: string;
  email: string;
  role: string;
}

interface AuthResult {
  authorized: boolean;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  error?: string;
}

export async function verifyToken(request: NextRequest): Promise<{ valid: boolean; payload?: JWTPayload; error?: string }> {
  try {
    let token = request.cookies.get('auth-token')?.value;

    if (!token) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }

    if (!token) {
      return { valid: false, error: 'Authorization token is required' };
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
      return { valid: true, payload: decoded };
    } catch {
      return { valid: false, error: 'Invalid or expired token' };
    }
  } catch {
    return { valid: false, error: 'Authentication failed' };
  }
}

export async function checkRole(request: NextRequest, allowedRoles: string[]): Promise<AuthResult> {
  const tokenResult = await verifyToken(request);
  
  if (!tokenResult.valid || !tokenResult.payload) {
    return {
      authorized: false,
      error: tokenResult.error || 'Unauthorized'
    };
  }
  
  try {
    const user = await prisma.user.findUnique({
      where: { id: tokenResult.payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      return {
        authorized: false,
        error: 'User not found'
      };
    }

    if (!allowedRoles.includes(user.role)) {
      return {
        authorized: false,
        error: 'Insufficient permissions'
      };
    }

    return {
      authorized: true,
      user
    };
  } catch {
    return {
      authorized: false,
      error: 'Database error'
    };
  }
}

export async function isAdmin(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['ADMIN', 'SUPERADMIN']);
}

export async function isSuperAdmin(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['SUPERADMIN']);
}

export async function isMember(request: NextRequest): Promise<AuthResult> {
  return checkRole(request, ['MEMBER', 'ADMIN', 'SUPERADMIN']);
}

export function unauthorizedResponse(message: string = 'Unauthorized access') {
  return NextResponse.json(
    { error: message },
    { status: 403 }
  );
}
`;

module.exports = roleTemplate;
