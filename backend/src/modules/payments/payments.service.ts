import { paymentRepository } from './payments.repository';
import { CreatePaymentDto, PaymentStatsResponse } from './payments.types';
import { PaymentModel } from './payments.model';
import { CourseModel } from '../courses/courses.model';
import { StudentModel } from '../students/students.model';
import { UserModel } from '../users/users.model';
import { SubscriptionModel } from '../subscriptions/subscriptions.model';
import { EnrollmentModel } from '../enrollments/enrollments.model';
import { auditLogService } from '../audit-logs/audit-logs.service';
import { smsService } from '../../services/sms.service';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';

export class PaymentService {
  private paymentRepo = paymentRepository;

  public async getAllPayments() {
    return this.paymentRepo.find();
  }

  public async getPaymentById(id: string, actorUser?: AuthenticatedUser) {
    const payment = await this.paymentRepo.findByIdWithPopulated(id);
    if (!payment) {
      throw ApiError.notFound('Payment record not found');
    }

    if (actorUser && actorUser.role === 'STUDENT') {
      const pUserId =
        (payment.userId as any)?._id?.toString() ||
        (payment.userId as any)?.toString() ||
        String(payment.userId || '');
      const sUserId =
        (payment.studentId as any)?.userId?._id?.toString() ||
        (payment.studentId as any)?.userId?.toString() ||
        '';

      if (pUserId !== actorUser.id && sUserId !== actorUser.id) {
        throw ApiError.forbidden('You do not have permission to view this payment record');
      }
    }

    return payment;
  }

  /**
   * Center Manager & Admin: Record monthly tuition fee payment & activate subscription
   * Students: Submit tuition bank transfer payment slip for pending verification
   */
  public async recordTuitionPayment(dto: CreatePaymentDto, actorUser: AuthenticatedUser) {
    // 1. Verify Course exists
    const course = await CourseModel.findById(dto.courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    // 2. Resolve Student
    let targetId = dto.studentId || dto.userId;
    if (actorUser.role === 'STUDENT') {
      targetId = actorUser.id;
    }
    if (!targetId) {
      throw ApiError.badRequest('Either studentId or userId must be specified');
    }

    let studentDoc = await StudentModel.findById(targetId);
    if (!studentDoc) {
      studentDoc = await StudentModel.findOne({ userId: targetId });
    }

    if (!studentDoc) {
      const user = await UserModel.findById(targetId);
      if (user && user.role === 'STUDENT') {
        studentDoc = await StudentModel.create({
          userId: user._id,
          studentIdNumber: user.userCode || `STU-${Date.now()}`,
          learningMode: 'hybrid',
        });
      }
    }

    if (!studentDoc) {
      throw ApiError.notFound('Student profile not found for the given ID');
    }

    // 3. Generate official receipt number if not provided
    const receiptNumber =
      dto.receiptNumber?.trim() ||
      `RCP-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;

    // 4. Determine status
    // Students can only submit pending payments; Admin/CenterManager can submit verified or pending
    let status = dto.status;
    if (actorUser.role === 'STUDENT') {
      status = 'pending';
    } else if (!status) {
      status = dto.paymentMethod === 'cash_at_center' ? 'verified' : 'pending';
    }

    // 5. Billing month
    const billingMonth =
      dto.billingMonth?.trim() ||
      new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });

    // 5b. Validate: Student can only pay once per course each month
    const escapedMonth = billingMonth.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existingPayment = await PaymentModel.findOne({
      $or: [{ studentId: studentDoc._id }, { userId: studentDoc.userId }],
      courseId: course._id,
      billingMonth: { $regex: new RegExp(`^${escapedMonth}$`, 'i') },
      status: { $in: ['verified', 'pending'] },
    });

    if (existingPayment) {
      if (existingPayment.status === 'verified') {
        throw ApiError.badRequest(
          `Tuition fee for "${course.title}" for ${billingMonth} has already been paid and verified (Receipt #${existingPayment.receiptNumber}). Each course can only be paid once per month.`
        );
      } else {
        throw ApiError.badRequest(
          `A payment for "${course.title}" for ${billingMonth} has already been submitted and is pending verification (Receipt #${existingPayment.receiptNumber}). Each course can only be paid once per month.`
        );
      }
    }

    // 6. Create Payment record
    const payment = await PaymentModel.create({
      studentId: studentDoc._id,
      userId: studentDoc.userId,
      courseId: course._id,
      amountLKR: dto.amountLKR,
      currency: 'LKR',
      paymentMethod: dto.paymentMethod,
      status,
      billingMonth,
      receiptNumber,
      slipUrl: dto.slipUrl,
      notes: dto.notes,
      recordedBy: actorUser.id as any,
      verifiedBy: status === 'verified' ? (actorUser.id as any) : undefined,
      verifiedAt: status === 'verified' ? new Date() : undefined,
    });

    // 7. If status is verified, create active monthly subscription & ensure enrollment
    if (status === 'verified') {
      const startDate = new Date();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 30); // 30-day active tuition cycle

      const subscription = await SubscriptionModel.create({
        userId: studentDoc.userId,
        studentId: studentDoc._id,
        courseId: course._id,
        plan: 'monthly',
        status: 'active',
        billingMonth,
        startDate,
        endDate,
        priceLKR: dto.amountLKR,
        paymentId: payment._id,
        notes: `Monthly tuition payment (${receiptNumber})`,
      });

      payment.subscriptionId = subscription._id;
      await payment.save();

      // Ensure active enrollment exists for this course
      const existingEnrollment = await EnrollmentModel.findOne({
        studentId: studentDoc._id,
        courseId: course._id,
      });

      if (existingEnrollment) {
        if (existingEnrollment.status !== 'active') {
          existingEnrollment.status = 'active';
          await existingEnrollment.save();
        }
      } else {
        await EnrollmentModel.create({
          studentId: studentDoc._id,
          userId: studentDoc.userId,
          courseId: course._id,
          learningMode: course.deliveryMode === 'ONLINE' ? 'online' : 'hybrid',
          status: 'active',
          enrolledAt: new Date(),
          enrolledBy: actorUser.id as any,
          notes: 'Enrolled upon tuition payment receipt',
        });
      }
    }

    // 8. Audit log
    await auditLogService.log({
      actorId: actorUser.id,
      action: 'PAYMENT_RECORDED',
      targetUserId: studentDoc.userId?.toString(),
      metadata: {
        receiptNumber,
        amountLKR: dto.amountLKR,
        method: dto.paymentMethod,
        studentId: studentDoc._id.toString(),
        courseId: course._id.toString(),
        status,
      },
    });

    // 9. Dispatch Payment Confirmation SMS if verified
    if (status === 'verified') {
      try {
        const studentUser = await UserModel.findById(studentDoc.userId);
        const recipientPhone =
          studentUser?.phoneNumber || studentDoc.guardianPhone || studentDoc.parentPhone;
        if (recipientPhone) {
          smsService
            .sendPaymentConfirmationSms({
              recipientPhone,
              studentName:
                `${studentUser?.firstName || ''} ${studentUser?.lastName || ''}`.trim() ||
                'Student',
              receiptNumber,
              amountLKR: dto.amountLKR,
              courseName: course.title,
              billingMonth,
            })
            .catch((err) => console.error('[Tuition Payment SMS Error]', err));
        }
      } catch (err) {
        console.warn('[Tuition Payment SMS lookup error]', err);
      }
    }

    return this.paymentRepo.findByIdWithPopulated(payment._id.toString());
  }

  /**
   * Get payments with search, filters and RBAC
   */
  public async getPayments(
    filters: {
      studentId?: string;
      courseId?: string;
      status?: string;
      paymentMethod?: string;
      search?: string;
    },
    actorUser: AuthenticatedUser
  ) {
    const query: Record<string, any> = {};

    if (actorUser.role === 'STUDENT') {
      const studentDoc = await StudentModel.findOne({ userId: actorUser.id });
      const studentOr: Array<Record<string, any>> = [{ userId: actorUser.id }];
      if (studentDoc) {
        studentOr.push({ studentId: studentDoc._id });
      }
      query.$or = studentOr;
      if (filters.courseId) query.courseId = filters.courseId;
      if (filters.status) query.status = filters.status;
    } else {
      if (filters.studentId) query.studentId = filters.studentId;
      if (filters.courseId) query.courseId = filters.courseId;
      if (filters.status) query.status = filters.status;
      if (filters.paymentMethod) query.paymentMethod = filters.paymentMethod;
    }

    const payments = await this.paymentRepo.findAllWithPopulated(query);

    // Filter in-memory by search if provided (student name, code, receipt number)
    if (filters.search?.trim()) {
      const s = filters.search.trim().toLowerCase();
      return payments.filter((p) => {
        const student = (p.studentId as any) || (p.userId as any);
        const user = (student?.userId as any) || (p.userId as any) || student;
        const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.toLowerCase();
        const code = (user?.userCode || student?.studentIdNumber || '').toLowerCase();
        const receipt = (p.receiptNumber || '').toLowerCase();
        const course = p.courseId as any;
        const courseTitle = (course?.title || '').toLowerCase();
        const courseCode = (course?.code || '').toLowerCase();

        return (
          fullName.includes(s) ||
          code.includes(s) ||
          receipt.includes(s) ||
          courseTitle.includes(s) ||
          courseCode.includes(s)
        );
      });
    }

    return payments;
  }

  /**
   * Aggregate tuition revenue and subscription metrics
   */
  public async getPaymentStats(_actorUser: AuthenticatedUser): Promise<PaymentStatsResponse> {
    const allPayments = await PaymentModel.find().exec();

    let totalRevenueLKR = 0;
    let totalVerifiedCount = 0;
    let totalPendingCount = 0;
    let cashCollectedLKR = 0;
    let bankTransferLKR = 0;

    for (const p of allPayments) {
      if (p.status === 'verified') {
        totalRevenueLKR += p.amountLKR || 0;
        totalVerifiedCount += 1;
        if (p.paymentMethod === 'cash_at_center') {
          cashCollectedLKR += p.amountLKR || 0;
        } else if (p.paymentMethod === 'bank_transfer') {
          bankTransferLKR += p.amountLKR || 0;
        }
      } else if (p.status === 'pending') {
        totalPendingCount += 1;
      }
    }

    const activeSubscriptionsCount = await SubscriptionModel.countDocuments({
      status: 'active',
      endDate: { $gte: new Date() },
    });

    return {
      totalRevenueLKR,
      totalVerifiedCount,
      totalPendingCount,
      cashCollectedLKR,
      bankTransferLKR,
      activeSubscriptionsCount,
    };
  }

  /**
   * Verify pending payment & activate monthly subscription
   */
  public async verifyPayment(id: string, actorUser: AuthenticatedUser, notes?: string) {
    const payment = await PaymentModel.findById(id);
    if (!payment) {
      throw ApiError.notFound('Payment record not found');
    }

    if (payment.status === 'verified') {
      return this.paymentRepo.findByIdWithPopulated(payment._id.toString());
    }

    // Validate: Ensure another payment for this student, course, and billing month is not already verified
    if (payment.billingMonth) {
      const escapedMonth = payment.billingMonth.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const studentCriteria = [];
      if (payment.studentId) studentCriteria.push({ studentId: payment.studentId });
      if (payment.userId) studentCriteria.push({ userId: payment.userId });

      if (studentCriteria.length > 0) {
        const alreadyVerified = await PaymentModel.findOne({
          _id: { $ne: payment._id },
          $or: studentCriteria,
          courseId: payment.courseId,
          billingMonth: { $regex: new RegExp(`^${escapedMonth}$`, 'i') },
          status: 'verified',
        });

        if (alreadyVerified) {
          throw ApiError.badRequest(
            `A verified payment for this course for ${payment.billingMonth} already exists (Receipt #${alreadyVerified.receiptNumber}). Each course can only be paid once per month.`
          );
        }
      }
    }

    payment.status = 'verified';
    payment.verifiedBy = actorUser.id as any;
    payment.verifiedAt = new Date();
    if (notes) payment.notes = notes;
    await payment.save();

    // Activate or create subscription
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 30);

    const subscription = await SubscriptionModel.create({
      userId: payment.userId || (payment.studentId as any),
      studentId: payment.studentId,
      courseId: payment.courseId,
      plan: 'monthly',
      status: 'active',
      billingMonth: payment.billingMonth,
      startDate,
      endDate,
      priceLKR: payment.amountLKR,
      paymentId: payment._id,
      notes: `Verified tuition payment (${payment.receiptNumber})`,
    });

    payment.subscriptionId = subscription._id;
    await payment.save();

    // Ensure active enrollment
    await EnrollmentModel.findOneAndUpdate(
      { studentId: payment.studentId, courseId: payment.courseId },
      { status: 'active' },
      { upsert: false }
    );

    // Dispatch Payment Confirmation SMS
    try {
      const studentUser = await UserModel.findById(payment.userId);
      const studentProfile = await StudentModel.findById(payment.studentId);
      const course = await CourseModel.findById(payment.courseId);
      const recipientPhone =
        studentUser?.phoneNumber || studentProfile?.guardianPhone || studentProfile?.parentPhone;
      if (recipientPhone && course) {
        smsService
          .sendPaymentConfirmationSms({
            recipientPhone,
            studentName:
              `${studentUser?.firstName || ''} ${studentUser?.lastName || ''}`.trim() ||
              'Student',
            receiptNumber: payment.receiptNumber,
            amountLKR: payment.amountLKR,
            courseName: course.title,
            billingMonth: payment.billingMonth,
          })
          .catch((err) => console.error('[Tuition Verification SMS Error]', err));
      }
    } catch (err) {
      console.warn('[Tuition Verification SMS lookup error]', err);
    }

    // Audit log payment verification
    await auditLogService.log({
      actorId: actorUser.id,
      action: 'PAYMENT_VERIFIED',
      targetUserId: payment.userId ? payment.userId.toString() : undefined,
      metadata: {
        paymentId: payment._id.toString(),
        receiptNumber: payment.receiptNumber,
        amountLKR: payment.amountLKR,
        billingMonth: payment.billingMonth,
        notes,
      },
    });

    return this.paymentRepo.findByIdWithPopulated(payment._id.toString());
  }

  /**
   * Refund payment & cancel subscription
   */
  public async refundPayment(id: string, actorUser: AuthenticatedUser, reason?: string) {
    const payment = await PaymentModel.findById(id);
    if (!payment) {
      throw ApiError.notFound('Payment record not found');
    }

    payment.status = 'refunded';
    if (reason) payment.notes = `Refunded: ${reason}`;
    await payment.save();

    if (payment.subscriptionId) {
      await SubscriptionModel.findByIdAndUpdate(payment.subscriptionId, {
        status: 'cancelled',
      });
    }

    await auditLogService.log({
      actorId: actorUser.id,
      action: 'PAYMENT_REFUNDED',
      targetUserId: payment.userId ? payment.userId.toString() : undefined,
      metadata: {
        paymentId: payment._id.toString(),
        receiptNumber: payment.receiptNumber,
        reason,
      },
    });

    return this.paymentRepo.findByIdWithPopulated(payment._id.toString());
  }

  public async createPayment(dto: CreatePaymentDto) {
    return this.paymentRepo.create(dto as unknown as Parameters<typeof this.paymentRepo.create>[0]);
  }
}

export const paymentService = new PaymentService();
