/**
 * Generate me route template
 */

function generateMeRoute(userModel) {
  const selectFields = userModel.fields
    .filter((f) => f.kind !== 'object' && f.name !== 'password')
    .map((f) => `                ${f.name}: true,`)
    .join('\n');

  return `import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';

interface JWTPayload {
    userId: string;
    email: string;
    role: string;
}

export async function GET(request: NextRequest) {
    try {
        // Ambil token dari cookie
        let token = request.cookies.get('auth-token')?.value;

        // Fallback ke Authorization header
        if (!token) {
            const authHeader = request.headers.get('authorization');
            if (authHeader && authHeader.startsWith('Bearer ')) {
                token = authHeader.substring(7);
            }
        }

        if (!token) {
            return NextResponse.json(
                { error: 'Authorization token is required' },
                { status: 401 }
            );
        }

        // Verify token
        let decoded: JWTPayload;
        try {
            decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
        } catch (error) {
            return NextResponse.json(
                { error: 'Invalid or expired token' },
                { status: 401 }
            );
        }

        // Ambil data user dari database
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
${selectFields}
            },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            user,
        });
    } catch (error) {
        console.error('Error fetching user data:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}`;
}

module.exports = generateMeRoute;
