import { Request, Response, NextFunction } from 'express';
import { smsService } from '../../services/sms.service';
import { isValidSriLankanPhone } from '../../utils/phone';

export class SmsController {
  /**
   * GET /api/v1/sms/status
   * Returns current gateway configuration status (safe/masked)
   */
  public getStatus = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const status = smsService.getStatus();
      res.status(200).json({
        success: true,
        data: status,
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/v1/sms/send-test
   * Dispatches a test SMS to verify oZoneSender API credentials
   */
  public sendTestSms = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { recipientPhone, message } = req.body;

      if (!recipientPhone) {
        res.status(400).json({
          success: false,
          error: 'Recipient phone number is required (e.g. 0771234567 or +94771234567)',
        });
        return;
      }

      if (!isValidSriLankanPhone(recipientPhone)) {
        res.status(400).json({
          success: false,
          error: 'Please provide a valid Sri Lankan mobile phone number (e.g. 077 123 4567 or +94771234567)',
        });
        return;
      }

      const testMessage =
        message?.trim() ||
        'EnglishGate LMS - This is a test message from oZoneSender SMS integration. If you received this, your SMS gateway is operational!';

      const result = await smsService.sendSms({
        recipientPhone,
        message: testMessage,
      });

      res.status(result.success ? 200 : 400).json({
        success: result.success,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  };
}

export const smsController = new SmsController();

