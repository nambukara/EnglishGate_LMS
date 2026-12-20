import { config } from '../config/env';

export interface SendSmsOptions {
  recipientPhone: string;
  message: string;
  senderId?: string;
}

export interface SmsSendResult {
  success: boolean;
  messageId?: string;
  statusCode?: number | string;
  error?: string;
  mock?: boolean;
  recipient?: string;
}

export interface RegistrationSmsOptions {
  recipientPhone: string;
  recipientName: string;
  userCode: string;
  role?: string;
  initialPassword?: string;
}

export interface RegistrationOtpSmsOptions {
  recipientPhone: string;
  recipientName: string;
  otp: string;
}

export interface PasswordResetOtpSmsOptions {
  recipientPhone: string;
  recipientName: string;
  otp: string;
}

export interface EnrollmentConfirmationSmsOptions {
  recipientPhone: string;
  studentName: string;
  courseName: string;
  deliveryMode?: string;
}

export interface PaymentConfirmationSmsOptions {
  recipientPhone: string;
  studentName: string;
  receiptNumber: string;
  amountLKR: number;
  courseName: string;
  billingMonth?: string;
}

export interface ParentRegistrationSmsOptions {
  parentPhone: string;
  parentName: string;
  studentName: string;
  studentCode: string;
}

export interface AttendanceNotificationSmsOptions {
  recipientPhone: string;
  parentName?: string;
  studentName: string;
  studentCode?: string;
  courseName: string;
  status: 'PRESENT' | 'ABSENT' | string;
  date: string;
}

/**
 * Format any Sri Lankan phone number into the format expected by oZoneSender Gateway:
 * e.g., '0771234567' -> '94771234567'
 *       '+94771234567' -> '94771234567'
 *       '94771234567' -> '94771234567'
 */
export function formatPhoneForOzone(rawPhone: string): string {
  if (!rawPhone) return '';

  let cleaned = rawPhone.trim().replace(/[\s\-()]/g, '');

  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }

  if (cleaned.startsWith('0094')) {
    cleaned = '94' + cleaned.substring(4);
  } else if (cleaned.startsWith('0')) {
    cleaned = '94' + cleaned.substring(1);
  } else if (!cleaned.startsWith('94')) {
    cleaned = '94' + cleaned;
  }

  return cleaned;
}

const OZONE_STATUS_MESSAGES: Record<number, string> = {
  200: 'SMS submitted successfully',
  204: 'SMS dispatched successfully',
  201: 'Client API status is inactive in oZoneSender portal',
  202: 'Invalid oZoneSender API key',
  203: 'Sender ID is invalid or not yet approved',
  205: 'Insufficient SMS balance / credits in oZoneSender portal',
  400: 'Missing required parameters for SMS dispatch',
};

export class SmsService {
  /**
   * Checks whether the oZoneSender API credentials are configured in the environment.
   */
  public isConfigured(): boolean {
    return Boolean(config.OZONESENDER_API_KEY && config.OZONESENDER_API_KEY.trim().length > 0);
  }

  /**
   * Retrieves current configuration status (sanitized for diagnostics).
   */
  public getStatus() {
    return {
      configured: this.isConfigured(),
      senderId: config.OZONESENDER_SENDER_ID || 'oZone Demo',
      apiUrl: config.OZONESENDER_API_URL || 'https://api.ozonesender.com/v1/send/',
      hasUserId: Boolean(config.OZONESENDER_USER_ID && config.OZONESENDER_USER_ID.trim().length > 0),
      apiKeyMasked: this.isConfigured()
        ? `${config.OZONESENDER_API_KEY.substring(0, 4)}••••${config.OZONESENDER_API_KEY.slice(-4)}`
        : null,
    };
  }

  /**
   * Core method to dispatch an SMS via oZoneSender API (https://portal.ozonesender.com).
   * Supports development mock mode when API key is not configured.
   */
  public async sendSms(options: SendSmsOptions): Promise<SmsSendResult> {
    const { recipientPhone, message, senderId } = options;
    const formattedPhone = formatPhoneForOzone(recipientPhone);

    if (!formattedPhone || formattedPhone.length < 11) {
      console.warn(`[SMS] Invalid recipient phone number provided: ${recipientPhone}`);
      return {
        success: false,
        error: `Invalid Sri Lankan phone number format: ${recipientPhone}`,
        recipient: formattedPhone,
      };
    }

    if (!message || message.trim().length === 0) {
      return {
        success: false,
        error: 'SMS message content cannot be empty',
        recipient: formattedPhone,
      };
    }

    const effectiveSenderId = senderId || config.OZONESENDER_SENDER_ID || 'oZone Demo';

    // 1. In development or test when API key is not configured, log mock SMS
    if (!this.isConfigured()) {
      if (config.NODE_ENV === 'production') {
        console.error('❌ [SMS ERROR] oZoneSender SMS gateway is not configured in production.');
        return {
          success: false,
          error: 'SMS gateway is not configured in production',
          recipient: formattedPhone,
        };
      }

      console.log('----------------------------------------------------');
      console.log('📱 [MOCK SMS DISPATCH - oZoneSender]');
      console.log(`To        : ${formattedPhone}`);
      console.log(`Sender ID : ${effectiveSenderId}`);
      console.log(`Length    : ${message.length} chars`);
      console.log(`Message   :\n${message}`);
      console.log('----------------------------------------------------');

      return {
        success: true,
        mock: true,
        messageId: `mock_sms_${Date.now()}`,
        statusCode: 204,
        recipient: formattedPhone,
      };
    }

    // 2. Production dispatch to oZoneSender API
    try {
      const baseUrl = config.OZONESENDER_API_URL || 'https://api.ozonesender.com/v1/send/';

      const params = new URLSearchParams({
        user_id: config.OZONESENDER_USER_ID || '',
        api_key: config.OZONESENDER_API_KEY,
        sender_id: effectiveSenderId,
        message: message.trim(),
        recipient_contact_no: formattedPhone,
      });

      const endpointUrl = `${baseUrl.replace(/\/+$/, '')}/?${params.toString()}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      try {
        const response = await fetch(endpointUrl, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
          },
          signal: controller.signal,
        });

        const responseText = await response.text();
        let data: any = {};
        try {
          data = JSON.parse(responseText);
        } catch {
          data = { raw: responseText };
        }

        let statusCode = response.status;
        if (data.status_code !== undefined && data.status_code !== null) {
          statusCode = Number(data.status_code);
        }

        // oZoneSender returns status_code 204 (or 200) for successful dispatch
        const isSuccess = statusCode === 204 || statusCode === 200;

        if (isSuccess) {
          console.log(`✅ [SMS SUCCESS] Dispatched to ${formattedPhone} (MsgID: ${data.msg_id || 'N/A'})`);
          return {
            success: true,
            messageId: data.msg_id ? String(data.msg_id) : undefined,
            statusCode,
            recipient: formattedPhone,
          };
        }

        const descriptiveError =
          OZONE_STATUS_MESSAGES[statusCode] || data.message || `oZoneSender rejected with status ${statusCode}`;

        console.error(`❌ [SMS GATEWAY ERROR] To ${formattedPhone}: ${descriptiveError} (Status: ${statusCode})`);

        return {
          success: false,
          statusCode,
          error: descriptiveError,
          recipient: formattedPhone,
        };
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Network error communicating with oZoneSender API';
      console.error(`❌ [SMS NETWORK ERROR] Failed to dispatch SMS to ${formattedPhone}:`, errorMsg);

      return {
        success: false,
        error: errorMsg,
        recipient: formattedPhone,
      };
    }
  }

  /**
   * Dispatches a welcome and registration confirmation SMS to a newly registered user/student.
   */
  public async sendRegistrationSuccessSms(options: RegistrationSmsOptions): Promise<SmsSendResult> {
    const { recipientPhone, recipientName, userCode, role = 'STUDENT', initialPassword } = options;
    const loginUrl = `${config.CLIENT_URL}/login`;

    const roleName = role === 'STUDENT' ? 'Student' : role === 'TEACHER' ? 'Teacher' : 'Staff';

    // Crafted to include user ID and password as requested
    const pwdSnippet = initialPassword ? ` Password: ${initialPassword}.` : '';
    const message = `Welcome to EnglishGate, ${recipientName}! Your ${roleName} ID: ${userCode}.${pwdSnippet} Sign in: ${loginUrl}`;

    return this.sendSms({
      recipientPhone,
      message,
    });
  }

  /**
   * Dispatches an enrollment confirmation SMS to parent/guardian of a minor student.
   */
  public async sendParentRegistrationSms(options: ParentRegistrationSmsOptions): Promise<SmsSendResult> {
    const { parentPhone, parentName, studentName, studentCode } = options;
    const hotline = config.INSTITUTE_CONTACT_PHONE;

    const message = `Dear ${parentName}, your child ${studentName} is successfully registered at EnglishGate Institute. Student ID: ${studentCode}. Inquiries: ${hotline}`;

    return this.sendSms({
      recipientPhone: parentPhone,
      message,
    });
  }

  /**
   * Dispatches a 6-digit OTP verification SMS for public registration.
   */
  public async sendRegistrationOtpSms(options: RegistrationOtpSmsOptions): Promise<SmsSendResult> {
    const { recipientPhone, recipientName, otp } = options;

    const message = `EnglishGate: Hello ${recipientName}, your verification OTP is ${otp}. Valid for 10 mins. Do not share this code.`;

    return this.sendSms({
      recipientPhone,
      message,
    });
  }

  /**
   * Dispatches a 6-digit OTP verification SMS for password recovery.
   */
  public async sendPasswordResetOtpSms(options: PasswordResetOtpSmsOptions): Promise<SmsSendResult> {
    const { recipientPhone, recipientName, otp } = options;

    const message = `EnglishGate: Hello ${recipientName}, your password reset OTP is ${otp}. Valid for 10 mins. Do not share this code.`;

    return this.sendSms({
      recipientPhone,
      message,
    });
  }

  /**
   * Dispatches a 6-digit OTP verification SMS for Administrator two-factor authentication.
   */
  public async sendAdminMfaOtpSms(options: PasswordResetOtpSmsOptions): Promise<SmsSendResult> {
    const { recipientPhone, recipientName, otp } = options;

    const message = `EnglishGate Security: Hello ${recipientName}, your Admin sign-in 2FA code is ${otp}. Valid for 5 mins. Never share this code.`;

    return this.sendSms({
      recipientPhone,
      message,
    });
  }

  /**
   * Dispatches an enrollment confirmation SMS to student/parent.
   */
  public async sendEnrollmentConfirmationSms(options: EnrollmentConfirmationSmsOptions): Promise<SmsSendResult> {
    const { recipientPhone, studentName, courseName, deliveryMode = 'Course' } = options;
    const hotline = config.INSTITUTE_CONTACT_PHONE;
    const message = `EnglishGate: Hello ${studentName}, you are successfully enrolled in ${courseName} (${deliveryMode}). Access your classes on your portal. Inquiries: ${hotline}`;
    return this.sendSms({
      recipientPhone,
      message,
    });
  }

  /**
   * Dispatches a payment confirmation SMS with receipt number to student/parent.
   */
  public async sendPaymentConfirmationSms(options: PaymentConfirmationSmsOptions): Promise<SmsSendResult> {
    const { recipientPhone, studentName, receiptNumber, amountLKR, courseName, billingMonth } = options;
    const monthText = billingMonth ? ` for ${billingMonth}` : '';
    const message = `EnglishGate: Payment received. LKR ${amountLKR.toLocaleString()}${monthText} for ${courseName}. Receipt #${receiptNumber}. Student: ${studentName}. Thank you!`;
    return this.sendSms({
      recipientPhone,
      message,
    });
  }

  /**
   * Dispatches an attendance notification SMS to parent/guardian of a minor student (<18).
   */
  public async sendParentAttendanceSms(options: AttendanceNotificationSmsOptions): Promise<SmsSendResult> {
    const { recipientPhone, parentName, studentName, studentCode, courseName, status, date } = options;
    const parentGreeting = parentName && parentName.trim().length > 0 ? `Dear ${parentName.trim()}, ` : '';
    const statusText = status === 'PRESENT' ? 'PRESENT' : 'ABSENT';
    const codeSnippet = studentCode ? ` (${studentCode})` : '';

    const hotline = config.INSTITUTE_CONTACT_PHONE;
    const message = `${parentGreeting}Attendance Alert: Your child ${studentName}${codeSnippet} was marked ${statusText} for ${courseName} on ${date}. EnglishGate Institute. Inquiries: ${hotline}`;

    return this.sendSms({
      recipientPhone,
      message,
    });
  }
}

export const smsService = new SmsService();
