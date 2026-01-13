/**
 * Generate logout route template
 */

function generateLogoutRoute() {
  return `import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        // Buat response
        const response = NextResponse.json(
            { message: 'Logout successful' },
            { status: 200 }
        );

        // Hapus auth cookie
        response.cookies.set('auth-token', '', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 0, // Expire immediately
            path: '/',
        });

        return response;
    } catch (error) {
        console.error('Error during logout:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}`;
}

module.exports = generateLogoutRoute;
