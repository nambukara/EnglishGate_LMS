import nodemailer, { Transporter } from 'nodemailer';
import { config } from '../config/env';

export interface SendPasswordResetOptions {
  toEmail: string;
  recipientName: string;
  resetToken: string;
}

export class EmailService {
  private transporter: Transporter | null = null;

  constructor() {
    if (config.EMAIL_HOST && config.EMAIL_USER && config.EMAIL_PASS) {
      this.transporter = nodemailer.createTransport({
        host: config.EMAIL_HOST,
        port: config.EMAIL_PORT || 587,
        secure: config.EMAIL_PORT === 465,
        auth: {
          user: config.EMAIL_USER,
          pass: config.EMAIL_PASS,
        },
      });
    }
  }

  public async sendPasswordResetEmail({
    toEmail,
    recipientName,
    resetToken,
  }: SendPasswordResetOptions): Promise<void> {
    const resetUrl = `${config.CLIENT_URL}/reset-password?token=${resetToken}`;

    const subject = 'Password Reset Request - EnglishGate LMS';
    const textContent = `Hello ${recipientName},\n\nYou requested a password reset for your EnglishGate LMS account. Please use the following link to reset your password within 1 hour:\n\n${resetUrl}\n\nIf you did not request this, please ignore this email.\n\nEnglishGate Institute`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #1e3a8a;">EnglishGate LMS</h2>
        <p>Hello <strong>${recipientName}</strong>,</p>
        <p>We received a request to reset your password for your EnglishGate LMS account.</p>
        <div style="margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #1e3a8a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset My Password</a>
        </div>
        <p style="font-size: 13px; color: #64748b;">Or copy and paste this link into your browser:<br/><a href="${resetUrl}">${resetUrl}</a></p>
        <p style="font-size: 12px; color: #94a3b8; margin-top: 30px;">This link will expire in 60 minutes. If you did not request this, your account remains secure and no action is required.</p>
      </div>
    `;

    if (this.transporter && config.NODE_ENV === 'production') {
      try {
        await this.transporter.sendMail({
          from: config.EMAIL_FROM,
          to: toEmail,
          subject,
          text: textContent,
          html: htmlContent,
        });
      } catch (err) {
        console.error('❌ Failed to dispatch password reset email via SMTP:', err);
      }
    } else {
      // In development or test, log to console for debugging
      console.log('----------------------------------------------------');
      console.log(`📧 [MOCK EMAIL] Password Reset Sent To: ${toEmail}`);
      console.log(`🔗 Reset Link: ${resetUrl}`);
      console.log(`🔑 Plain Reset Token: ${resetToken}`);
      console.log('----------------------------------------------------');
    }
  }
}

export const emailService = new EmailService();
