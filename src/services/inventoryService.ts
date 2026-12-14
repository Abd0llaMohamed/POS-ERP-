import { query } from '../../db/index';

/**
 * Service to record any change in inventory stock.
 * 
 * @param productId ID of the product
 * @param userId ID of the user performing the action
 * @param type Transaction type ('SALE', 'PURCHASE', 'RETURN', 'DAMAGE', 'ADJUSTMENT', 'STOCKTAKE', 'TRANSFER', 'OTHER')
 * @param qtyBefore Quantity before the change
 * @param qtyChange The difference (positive or negative)
 * @param referenceId UUID of the related record (e.g. sale_id, po_id)
 * @param notes Optional description
 */
export const recordLedgerTransaction = async (
  productId: string,
  userId: string,
  type: string,
  qtyBefore: number,
  qtyChange: number,
  referenceId: string | null = null,
  notes: string = ''
) => {
  const qtyAfter = qtyBefore + qtyChange;
  
  await query(
    `INSERT INTO inventory_ledger 
     (product_id, user_id, transaction_type, quantity_before, quantity_change, quantity_after, reference_id, notes) 
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [productId, userId, type, qtyBefore, qtyChange, qtyAfter, referenceId, notes]
  );
};
