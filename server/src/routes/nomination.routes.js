import { Router } from 'express';
import { create, listMine } from '../controllers/nomination.controller.js';
import { requireAuth } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { nominationCreateSchema } from '../validators/nomination.schema.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(nominationCreateSchema), create);
router.get('/me', listMine);

export default router;
