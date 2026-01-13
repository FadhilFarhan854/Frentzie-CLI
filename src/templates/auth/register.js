/**
 * Generate register route template
 */

function generateRegisterRoute(userModel) {
  const requiredFields = ['name', 'email', 'password', 'role'];
  const optionalFields = userModel.fields
    .filter((f) => 
      f.kind !== 'object' && 
      !['id', 'createdAt', 'updatedAt', 'deletedAt', ...requiredFields].includes(f.name) &&
      !f.isRequired
    )
    .map((f) => f.name);

  const bodyFields = [...requiredFields, ...optionalFields].join(', ');
  
  // Generate data fields dengan urutan yang benar
  const dataFields = userModel.fields
    .filter((f) => 
      f.kind !== 'object' && 
      !['id', 'createdAt', 'updatedAt', 'deletedAt'].includes(f.name)
    )
    .map((f) => {
      if (f.name === 'password') {
        return `                password: hashedPassword,`;
      }
      if (f.name === 'role') {
        return `                role: role || 'MEMBER',`;
      }
      if (f.name === 'name') {
        return `                name,`;
      }
      if (f.name === 'email') {
        return `                email,`;
      }
      if (f.name === 'verifiedAt') {
        return `                verifiedAt: null, // Will be set after email verification`;
      }
      if (!f.isRequired) {
        return `                ${f.name}: ${f.name} || null,`;
      }
      return `                ${f.name},`;
    })
    .join('\n');

  return `import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { sendVerificationEmail } from '@/lib/mailer';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { ${bodyFields} } = body;

        // Validasi input
        if (!email || !password || !name) {
            return NextResponse.json(
                { error: 'Name, email, and password are required' },
                { status: 400 }
            );
        }

        // Validasi email format
        const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { error: 'Invalid email format' },
                { status: 400 }
            );
        }

        // Validasi password minimal 6 karakter
        if (password.length < 6) {
            return NextResponse.json(
                { error: 'Password must be at least 6 characters long' },
                { status: 400 }
            );
        }

        // Check apakah email sudah terdaftar
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return NextResponse.json(
                { error: 'Email already registered' },
                { status: 409 }
            );
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Buat user baru
        const user = await prisma.user.create({
            data: {
${dataFields}
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
            },
        });

        // Send verification email
        try {
            await sendVerificationEmail(user.email, user.name, user.id);
        } catch (emailError) {
            console.error('Failed to send verification email:', emailError);
            // Don't fail registration if email fails
        }

        return NextResponse.json(
            {
                message: 'Registration successful. Please check your email to verify your account.',
                user,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error('Error during registration:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}`;
}

module.exports = generateRegisterRoute;
