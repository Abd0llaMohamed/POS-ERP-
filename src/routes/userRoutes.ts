import { Router } from 'express';
import { getUsers, createUser, toggleUserStatus } from '../controllers/userController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Only Admins can manage users
router.use(authenticate, authorize(['Admin']));

router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id/status', toggleUserStatus);

export default router;
