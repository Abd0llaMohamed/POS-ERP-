import { Router } from 'express';
import { 
  getSuppliers, 
  createSupplier,
   updateSupplier, 
  getPurchaseOrders, 
  createPurchaseOrder, 
  receivePurchaseOrder 
} from '../controllers/purchaseController';
import { authenticate, verifyRole } from '../middleware/auth';

const router = Router();

router.get('/suppliers', authenticate, verifyRole(['Admin']), getSuppliers);
router.post('/suppliers', authenticate, verifyRole(['Admin']), createSupplier);
router.put('/suppliers/:id', authenticate, verifyRole(['Admin']), updateSupplier);

router.get('/orders', authenticate, verifyRole(['Admin']), getPurchaseOrders);
router.post('/orders', authenticate, verifyRole(['Admin']), createPurchaseOrder);
router.put('/orders/:id/receive', authenticate, verifyRole(['Admin']), receivePurchaseOrder);

export default router;
