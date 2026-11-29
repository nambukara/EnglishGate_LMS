import { Router } from 'express';
import { reportsController } from './reports.controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

// Protect all reports for administrative roles
router.use(authenticate);
router.use(authorize('ADMIN', 'CENTER_MANAGER'));

router.get('/overview', reportsController.getOverview);
router.get('/registrations', reportsController.getRegistrations);
router.get('/enrollments', reportsController.getEnrollments);
router.get('/payments', reportsController.getPayments);
router.get('/attendance', reportsController.getAttendance);
router.get('/teachers', reportsController.getTeacherOperations);

export default router;
