import { paymentRepository } from './payments.repository';
import { CreatePaymentDto } from './payments.types';
import { ApiError } from '../../utils/apiError';

export class PaymentService {
  private paymentRepo = paymentRepository;

  public async getAllPayments() {
    return this.paymentRepo.find();
  }

  public async getPaymentById(id: string) {
    const payment = await this.paymentRepo.findById(id);
    if (!payment) {
      throw ApiError.notFound('Payment record not found');
    }
    return payment;
  }

  public async createPayment(dto: CreatePaymentDto) {
    return this.paymentRepo.create(dto as unknown as Parameters<typeof this.paymentRepo.create>[0]);
  }
}

export const paymentService = new PaymentService();

