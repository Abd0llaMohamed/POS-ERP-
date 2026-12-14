import { Router } from 'express';
import { startShift, endShift, getShifts, getShiftDetails } from '../controllers/shiftController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.post('/start', authenticate, authorize(['Cashier']), startShift);
router.post('/end', authenticate, authorize(['Cashier']), endShift);
router.get('/', authenticate, authorize(['Admin', 'Viewer']), getShifts);
router.get('/:id/details', authenticate, authorize(['Admin', 'Viewer']), getShiftDetails);

export default router;
