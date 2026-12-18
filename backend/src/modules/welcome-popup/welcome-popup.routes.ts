import { Router } from 'express';
import { welcomePopupController } from './welcome-popup.controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();

// Public route to fetch active slides for public landing page
router.get('/active', welcomePopupController.getActiveSlides);

// Admin-only management routes
router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/', welcomePopupController.getAllSlides);
router.post('/', welcomePopupController.createSlide);
router.put('/:id', welcomePopupController.updateSlide);
router.delete('/:id', welcomePopupController.deleteSlide);

export default router;
