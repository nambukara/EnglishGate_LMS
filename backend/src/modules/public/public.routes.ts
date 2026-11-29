import { Router } from 'express';
import { publicController } from './public.controller';
import { validateRequest } from '../../middleware/validate';
import { contactInquirySchema, publicCourseQuerySchema } from './public.validation';
import { inquiryRateLimiter } from '../../middleware/rateLimiter';

const router = Router();

// GET /api/v1/public/courses
router.get('/courses', validateRequest({ query: publicCourseQuerySchema }), publicController.getCourses);

// GET /api/v1/public/courses/:id
router.get('/courses/:id', publicController.getCourseById);

// GET /api/v1/public/institute
router.get('/institute', publicController.getInstitute);

// POST /api/v1/public/contact-inquiries
router.post(
  '/contact-inquiries',
  inquiryRateLimiter,
  validateRequest({ body: contactInquirySchema }),
  publicController.submitInquiry
);

export default router;

