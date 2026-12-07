import { Router } from 'express';
import authRoutes from './auth.routes.js';
import awardRoutes from './award.routes.js';
import nominationRoutes from './nomination.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/awards', awardRoutes);
router.use('/nominations', nominationRoutes);
router.use('/admin', adminRoutes);

export default router;
