import { Router } from 'express';
import { userController } from './users.controller';
import { validateRequest } from '../../middleware/validate';
import { createUserSchema, updateUserSchema, userIdParamSchema } from './users.validation';

const router = Router();

router.get('/', userController.getAll);
router.post('/', validateRequest({ body: createUserSchema }), userController.create);
router.get('/:id', validateRequest({ params: userIdParamSchema }), userController.getById);
router.put(
  '/:id',
  validateRequest({ params: userIdParamSchema, body: updateUserSchema }),
  userController.update
);
router.delete('/:id', validateRequest({ params: userIdParamSchema }), userController.delete);

export default router;

