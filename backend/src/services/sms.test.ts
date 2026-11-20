import { formatPhoneForOzone, SmsService } from './sms.service';

describe('SmsService & oZoneSender Integration', () => {
  let smsService: SmsService;

  beforeEach(() => {
    smsService = new SmsService();
    jest.clearAllMocks();
  });

  describe('formatPhoneForOzone', () => {
    it('should format standard local mobile (0771234567) to international 94 format', () => {
      expect(formatPhoneForOzone('0771234567')).toBe('94771234567');
      expect(formatPhoneForOzone('0712345678')).toBe('94712345678');
      expect(formatPhoneForOzone('0765432109')).toBe('94765432109');
    });

    it('should strip leading plus (+) and keep 94', () => {
      expect(formatPhoneForOzone('+94771234567')).toBe('94771234567');
    });

    it('should strip double zeros (0094...)', () => {
      expect(formatPhoneForOzone('0094771234567')).toBe('94771234567');
    });

    it('should prepend 94 if 9 digits provided without leading 0', () => {
      expect(formatPhoneForOzone('771234567')).toBe('94771234567');
    });

    it('should clean hyphens, spaces, and brackets', () => {
      expect(formatPhoneForOzone('077-123 4567')).toBe('94771234567');
      expect(formatPhoneForOzone('(077) 123-4567')).toBe('94771234567');
    });

    it('should handle empty or null string gracefully', () => {
      expect(formatPhoneForOzone('')).toBe('');
      expect(formatPhoneForOzone(null as any)).toBe('');
    });
  });

  describe('Mock Mode in Test/Dev Environment', () => {
    it('should simulate successful dispatch when in test or unconfigured environment', async () => {
      jest.spyOn(smsService, 'isConfigured').mockReturnValueOnce(false);
      const result = await smsService.sendSms({
        recipientPhone: '0771234567',
        message: 'Test mock message',
      });

      expect(result.success).toBe(true);
      expect(result.mock).toBe(true);
      expect(result.recipient).toBe('94771234567');
      expect(result.messageId).toContain('mock_sms_');
    });

    it('should reject invalid recipient phone format', async () => {
      const result = await smsService.sendSms({
        recipientPhone: '123',
        message: 'Invalid phone',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid Sri Lankan phone number format');
    });

    it('should reject empty message content', async () => {
      const result = await smsService.sendSms({
        recipientPhone: '0771234567',
        message: '   ',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('SMS message content cannot be empty');
    });
  });

  describe('oZoneSender Gateway Live Dispatch (Mocked Fetch)', () => {
    const originalFetch = global.fetch;

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('should handle status_code 204 as successful dispatch', async () => {
      // Mock configured environment
      jest.spyOn(smsService, 'isConfigured').mockReturnValue(true);

      const mockResponse = {
        status_code: 204,
        msg_id: '14364',
      };

      global.fetch = jest.fn().mockResolvedValue({
        status: 200,
        text: jest.fn().mockResolvedValue(JSON.stringify(mockResponse)),
      } as any);

      const result = await smsService.sendSms({
        recipientPhone: '0771234567',
        message: 'Welcome to EnglishGate!',
      });

      expect(result.success).toBe(true);
      expect(result.messageId).toBe('14364');
      expect(result.statusCode).toBe(204);
      expect(result.recipient).toBe('94771234567');
    });

    it('should handle status_code 202 as invalid API key error', async () => {
      jest.spyOn(smsService, 'isConfigured').mockReturnValue(true);

      const mockResponse = {
        status_code: 202,
        message: 'Invalid API Key',
      };

      global.fetch = jest.fn().mockResolvedValue({
        status: 200,
        text: jest.fn().mockResolvedValue(JSON.stringify(mockResponse)),
      } as any);

      const result = await smsService.sendSms({
        recipientPhone: '0771234567',
        message: 'Testing invalid key',
      });

      expect(result.success).toBe(false);
      expect(result.statusCode).toBe(202);
      expect(result.error).toContain('Invalid oZoneSender API key');
    });

    it('should handle network failure gracefully without throwing', async () => {
      jest.spyOn(smsService, 'isConfigured').mockReturnValue(true);

      global.fetch = jest.fn().mockRejectedValue(new Error('DNS lookup timeout'));

      const result = await smsService.sendSms({
        recipientPhone: '0771234567',
        message: 'Testing network failure',
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('DNS lookup timeout');
    });
  });

  describe('Registration Message Templates', () => {
    it('should compose registration SMS for student with userCode', async () => {
      const sendSpy = jest.spyOn(smsService, 'sendSms');

      await smsService.sendRegistrationSuccessSms({
        recipientPhone: '0771234567',
        recipientName: 'Kasun',
        userCode: 'STU-260001',
        role: 'STUDENT',
      });

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          recipientPhone: '0771234567',
          message: expect.stringContaining('Welcome to EnglishGate Institute, Kasun!'),
        })
      );
      expect(sendSpy.mock.calls[0][0].message).toContain('STU-260001');
    });

    it('should compose parent registration SMS for minor student', async () => {
      const sendSpy = jest.spyOn(smsService, 'sendSms');

      await smsService.sendParentRegistrationSms({
        parentPhone: '0712345678',
        parentName: 'Sunil',
        studentName: 'Kasun Perera',
        studentCode: 'STU-260001',
      });

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          recipientPhone: '0712345678',
          message: expect.stringContaining('Dear Sunil, your child Kasun Perera is successfully registered'),
        })
      );
      expect(sendSpy.mock.calls[0][0].message).toContain('STU-260001');
    });
  });
});
