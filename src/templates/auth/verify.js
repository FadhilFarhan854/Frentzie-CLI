/**
 * Generate verify email route template
 */

function generateVerifyRoute() {
  return `import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyEmailToken } from '@/lib/mailer';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { token } = body;

        if (!token) {
            return NextResponse.json(
                { error: 'Verification token is required' },
                { status: 400 }
            );
        }

        // Verify token
        const payload = verifyEmailToken(token);

        if (!payload) {
            return NextResponse.json(
                { error: 'Invalid or expired verification token' },
                { status: 400 }
            );
        }

        // Check if user exists
        const user = await prisma.user.findUnique({
            where: { id: payload.userId },
        });

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            );
        }

        // Check if already verified
        if (user.verifiedAt) {
            return NextResponse.json(
                { message: 'Email already verified' },
                { status: 200 }
            );
        }

        // Update verifiedAt
        await prisma.user.update({
            where: { id: payload.userId },
            data: {
                verifiedAt: new Date(),
            },
        });

        return NextResponse.json(
            {
                message: 'Email verified successfully! You can now log in.',
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error verifying email:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}`;
}

module.exports = generateVerifyRoute;
