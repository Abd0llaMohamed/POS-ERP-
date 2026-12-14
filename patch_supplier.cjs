const fs = require('fs');

let controllerFile = 'src/controllers/purchaseController.ts';
let controllerCode = fs.readFileSync(controllerFile, 'utf8');

// Update createSupplier to handle unique names.
const newCreateSupplier = `export const createSupplier = async (req: Request, res: Response) => {
  try {
    const { name, phone, company } = req.body;
    
    // Check if supplier exists by name
    const existing = await query('SELECT * FROM suppliers WHERE name = $1', [name]);
    if (existing.rowCount && existing.rowCount > 0) {
      return res.status(400).json({ error: 'يوجد مورد مسجل مسبقاً بنفس الاسم. يرجى استخدام اسم آخر.' });
    }

    const result = await query(
      'INSERT INTO suppliers (name, phone, company) VALUES ($1, $2, $3) RETURNING *',
      [name, phone, company]
    );
    res.json(result.rows[0]);
  } catch (error: any) {
    if (error.code === '23505') {
       return res.status(400).json({ error: 'يوجد مورد مسجل مسبقاً بنفس الاسم. يرجى استخدام اسم آخر.' });
    }
    res.status(500).json({ error: 'Failed to create supplier' });
  }
};

export const updateSupplier = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, phone, company } = req.body;
    
    // Check if name is taken by ANOTHER supplier
    const existing = await query('SELECT * FROM suppliers WHERE name = $1 AND supplier_id != $2', [name, id]);
    if (existing.rowCount && existing.rowCount > 0) {
      return res.status(400).json({ error: 'يوجد مورد آخر مسجل مسبقاً بنفس الاسم. يرجى استخدام اسم آخر.' });
    }

    const result = await query(
      'UPDATE suppliers SET name = $1, phone = $2, company = $3 WHERE supplier_id = $4 RETURNING *',
      [name, phone, company, id]
    );
    
    if (result.rowCount === 0) {
       return res.status(404).json({ error: 'Supplier not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error: any) {
    if (error.code === '23505') {
       return res.status(400).json({ error: 'يوجد مورد آخر مسجل مسبقاً بنفس الاسم. يرجى استخدام اسم آخر.' });
    }
    res.status(500).json({ error: 'Failed to update supplier' });
  }
};`;

controllerCode = controllerCode.replace(/export const createSupplier[\s\S]*?^};/m, newCreateSupplier);

fs.writeFileSync(controllerFile, controllerCode);

let routesFile = 'src/routes/purchaseRoutes.ts';
let routesCode = fs.readFileSync(routesFile, 'utf8');
routesCode = routesCode.replace(
  'createSupplier,\n   getPurchaseOrders',
  'createSupplier,\n   updateSupplier,\n   getPurchaseOrders'
);
routesCode = routesCode.replace(
  "router.post('/suppliers', authenticate, verifyRole(['Admin']), createSupplier);",
  "router.post('/suppliers', authenticate, verifyRole(['Admin']), createSupplier);\nrouter.put('/suppliers/:id', authenticate, verifyRole(['Admin']), updateSupplier);"
);
fs.writeFileSync(routesFile, routesCode);
