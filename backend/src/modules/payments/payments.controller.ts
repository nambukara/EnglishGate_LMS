import { Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { ApiError } from '../../utils/apiError';
import { paymentService } from './payments.service';
import { AuthenticatedRequest } from '../../types';

export class PaymentController {
  public getAll = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const filters = {
      studentId: req.query.studentId as string | undefined,
      courseId: req.query.courseId as string | undefined,
      status: req.query.status as string | undefined,
      paymentMethod: req.query.paymentMethod as string | undefined,
      search: req.query.search as string | undefined,
    };
    const payments = await paymentService.getPayments(filters, req.user);
    ApiResponse.success(res, 'Payments fetched successfully', payments);
  });

  public getById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const payment = await paymentService.getPaymentById(req.params.id as string, req.user);
    ApiResponse.success(res, 'Payment fetched successfully', payment);
  });

  public recordTuition = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const payment = await paymentService.recordTuitionPayment(req.body, req.user);
    ApiResponse.created(res, 'Tuition payment recorded successfully', payment);
  });

  public getStats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const stats = await paymentService.getPaymentStats(req.user);
    ApiResponse.success(res, 'Payment statistics retrieved successfully', stats);
  });

  public verify = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const payment = await paymentService.verifyPayment(
      req.params.id as string,
      req.user,
      req.body?.notes
    );
    ApiResponse.success(res, 'Payment verified and monthly subscription activated', payment);
  });

  public refund = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }
    const payment = await paymentService.refundPayment(
      req.params.id as string,
      req.user,
      req.body?.reason
    );
    ApiResponse.success(res, 'Payment refunded and subscription cancelled', payment);
  });

  public create = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const payment = await paymentService.createPayment(req.body);
    ApiResponse.created(res, 'Payment created successfully', payment);
  });
}

export const paymentController = new PaymentController();
