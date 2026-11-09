import { Router } from 'express';
import { healthController } from './health.controller';

const router = Router();

router.get('/', healthController.checkSystem);
router.get('/database', healthController.checkDatabase);

export default router;

