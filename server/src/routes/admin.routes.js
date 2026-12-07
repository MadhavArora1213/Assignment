import { Router } from 'express';
import * as admin from '../controllers/admin.controller.js';
import * as award from '../controllers/award.controller.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  awardCreateSchema,
  awardUpdateSchema,
  adminAwardQuerySchema,
} from '../validators/award.schema.js';
import {
  adminNominationQuerySchema,
  nominationStatusSchema,
  adminUserQuerySchema,
} from '../validators/nomination.schema.js';

const router = Router();

/** Every admin route: valid JWT + admin role. */
router.use(requireAuth, requireAdmin);

// Dashboard
router.get('/dashboard', admin.dashboard);

// Nomination management
router.get('/nominations', validate(adminNominationQuerySchema, 'query'), admin.listNominations);
router.get('/nominations/:id', admin.getNomination);
router.patch('/nominations/:id/status', validate(nominationStatusSchema), admin.updateStatus);

// Award management
router.post('/awards', validate(awardCreateSchema), award.create);
router.get('/awards', validate(adminAwardQuerySchema, 'query'), award.listAdmin);
router.get('/awards/:id', award.getAdmin);
router.patch('/awards/:id', validate(awardUpdateSchema), award.update);

// User management
router.get('/users', validate(adminUserQuerySchema, 'query'), admin.listUsers);
router.get('/users/:id', admin.getUser);

export default router;
