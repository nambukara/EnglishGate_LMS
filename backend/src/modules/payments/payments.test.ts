import { paymentService } from './payments.service';
import { CourseModel } from '../courses/courses.model';
import { StudentModel } from '../students/students.model';
import { UserModel } from '../users/users.model';
import { PaymentModel } from './payments.model';

describe('Payments Module - Unit Tests', () => {
  it('should have paymentService defined with all methods', () => {
    expect(paymentService).toBeDefined();
    expect(typeof paymentService.getAllPayments).toBe('function');
    expect(typeof paymentService.getPaymentById).toBe('function');
    expect(typeof paymentService.recordTuitionPayment).toBe('function');
    expect(typeof paymentService.getPayments).toBe('function');
    expect(typeof paymentService.getPaymentStats).toBe('function');
    expect(typeof paymentService.verifyPayment).toBe('function');
    expect(typeof paymentService.refundPayment).toBe('function');
    expect(typeof paymentService.createPayment).toBe('function');
  });

  describe('recordTuitionPayment validations', () => {
    it('should throw notFound if course does not exist', async () => {
      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce(null as any);

      await expect(
        paymentService.recordTuitionPayment(
          {
            courseId: '507f1f77bcf86cd799439011',
            userId: '507f1f77bcf86cd799439012',
            amountLKR: 5000,
            paymentMethod: 'cash_at_center',
          },
          { id: 'cm1', role: 'CENTER_MANAGER', email: 'cm@gate.lk' } as any
        )
      ).rejects.toThrow('Course not found');
    });

    it('should throw notFound if student profile cannot be resolved', async () => {
      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce({ _id: 'course1' } as any);
      jest.spyOn(StudentModel, 'findById').mockResolvedValueOnce(null as any);
      jest.spyOn(StudentModel, 'findOne').mockResolvedValueOnce(null as any);
      jest.spyOn(UserModel, 'findById').mockResolvedValueOnce(null as any);

      await expect(
        paymentService.recordTuitionPayment(
          {
            courseId: '507f1f77bcf86cd799439011',
            userId: '507f1f77bcf86cd799439012',
            amountLKR: 5000,
            paymentMethod: 'cash_at_center',
          },
          { id: 'cm1', role: 'CENTER_MANAGER', email: 'cm@gate.lk' } as any
        )
      ).rejects.toThrow('Student profile not found');
    });

    it('should throw badRequest if student already has a verified payment for that course and month', async () => {
      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce({ _id: 'course1', title: 'English A1' } as any);
      jest.spyOn(StudentModel, 'findById').mockResolvedValueOnce({ _id: 'stu1', userId: 'user1' } as any);
      jest.spyOn(PaymentModel, 'findOne').mockResolvedValueOnce({
        _id: 'pay1',
        receiptNumber: 'RCP-2026-001',
        status: 'verified',
        billingMonth: 'March 2026',
      } as any);

      await expect(
        paymentService.recordTuitionPayment(
          {
            courseId: 'course1',
            userId: 'user1',
            amountLKR: 4500,
            billingMonth: 'March 2026',
            paymentMethod: 'cash_at_center',
          },
          { id: 'cm1', role: 'CENTER_MANAGER', email: 'cm@gate.lk' } as any
        )
      ).rejects.toThrow('Each course can only be paid once per month');
    });

    it('should throw badRequest if student already has a pending payment for that course and month', async () => {
      jest.spyOn(CourseModel, 'findById').mockResolvedValueOnce({ _id: 'course1', title: 'English A1', feeLKR: 4500 } as any);
      jest.spyOn(StudentModel, 'findById').mockResolvedValueOnce({ _id: 'stu1', userId: 'user1' } as any);
      jest.spyOn(PaymentModel, 'findOne').mockResolvedValueOnce({
        _id: 'pay2',
        receiptNumber: 'RCP-2026-002',
        status: 'pending',
        billingMonth: 'March 2026',
      } as any);

      await expect(
        paymentService.recordTuitionPayment(
          {
            courseId: 'course1',
            userId: 'user1',
            amountLKR: 4500,
            billingMonth: 'March 2026',
            paymentMethod: 'bank_transfer',
          },
          { id: 'user1', role: 'STUDENT', email: 'stu@gate.lk' } as any
        )
      ).rejects.toThrow('pending verification');
    });
  });

  describe('verifyPayment validations', () => {
    it('should throw badRequest if another payment for this month is already verified', async () => {
      jest.spyOn(PaymentModel, 'findById').mockResolvedValueOnce({
        _id: 'pay_pending',
        status: 'pending',
        studentId: 'stu1',
        userId: 'user1',
        courseId: 'course1',
        billingMonth: 'March 2026',
      } as any);

      jest.spyOn(PaymentModel, 'findOne').mockResolvedValueOnce({
        _id: 'pay_already_verified',
        receiptNumber: 'RCP-2026-999',
        status: 'verified',
      } as any);

      await expect(
        paymentService.verifyPayment(
          'pay_pending',
          { id: 'admin1', role: 'ADMIN', email: 'admin@gate.lk' } as any
        )
      ).rejects.toThrow('A verified payment for this course for March 2026 already exists');
    });
  });
});

