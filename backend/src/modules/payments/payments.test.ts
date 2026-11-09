import { paymentService } from './payments.service';

describe('Payments Module - Foundation Tests', () => {
  it('should have paymentService defined', () => {
    expect(paymentService).toBeDefined();
    expect(typeof paymentService.getAllPayments).toBe('function');
    expect(typeof paymentService.createPayment).toBe('function');
  });
});

