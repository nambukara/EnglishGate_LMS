import { Router } from 'express';
import { welcomePopupController } from './welcome-popup.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import {
  createWelcomeSlideSchema,
  updateWelcomeSlideSchema,
  welcomeSlideIdParamSchema,
} from './welcome-popup.validation';

const router = Router();

// Public route to fetch active slides for public landing page (DB-only)
router.get('/active', welcomePopupController.getActiveSlides);

// Admin-only management routes
router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/', welcomePopupController.getAllSlides);
router.post(
  '/',
  validateRequest({ body: createWelcomeSlideSchema }),
  welcomePopupController.createSlide
);
router.put(
  '/:id',
  validateRequest({ params: welcomeSlideIdParamSchema, body: updateWelcomeSlideSchema }),
  welcomePopupController.updateSlide
);
router.delete(
  '/:id',
  validateRequest({ params: welcomeSlideIdParamSchema }),
  welcomePopupController.deleteSlide
);

export default router;
