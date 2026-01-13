/**
 * Mailer helper template for lib/mailer.ts
 */

const mailerTemplate = `import nodemailer from 'nodemailer';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';

// Create reusable transporter
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: parseInt(process.env.MAIL_PORT || '587'),
  secure: false, // true for 465, false for other ports (587)
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASSWORD,
  },
});

// Verify transporter configuration
transporter.verify(function (error, success) {
  if (error) {
    console.error('❌ Mailer configuration error:', error);
  } else {
    console.log('✅ Mailer is ready to send emails');
  }
});

interface VerificationTokenPayload {
  userId: string;
  email: string;
  type: 'verification';
}

/**
 * Send verification email to user
 * @param email User email address
 * @param name User name
 * @param userId User ID
 */
export async function sendVerificationEmail(
  email: string,
  name: string,
  userId: string
): Promise<void> {
  try {
    // Generate verification token (valid for 24 hours)
    const token = jwt.sign(
      { userId, email, type: 'verification' } as VerificationTokenPayload,
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    const verificationUrl = \`\${APP_URL}/verify?token=\${token}\`;

    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: email,
      subject: 'Verify Your Email Address',
      html: \`
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
            .button { display: inline-block; padding: 12px 30px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; color: #6b7280; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to Our Platform!</h1>
            </div>
            <div class="content">
              <h2>Hi \${name},</h2>
              <p>Thank you for registering! Please verify your email address to complete your registration.</p>
              <p>Click the button below to verify your email:</p>
              <p style="text-align: center;">
                <a href="\${verificationUrl}" class="button">Verify Email</a>
              </p>
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #4F46E5;">\${verificationUrl}</p>
              <p><strong>This link will expire in 24 hours.</strong></p>
              <p>If you didn't create an account, you can safely ignore this email.</p>
            </div>
            <div class="footer">
              <p>© 2025 Your Company. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      \`,
      text: \`
        Hi \${name},

        Thank you for registering! Please verify your email address by clicking the link below:

        \${verificationUrl}

        This link will expire in 24 hours.

        If you didn't create an account, you can safely ignore this email.

        © 2025 Your Company. All rights reserved.
      \`,
    });

    console.log(\`✅ Verification email sent to \${email}\`);
  } catch (error) {
    console.error('❌ Error sending verification email:', error);
    throw new Error('Failed to send verification email');
  }
}

/**
 * Verify email verification token
 * @param token JWT token from email
 * @returns Decoded payload or null if invalid
 */
export function verifyEmailToken(token: string): VerificationTokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as VerificationTokenPayload;
    
    if (decoded.type !== 'verification') {
      return null;
    }
    
    return decoded;
  } catch (error) {
    console.error('❌ Invalid verification token:', error);
    return null;
  }
}

/**
 * Send password reset email (template for future use)
 */
export async function sendPasswordResetEmail(
  email: string,
  name: string,
  resetToken: string
): Promise<void> {
  const resetUrl = \`\${APP_URL}/reset-password?token=\${resetToken}\`;

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: 'Password Reset Request',
    html: \`
      <h1>Hi \${name},</h1>
      <p>You requested to reset your password.</p>
      <p><a href="\${resetUrl}">Click here to reset your password</a></p>
      <p>This link will expire in 1 hour.</p>
      <p>If you didn't request this, please ignore this email.</p>
    \`,
  });
}

export default transporter;
`;

module.exports = mailerTemplate;
