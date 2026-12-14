import { Router } from 'express';
import { getDashboardStats } from '../controllers/analyticsController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/dashboard', authenticate, authorize(['Admin', 'Viewer']), getDashboardStats);

export default router;
