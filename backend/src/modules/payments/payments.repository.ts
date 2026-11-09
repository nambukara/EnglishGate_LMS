import { BaseRepository } from '../common/base.repository';
import { IPaymentDocument, PaymentModel } from './payments.model';

export class PaymentRepository extends BaseRepository<IPaymentDocument> {
  constructor() {
    super(PaymentModel);
  }

  public async findByStudent(studentId: string): Promise<IPaymentDocument[]> {
    return this.find({ studentId });
  }

  public async findByStatus(status: string): Promise<IPaymentDocument[]> {
    return this.find({ status });
  }
}

export const paymentRepository = new PaymentRepository();

