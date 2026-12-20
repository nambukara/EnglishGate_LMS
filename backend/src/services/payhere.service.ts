import crypto from 'crypto';

export interface PayHereNotificationPayload {
  merchant_id: string;
  order_id: string;
  payment_id: string;
  captured_amount?: string;
  payhere_amount: string;
  payhere_currency: string;
  status_code: string;
  md5sig: string;
  custom_1?: string; // Student ID
  custom_2?: string; // Course ID
  method?: string;
  status_message?: string;
}

export class PayHereService {
  /**
   * Generates MD5 hash for client-side checkout initiation.
   * Format: strtoupper(md5(merchant_id + order_id + number_format(amount, 2, '.', '') + currency + strtoupper(md5(merchant_secret))))
   */
  public generatePaymentHash(
    merchantId: string,
    orderId: string,
    amount: number,
    currency: string,
    merchantSecret: string
  ): string {
    if (!merchantId || !orderId || !currency || !merchantSecret || !Number.isFinite(Number(amount)) || Number(amount) < 0) {
      throw new Error('Invalid parameters for PayHere payment hash generation');
    }
    const formattedAmount = Number(amount).toFixed(2);
    const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();
    const sourceString = `${merchantId}${orderId}${formattedAmount}${currency}${hashedSecret}`;
    return crypto.createHash('md5').update(sourceString).digest('hex').toUpperCase();
  }

  /**
   * Validates PayHere Server-to-Server IPN callback signature.
   * Format: strtoupper(md5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + strtoupper(md5(merchant_secret))))
   */
  public verifyNotificationHash(
    payload: PayHereNotificationPayload,
    merchantSecret: string,
    expectedMerchantId?: string
  ): boolean {
    if (
      !payload ||
      typeof payload.md5sig !== 'string' ||
      !payload.md5sig ||
      !merchantSecret ||
      typeof payload.merchant_id !== 'string' ||
      typeof payload.order_id !== 'string' ||
      typeof payload.payhere_amount !== 'string' ||
      typeof payload.payhere_currency !== 'string' ||
      typeof payload.status_code !== 'string'
    ) {
      return false;
    }

    if (expectedMerchantId && payload.merchant_id !== expectedMerchantId) {
      return false;
    }

    const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();
    const sourceString = `${payload.merchant_id}${payload.order_id}${payload.payhere_amount}${payload.payhere_currency}${payload.status_code}${hashedSecret}`;
    const calculatedHash = crypto.createHash('md5').update(sourceString).digest('hex').toUpperCase();

    // Constant-time comparison to prevent timing attacks
    const normalizedSig = payload.md5sig.toUpperCase();
    return (
      calculatedHash.length === normalizedSig.length &&
      crypto.timingSafeEqual(
        Buffer.from(calculatedHash, 'utf-8'),
        Buffer.from(normalizedSig, 'utf-8')
      )
    );
  }
}

export const payhereService = new PayHereService();
