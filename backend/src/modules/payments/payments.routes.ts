import { Router } from 'express';
import { paymentController } from './payments.controller';
import { validateRequest } from '../../middleware/validate';
import { createPaymentSchema, paymentIdParamSchema } from './payments.validation';

const router = Router();

router.get('/', paymentController.getAll);
router.post('/', validateRequest({ body: createPaymentSchema }), paymentController.create);
router.get('/:id', validateRequest({ params: paymentIdParamSchema }), paymentController.getById);

export default router;

