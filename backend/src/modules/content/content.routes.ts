import { Router } from 'express';
import { contentController } from './content.controller';
import { validateRequest } from '../../middleware/validate';
import { createContentSchema, contentIdParamSchema } from './content.validation';

const router = Router();

router.get('/', contentController.getAll);
router.post('/', validateRequest({ body: createContentSchema }), contentController.create);
router.get('/:id', validateRequest({ params: contentIdParamSchema }), contentController.getById);

export default router;

