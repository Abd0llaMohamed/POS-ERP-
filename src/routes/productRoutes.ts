import { Router } from 'express';
import { getProducts, createProduct, updateProduct, deleteProduct } from '../controllers/productController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// Viewer, Admin, Cashier can all GET products
router.get('/', authenticate, getProducts);

// Only Admin can modify products directly
router.post('/', authenticate, authorize(['Admin']), createProduct);
router.put('/:id', authenticate, authorize(['Admin']), updateProduct);
router.delete('/:id', authenticate, authorize(['Admin']), deleteProduct);

export default router;
