import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/apiResponse';
import { paymentService } from './payments.service';

export class PaymentController {
  public getAll = asyncHandler(async (_req: Request, res: Response) => {
    const payments = await paymentService.getAllPayments();
    ApiResponse.success(res, 'Payments fetched successfully', payments);
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const payment = await paymentService.getPaymentById(req.params.id as string);
    ApiResponse.success(res, 'Payment fetched successfully', payment);
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const payment = await paymentService.createPayment(req.body);
    ApiResponse.created(res, 'Payment registered successfully', payment);
  });
}

export const paymentController = new PaymentController();

