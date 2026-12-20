import nodemailer, { Transporter } from 'nodemailer';
import { config } from '../config/env';

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface SendPasswordResetOptions {
  toEmail: string;
  recipientName: string;
  resetToken: string;
}

export interface SendRegistrationOtpOptions {
  toEmail: string;
  recipientName: string;
  otp: string;
}

export class EmailService {
  private transporter: Transporter | null = null;

  constructor() {
    if (config.EMAIL_HOST && config.EMAIL_USER && config.EMAIL_PASS) {
      this.transporter = nodemailer.createTransport({
        host: config.EMAIL_HOST,
        port: config.EMAIL_PORT || 587,
        secure: config.EMAIL_PORT === 465,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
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
    const safeName = escapeHtml(recipientName);
    const resetUrl = `${config.CLIENT_URL}/reset-password?token=${encodeURIComponent(resetToken)}`;
    const safeUrl = escapeHtml(resetUrl);

    const subject = 'Password Reset Request - EnglishGate LMS';
    const textContent = `Hello ${recipientName},\n\nYou requested a password reset for your EnglishGate LMS account. Please use the following link to reset your password within 1 hour:\n\n${resetUrl}\n\nIf you did not request this, please ignore this email.\n\nEnglishGate Institute`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #1e3a8a;">EnglishGate LMS</h2>
        <p>Hello <strong>${safeName}</strong>,</p>
        <p>We received a request to reset your password for your EnglishGate LMS account.</p>
        <div style="margin: 30px 0;">
          <a href="${safeUrl}" style="background-color: #1e3a8a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset My Password</a>
        </div>
        <p style="font-size: 13px; color: #64748b;">Or copy and paste this link into your browser:<br/><a href="${safeUrl}">${safeUrl}</a></p>
        <p style="font-size: 12px; color: #94a3b8; margin-top: 30px;">This link will expire in 60 minutes. If you did not request this, your account remains secure and no action is required.</p>
      </div>
    `;

    await this.dispatchEmail(toEmail, subject, textContent, htmlContent, 'Password Reset');
  }

  public async sendRegistrationOtpEmail({
    toEmail,
    recipientName,
    otp,
  }: SendRegistrationOtpOptions): Promise<void> {
    const safeName = escapeHtml(recipientName);
    const safeOtp = escapeHtml(otp);
    const subject = `${otp} is your EnglishGate verification code`;
    const textContent = `Hello ${recipientName},\n\nYour EnglishGate registration verification code is: ${otp}\n\nThis OTP is valid for 10 minutes. Please enter it to verify your account.\n\nDo not share this code with anyone.\n\nEnglishGate Institute`;
    const htmlContent = `
      <div style="font-family: 'Poppins', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h2 style="color: #0c2340; margin: 0; font-size: 22px; font-weight: 800;">EnglishGate Institute</h2>
          <p style="color: #64748b; font-size: 13px; margin-top: 4px;">Student Account Verification</p>
        </div>
        <p style="color: #334155; font-size: 15px;">Hello <strong>${safeName}</strong>,</p>
        <p style="color: #475569; font-size: 14px; line-height: 1.6;">Thank you for registering at EnglishGate Institute. To complete your student registration, please enter the following 6-digit verification code:</p>
        <div style="margin: 28px 0; text-align: center;">
          <div style="display: inline-block; background-color: #f1f5f9; border: 2px dashed #0c2340; border-radius: 12px; padding: 16px 36px;">
            <span style="font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #0c2340;">${safeOtp}</span>
          </div>
          <p style="font-size: 12px; color: #64748b; margin-top: 10px;">Valid for <strong>10 minutes</strong>. Single-use only.</p>
        </div>
        <div style="border-top: 1px solid #f1f5f9; padding-top: 18px; margin-top: 24px;">
          <p style="font-size: 12px; color: #94a3b8; margin: 0;">If you did not initiate this registration request, please disregard this email.</p>
        </div>
      </div>
    `;

    await this.dispatchEmail(toEmail, subject, textContent, htmlContent, 'Registration OTP');
  }

  public async sendAdminMfaOtpEmail({
    toEmail,
    recipientName,
    otp,
  }: SendRegistrationOtpOptions): Promise<void> {
    const safeName = escapeHtml(recipientName);
    const safeOtp = escapeHtml(otp);
    const subject = `${otp} is your EnglishGate Admin Sign-In Code`;
    const textContent = `Hello ${recipientName},\n\nYour EnglishGate Administrator two-factor authentication (2FA) code is: ${otp}\n\nThis code is valid for 5 minutes. Do not share this code with anyone.\n\nEnglishGate Institute Security`;
    const htmlContent = `
      <div style="font-family: 'Poppins', Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h2 style="color: #0c2340; margin: 0; font-size: 22px; font-weight: 800;">EnglishGate Security</h2>
          <p style="color: #64748b; font-size: 13px; margin-top: 4px;">Administrator Two-Factor Authentication</p>
        </div>
        <p style="color: #334155; font-size: 15px;">Hello <strong>${safeName}</strong>,</p>
        <p style="color: #475569; font-size: 14px; line-height: 1.6;">Enter the 6-digit security code below to complete your Administrator sign-in:</p>
        <div style="margin: 28px 0; text-align: center;">
          <div style="display: inline-block; background-color: #f1f5f9; border: 2px dashed #0c2340; border-radius: 12px; padding: 16px 36px;">
            <span style="font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #0c2340;">${safeOtp}</span>
          </div>
          <p style="font-size: 12px; color: #64748b; margin-top: 10px;">Valid for <strong>5 minutes</strong>. Single-use only.</p>
        </div>
        <div style="border-top: 1px solid #f1f5f9; padding-top: 18px; margin-top: 24px;">
          <p style="font-size: 12px; color: #94a3b8; margin: 0;">If you did not attempt to sign in, change your administrator password immediately.</p>
        </div>
      </div>
    `;

    await this.dispatchEmail(toEmail, subject, textContent, htmlContent, 'Admin MFA OTP');
  }

  private async dispatchEmail(
    toEmail: string,
    subject: string,
    text: string,
    html: string,
    label: string
  ): Promise<void> {
    if (this.transporter && config.NODE_ENV !== 'test') {
      try {
        await this.transporter.sendMail({
          from: config.EMAIL_FROM,
          to: toEmail,
          subject,
          text,
          html,
        });
      } catch (err) {
        console.error(`❌ Failed to dispatch ${label} email via SMTP:`, err);
        if (config.NODE_ENV === 'production') {
          throw err;
        }
      }
    } else if (config.NODE_ENV === 'production') {
      console.error(`❌ SMTP transporter is not configured in production; ${label} email was not sent.`);
    } else if (config.NODE_ENV === 'development') {
      console.log(`📧 [DEV EMAIL - ${label}] To: ${toEmail} | Subject: ${subject}`);
    }
  }
}

export const emailService = new EmailService();
