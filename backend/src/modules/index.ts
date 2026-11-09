import { Router } from 'express';
import healthRoutes from './health/health.routes';
import authRoutes from './auth/auth.routes';
import userRoutes from './users/users.routes';
import studentRoutes from './students/students.routes';
import teacherRoutes from './teachers/teachers.routes';
import centerManagerRoutes from './center-managers/center-managers.routes';
import courseRoutes from './courses/courses.routes';
import enrollmentRoutes from './enrollments/enrollments.routes';
import subscriptionRoutes from './subscriptions/subscriptions.routes';
import paymentRoutes from './payments/payments.routes';
import contentRoutes from './content/content.routes';
import zoomRoutes from './zoom/zoom.routes';

const router = Router();

// Health check endpoints
router.use('/health', healthRoutes);

// Business domain module endpoints
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/students', studentRoutes);
router.use('/teachers', teacherRoutes);
router.use('/center-managers', centerManagerRoutes);
router.use('/courses', courseRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/payments', paymentRoutes);
router.use('/content', contentRoutes);
router.use('/zoom', zoomRoutes);

export default router;

