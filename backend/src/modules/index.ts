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
import attendanceRoutes from './attendance/attendance.routes';
import contentRoutes, {
  modulesRouter,
  lessonsRouter,
  materialsRouter,
  resourcesRouter,
} from './content/content.routes';
import zoomRoutes from './zoom/zoom.routes';
import smsRoutes from './sms/sms.routes';
import reportsRoutes from './reports/reports.routes';
import publicRoutes from './public/public.routes';
import welcomePopupRoutes from './welcome-popup/welcome-popup.routes';
import { zoomController } from './zoom/zoom.controller';
import { authenticate, authorize } from '../middleware/auth';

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
router.use('/attendance', attendanceRoutes);
router.use('/content', contentRoutes);
router.use('/modules', modulesRouter);
router.use('/lessons', lessonsRouter);
router.use('/materials', materialsRouter);
router.use('/resources', resourcesRouter);
router.use('/zoom', zoomRoutes);
router.use('/sms', smsRoutes);
router.use('/reports', reportsRoutes);
router.use('/public', publicRoutes);
router.use('/welcome-popup', welcomePopupRoutes);
router.use('/admin/teachers', authenticate, authorize('ADMIN'), teacherRoutes);
router.post('/webhooks/zoom', zoomController.handleWebhook);
router.get('/admin/integrations/zoom/status', authenticate, authorize('ADMIN'), zoomController.getStatus);

export default router;

