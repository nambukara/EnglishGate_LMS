import { Router } from 'express';
import { subscriptionController } from './subscriptions.controller';
import { validateRequest } from '../../middleware/validate';
import { createSubscriptionSchema, subscriptionIdParamSchema } from './subscriptions.validation';

const router = Router();

router.get('/', subscriptionController.getAll);
router.post('/', validateRequest({ body: createSubscriptionSchema }), subscriptionController.create);
router.get('/:id', validateRequest({ params: subscriptionIdParamSchema }), subscriptionController.getById);

export default router;

