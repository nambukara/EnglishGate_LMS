import mongoose from 'mongoose';
import { subscriptionRepository } from './subscriptions.repository';
import { CreateSubscriptionDto } from './subscriptions.types';
import { ApiError } from '../../utils/apiError';
import { AuthenticatedUser } from '../../types';
import { StudentModel } from '../students/students.model';
import { CourseModel } from '../courses/courses.model';

export class SubscriptionService {
  private subscriptionRepo = subscriptionRepository;

  public async getAllSubscriptions(
    actor?: AuthenticatedUser,
    options?: { page?: number; limit?: number }
  ) {
    const limit = Math.min(Math.max(options?.limit || 100, 1), 200);
    const page = Math.max(options?.page || 1, 1);
    const filter = actor && actor.role === 'STUDENT' ? { userId: actor.id } : {};
    return this.subscriptionRepo.find(filter, {
      limit,
      skip: (page - 1) * limit,
      sort: { createdAt: -1 },
    });
  }

  public async getSubscriptionById(id: string, actor?: AuthenticatedUser) {
    const sub = await this.subscriptionRepo.findById(id);
    if (!sub) {
      throw ApiError.notFound('Subscription not found');
    }
    if (actor && actor.role === 'STUDENT' && sub.userId.toString() !== actor.id) {
      throw ApiError.forbidden('You can only view your own subscriptions.');
    }
    return sub;
  }

  public async createSubscription(dto: CreateSubscriptionDto) {
    const course = await CourseModel.findById(dto.courseId).exec();
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const studentProfile = await StudentModel.findOne({ userId: dto.userId }).exec();
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + dto.durationMonths);

    return this.subscriptionRepo.create({
      userId: new mongoose.Types.ObjectId(dto.userId),
      studentId: studentProfile ? (studentProfile._id as mongoose.Types.ObjectId) : undefined,
      courseId: new mongoose.Types.ObjectId(dto.courseId),
      plan: dto.plan,
      priceLKR: dto.priceLKR,
      startDate,
      endDate,
      status: 'active',
    });
  }
}

export const subscriptionService = new SubscriptionService();

