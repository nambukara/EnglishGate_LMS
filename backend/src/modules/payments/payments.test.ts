import { paymentService } from './payments.service';
import { CourseModel } from '../courses/courses.model';
import { StudentModel } from '../students/students.model';
import { UserModel } from '../users/users.model';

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
  });
});

