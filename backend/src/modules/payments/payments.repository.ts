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

  public async findAllWithPopulated(query: Record<string, any> = {}): Promise<IPaymentDocument[]> {
    return this.model
      .find(query)
      .populate({
        path: 'studentId',
        populate: {
          path: 'userId',
          select: 'firstName lastName email phoneNumber userCode profileImage status',
        },
      })
      .populate('userId', 'firstName lastName email phoneNumber userCode profileImage status')
      .populate('courseId', 'title code deliveryMode feeLKR status')
      .populate('recordedBy', 'firstName lastName userCode')
      .populate('verifiedBy', 'firstName lastName userCode')
      .populate('subscriptionId')
      .sort({ createdAt: -1 })
      .exec();
  }

  public async findByIdWithPopulated(id: string): Promise<IPaymentDocument | null> {
    return this.model
      .findById(id)
      .populate({
        path: 'studentId',
        populate: {
          path: 'userId',
          select: 'firstName lastName email phoneNumber userCode profileImage status',
        },
      })
      .populate('userId', 'firstName lastName email phoneNumber userCode profileImage status')
      .populate('courseId', 'title code deliveryMode feeLKR status')
      .populate('recordedBy', 'firstName lastName userCode')
      .populate('verifiedBy', 'firstName lastName userCode')
      .populate('subscriptionId')
      .exec();
  }
}

export const paymentRepository = new PaymentRepository();
