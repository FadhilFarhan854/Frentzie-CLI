/**
 * Generate resend verification email route template
 */

function generateResendVerificationRoute() {
  return `import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendVerificationEmail } from '@/lib/mailer';

// Rate limiting: Store last send time per email (in production, use Redis)
const rateLimitMap = new Map<string, number>();
const RATE_LIMIT_MINUTES = 5; // Can only resend every 5 minutes

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { email } = body;

        if (!email) {
            return NextResponse.json(
                { error: 'Email is required' },
                { status: 400 }
            );
        }

        // Rate limiting check
        const now = Date.now();
        const lastSent = rateLimitMap.get(email);
        
        if (lastSent && now - lastSent < RATE_LIMIT_MINUTES * 60 * 1000) {
            const remainingMinutes = Math.ceil((RATE_LIMIT_MINUTES * 60 * 1000 - (now - lastSent)) / 60000);
            return NextResponse.json(
                { error: \`Please wait \${remainingMinutes} minute(s) before requesting another verification email\` },
                { status: 429 }
            );
        }

        // Find user
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            // Don't reveal if email exists (prevent enumeration)
            return NextResponse.json(
                { message: 'If an account with that email exists, a verification email has been sent.' },
                { status: 200 }
            );
        }

        // Check if already verified
        if (user.verifiedAt) {
            return NextResponse.json(
                { error: 'Email is already verified' },
                { status: 400 }
            );
        }

        // Send verification email
        try {
            await sendVerificationEmail(user.email, user.name, user.id);
            rateLimitMap.set(email, now);

            return NextResponse.json(
                { message: 'Verification email sent successfully. Please check your inbox.' },
                { status: 200 }
            );
        } catch (emailError) {
            console.error('Failed to send verification email:', emailError);
            return NextResponse.json(
                { error: 'Failed to send verification email. Please try again later.' },
                { status: 500 }
            );
        }
    } catch (error) {
        console.error('Error resending verification:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}`;
}

module.exports = generateResendVerificationRoute;
