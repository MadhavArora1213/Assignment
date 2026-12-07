import { Router } from 'express';
import { listPublic } from '../controllers/award.controller.js';
import validate from '../middleware/validate.js';
import { publicAwardQuerySchema } from '../validators/award.schema.js';

const router = Router();

/** Public catalogue — active awards only. */
router.get('/', validate(publicAwardQuerySchema, 'query'), listPublic);

export default router;
