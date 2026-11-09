import { Router } from 'express';
import { authController } from './auth.controller';
import { validateRequest } from '../../middleware/validate';
import { loginSchema, registerSchema } from './auth.validation';

const router = Router();

router.post('/login', validateRequest({ body: loginSchema }), authController.login);
router.post('/register', validateRequest({ body: registerSchema }), authController.register);
router.post('/logout', authController.logout);

export default router;

