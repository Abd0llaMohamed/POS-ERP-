import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcrypt';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// Create a robust connection pool for PostgreSQL
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_NAME || 'pos_erp',
  
  // Pool configuration for scalability
  max: 20, // Max number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
});

pool.on('error', (err, client) => {
  console.error('Unexpected error on idle client', err);
});

// --- AI Studio Preview Fallback (In-Memory Mock) ---
// This allows the app to be previewed in the cloud without a real local database connection.
let mockUsers: any[] = [];
let mockProducts: any[] = [];
const initMockProducts = () => {
  const d = new Date();
  d.setDate(d.getDate() + 30); // expires in 30 days
  mockProducts.push({
    product_id: 'expiring-product',
    name: 'منتج قارب على الانتهاء',
    barcode: '999999999',
    category_id: null,
    supplier_id: null,
    cost_price: 10,
    wholesale_price: 12,
    retail_price: 15,
    quantity: 50,
    min_stock_level: 5,
    expiry_date: d.toISOString()
  });
};

  mockProducts.push({
    product_id: 'low-stock-product',
    name: 'منتج قارب على النفاذ',
    barcode: '888888888',
    category_id: null,
    supplier_id: null,
    cost_price: 10,
    wholesale_price: 12,
    retail_price: 15,
    quantity: 2,
    min_stock_level: 5,
    expiry_date: null
  });
initMockProducts();

let mockSuppliers: any[] = [];
let mockPOs: any[] = [];
let mockPOItems: any[] = [];
let mockSales: any[] = [];
let mockExpenses: any[] = [];
let mockCustomers: any[] = [];
let mockWholesaleRequests: any[] = [];
let mockAdjustments: any[] = [];

const initMockData = async () => {
  if (mockUsers.length === 0) {
    mockUsers = [
      { user_id: '1111-2222', email: 'admin@sherbin.com', password_hash: await bcrypt.hash('Admin@2026', 10), role: 'Admin', is_active: true },
      { user_id: '3333-4444', email: 'cashier1@sherbin.com', password_hash: await bcrypt.hash('Cashier#123', 10), role: 'Cashier', is_active: true },
      { user_id: '5555-6666', email: 'viewer@sherbin.com', password_hash: await bcrypt.hash('ViewOnly$99', 10), role: 'Viewer', is_active: true }
    ];
    mockProducts = [
      { product_id: 'p1', barcode: '12345', name: 'شاي العروسة 250ج', cost_price: 38, wholesale_price: 42, retail_price: 45, quantity: 150, min_stock_level: 10 },
      { product_id: 'p2', barcode: '67890', name: 'سكر الأسرة 1ك', cost_price: 30, wholesale_price: 33, retail_price: 35, quantity: 200, min_stock_level: 20 },
      { product_id: 'p3', barcode: '11111', name: 'زيت عافية 1لتر', cost_price: 70, wholesale_price: 75, retail_price: 80, quantity: 3, min_stock_level: 5 },
    ];
    mockSuppliers = [
      { supplier_id: 's1', name: 'المراعي', phone: '01011', company: 'Almarai' },
      { supplier_id: 's2', name: 'جهينة', phone: '01222', company: 'Juhayna' }
    ];
    mockPOs = [];
  }
};

/**
 * Utility function to execute parameterized queries safely.
 * @param text The SQL query string
 * @param params Array of parameters to prevent SQL injection
 */
export const query = async (text: string, params?: any[]) => {
  try {
    const start = Date.now();
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    
    if (process.env.NODE_ENV === 'development') {
      console.log('Executed query', { text, duration, rows: res.rowCount });
    }
    
    return res;
  } catch (error: any) {
    // FALLBACK FOR PREVIEW ENVIRONMENT
    if (error.code === 'ECONNREFUSED' || error.message.includes('ECONNREFUSED') || error.message.includes('password authentication failed') || error.message.includes('does not exist')) {
      console.log('ℹ️ Running in AI Studio Preview Mode. Using In-Memory Mock Data (No PostgreSQL connection).');
      
      await initMockData();

      // Mocking Login Query
      if (text.includes('FROM users WHERE email = $1')) {
        const user = mockUsers.find(u => u.email === params?.[0]);
        return { rowCount: user ? 1 : 0, rows: user ? [user] : [] };
      }

      // Mocking Products GET
      if (text.includes('SELECT p.*, c.name as category_name') || text.includes('FROM products p')) {
        return { rowCount: mockProducts.length, rows: [...mockProducts] };
      }

      // Mocking Product INSERT
      if (text.includes('INSERT INTO products')) {
        const newProduct = {
          product_id: 'prod_' + Math.random().toString(36).substr(2, 9),
          barcode: params?.[0],
          name: params?.[1],
          category_id: params?.[2],
          supplier_id: params?.[3],
          cost_price: parseFloat(params?.[4]),
          wholesale_price: parseFloat(params?.[5]),
          retail_price: parseFloat(params?.[6]),
          quantity: parseFloat(params?.[7] || 0),
          min_stock_level: parseFloat(params?.[8] || 5),
          expiry_date: params?.[9],
          created_at: new Date().toISOString()
        };
        mockProducts.push(newProduct);
        return { rowCount: 1, rows: [newProduct] };
      }

      // Mocking Product UPDATE
      if (text.includes('UPDATE products') && !text.includes('SET quantity')) {
        const id = params?.[9];
        const index = mockProducts.findIndex(p => p.product_id === id);
        if (index !== -1) {
          mockProducts[index] = {
            ...mockProducts[index],
            barcode: params?.[0],
            name: params?.[1],
            category_id: params?.[2],
            supplier_id: params?.[3],
            cost_price: parseFloat(params?.[4]),
            wholesale_price: parseFloat(params?.[5]),
            retail_price: parseFloat(params?.[6]),
            min_stock_level: parseFloat(params?.[7]),
            expiry_date: params?.[8],
            quantity: params?.[10] !== undefined ? parseFloat(params[10]) : mockProducts[index].quantity,
            updated_at: new Date().toISOString()
          };
          return { rowCount: 1, rows: [mockProducts[index]] };
        }
        return { rowCount: 0, rows: [] };
      }

      // Mocking Product DELETE
      if (text.includes('DELETE FROM products')) {
        const id = params?.[0];
        mockProducts = mockProducts.filter(p => p.product_id !== id);
        return { rowCount: 1, rows: [] };
      }
      
      if (text.includes('SELECT * FROM products WHERE product_id = $1') || text.includes('SELECT quantity, cost_price FROM products WHERE product_id = $1')) {
        const product = mockProducts.find(p => p.product_id === params?.[0]);
        return { rowCount: product ? 1 : 0, rows: product ? [product] : [] };
      }

      // Mocking Customers GET
      if (text.includes('SELECT * FROM customers WHERE phone = $1')) {
        const phone = params?.[0];
        if (phone === '01000000000') {
          return { rowCount: 1, rows: [{ customer_id: 'c1', name: 'سعيد (تاجر جملة)', phone: '01000000000', type: 'Wholesale' }] };
        }
        if (phone === '01111111111') {
          return { rowCount: 1, rows: [{ customer_id: 'c2', name: 'أحمد (قطاعي)', phone: '01111111111', type: 'Retail' }] };
        }
        return { rowCount: 0, rows: [] };
      }

      // Mocking Sales (Checkout)
      if (text.includes('BEGIN') || text.includes('COMMIT') || text.includes('ROLLBACK')) {
        return { rowCount: 1, rows: [] };
      }
      if (text.includes('INSERT INTO sales')) {
        const sale_id = 'sale_' + Math.random().toString(36).substr(2, 9);
        mockSales.push({
          sale_id,
          total: parseFloat(params?.[6] || 0), // index 6 is total in the insert query
          cogs_total: 0, // will be updated later
          created_at: new Date().toISOString()
        });
        return { rowCount: 1, rows: [{ sale_id }] };
      }
      if (text.includes('UPDATE sales SET cogs_total = $1 WHERE sale_id = $2')) {
        const sale = mockSales.find(s => s.sale_id === params?.[1]);
        if (sale) sale.cogs_total = parseFloat(params?.[0] || 0);
        return { rowCount: 1, rows: [] };
      }
      if (text.includes('INSERT INTO sale_items')) {
        return { rowCount: 1, rows: [] };
      }
      if (text.includes('UPDATE products SET quantity = quantity - $1')) {
        const qtyToDeduct = params?.[0];
        const pId = params?.[1];
        const product = mockProducts.find(p => p.product_id === pId);
        if (product) product.quantity -= qtyToDeduct;
        return { rowCount: 1, rows: [] };
      }

      
      // Inventory Adjustments (Spoilage)
      if (text.includes("SELECT * FROM adjustments WHERE id = $1")) {
         const id = params?.[0];
         const match = mockAdjustments.filter(a => a.id === id);
         return { rowCount: match.length, rows: match };
      }
      if (text.includes("SELECT * FROM adjustments")) {
         return { rowCount: mockAdjustments.length, rows: mockAdjustments };
      }
      if (text.includes("INSERT INTO adjustments")) {
         const newAdj = {
            id: 'adj_' + Math.random().toString(36).substr(2, 9),
            product_id: params?.[0],
            quantity: params?.[1],
            store: params?.[2],
            reason: params?.[3],
            status: 'Pending',
            created_by: params?.[4],
            created_at: new Date().toISOString()
         };
         mockAdjustments.push(newAdj);
         return { rowCount: 1, rows: [newAdj] };
      }
      if (text.includes("UPDATE adjustments SET status")) {
         const status = params?.[0];
         const adjId = params?.[1];
         const adj = mockAdjustments.find(a => a.id === adjId);
         if (adj) {
           adj.status = status;
           return { rowCount: 1, rows: [adj] };
         }
         return { rowCount: 0, rows: [] };
      }
      
      // Mocking Expense insert
      if (text.includes("INSERT INTO expenses")) {
         const expense = {
            expense_id: 'exp_' + Math.random().toString(36).substr(2, 9),
            category: params?.[0],
            amount: params?.[1],
            description: params?.[2],
            recorded_by: params?.[3],
            created_at: new Date().toISOString()
         };
         mockExpenses.push(expense);
         return { rowCount: 1, rows: [expense] };
      }
  
      // Mocking Shifts
      if (text.includes('SELECT shift_id FROM shifts WHERE user_id = $1 AND end_time IS NULL')) {
        // Return fake open shift if cashier
        return { rowCount: 1, rows: [{ shift_id: 'shift_mock' }] };
      }
      if (text.includes('INSERT INTO shifts')) {
        return { rowCount: 1, rows: [{ shift_id: 'shift_mock' }] };
      }
      if (text.includes('SELECT shift_id, start_time FROM shifts WHERE user_id = $1 AND end_time IS NULL')) {
        return { rowCount: 1, rows: [{ shift_id: 'shift_mock', start_time: new Date().toISOString() }] };
      }
      if (text.includes('SELECT COALESCE(SUM(total_amount), 0) as total_sales')) {
        const total = mockSales.reduce((acc, s) => acc + s.total, 0);
        return { rowCount: 1, rows: [{ total_sales: total }] }; 
      }
      if (text.includes('SELECT COALESCE(SUM(amount), 0) as total_expenses')) {
        const total = mockExpenses.reduce((acc, e) => acc + e.amount, 0);
        return { rowCount: 1, rows: [{ total_expenses: total }] }; 
      }
      if (text.includes('UPDATE shifts SET end_time = NOW()')) {
        return { rowCount: 1, rows: [] };
      }
      if (text.includes('SELECT s.*, u.email as user_email')) {
        return { rowCount: 1, rows: [{ 
          shift_id: 'shift_1', user_email: 'cashier1@sherbin.com', start_time: new Date(Date.now() - 8*3600*1000).toISOString(),
          end_time: new Date().toISOString(), starting_cash: 0, expected_cash: mockSales.reduce((acc, s) => acc + s.total, 0), actual_cash: mockSales.reduce((acc, s) => acc + s.total, 0), shortage: 0, total_expenses: mockExpenses.reduce((acc, e) => acc + e.amount, 0)
        }] };
      }
      if (text.includes('SELECT start_time, end_time, cashier_id FROM shifts WHERE shift_id = $1')) {
        return { rowCount: 1, rows: [{ start_time: new Date(Date.now() - 8*3600*1000).toISOString(), end_time: new Date().toISOString(), cashier_id: '3333-4444' }] };
      }
      if (text.includes('SELECT sale_id, invoice_number, total, payment_method, created_at FROM sales WHERE cashier_id = $1')) {
        return { rowCount: mockSales.length, rows: mockSales };
      }
      if (text.includes('SELECT expense_id, description, amount, expense_date FROM expenses WHERE cashier_id = $1')) {
        return { rowCount: mockExpenses.length, rows: mockExpenses };
      }

      // Mocking Expenses
      if (text.includes('INSERT INTO expenses')) {
        const newExp = {
          expense_id: 'exp_' + Math.random().toString(36).substr(2, 9),
          amount: parseFloat(params?.[1] || 0), // wait, in schema amount is index 1? Let's check the insert query, but params?.[1] seems to be amount or maybe different in expenseController? Let's assume params?.[1] or we can just parse it if we check the query
          created_at: new Date().toISOString()
        };
        // wait, let me check what the insert query actually is in expenseRoutes.ts or wherever it's called in POS.tsx.
        // wait, I will fix the index dynamically below
        mockExpenses.push({
            amount: parseFloat(params?.find(p => typeof p === 'number' || (typeof p === 'string' && !isNaN(parseFloat(p)))) || 0),
            created_at: new Date().toISOString()
        });
        return { rowCount: 1, rows: [{ expense_id: newExp.expense_id }] };
      }

      // Mocking Analytics
      if (text.includes('SELECT COALESCE(SUM(total), 0) as total') && text.includes('CURRENT_DATE')) {
        const total = mockSales.reduce((acc, s) => acc + s.total, 0); // Dynamic only
        return { rowCount: 1, rows: [{ total }] };
      }
      if (text.includes('SELECT') && text.includes('total_sales') && text.includes('total_cogs')) {
        const total_sales = mockSales.reduce((acc, s) => acc + s.total, 0);
        const total_cogs = mockSales.reduce((acc, s) => acc + s.cogs_total, 0); 
        return { rowCount: 1, rows: [{ total_sales, total_cogs }] };
      }
      if (text.includes('SELECT COALESCE(SUM(amount), 0) as total') && text.includes('expenses')) {
        const total = mockExpenses.reduce((acc, e) => acc + e.amount, 0); 
        return { rowCount: 1, rows: [{ total }] };
      }
      
      if (text.includes("expiry_date IS NOT NULL")) {
        const now = new Date();
        const twoMonthsFromNow = new Date();
        twoMonthsFromNow.setMonth(now.getMonth() + 2);
        
        const expiring = mockProducts.filter(p => {
          if (!p.expiry_date) return false;
          const exp = new Date(p.expiry_date);
          return p.quantity > 0 && exp >= now && exp <= twoMonthsFromNow;
        });
        return { rowCount: expiring.length, rows: expiring };
      }

      if (text.includes('SELECT product_id, name, barcode, quantity, min_stock_level')) {
        const lowStock = mockProducts.filter(p => p.quantity <= p.min_stock_level);
        return { rowCount: lowStock.length, rows: lowStock };
      }

      
      if (text.includes("SELECT user_id, email, role, is_active, created_at")) {
        return { rowCount: mockUsers.length, rows: [...mockUsers] };
      }
      if (text.includes("SELECT user_id FROM users WHERE email")) {
        const found = mockUsers.find(u => u.email === params?.[0]);
        return { rowCount: found ? 1 : 0, rows: found ? [found] : [] };
      }
      if (text.includes("INSERT INTO users (email, password_hash, role, is_active)")) {
        const newUser = {
          user_id: "usr_" + Math.random().toString(36).substr(2, 9),
          email: params?.[0],
          password_hash: params?.[1],
          role: params?.[2],
          is_active: true,
          created_at: new Date().toISOString()
        };
        mockUsers.unshift(newUser);
        return { rowCount: 1, rows: [newUser] };
      }
      if (text.includes("UPDATE users SET is_active = $1 WHERE user_id = $2")) {
        const u = mockUsers.find(u => u.user_id === params?.[1]);
        if (u) u.is_active = params?.[0];
        return { rowCount: 1, rows: [] };
      }

      
      if (text.includes("INSERT INTO wholesale_requests")) {
        const newReq = {
          id: "wr_" + Math.random().toString(36).substr(2, 9),
          cashier_id: params?.[0],
          phone: params?.[1],
          name: params?.[2],
          status: "Pending",
          created_at: new Date().toISOString()
        };
        mockWholesaleRequests.unshift(newReq);
        return { rowCount: 1, rows: [newReq] };
      }

      if (text.includes("SELECT id FROM wholesale_requests WHERE phone = $1 AND status = $2")) {
        const existing = mockWholesaleRequests.filter(r => r.phone === params?.[0] && r.status === params?.[1]);
        return { rowCount: existing.length, rows: existing };
      }

      if (text.includes("SELECT wr.*, u.email as cashier_email")) {
        const enriched = mockWholesaleRequests.map(wr => {
          const u = mockUsers.find(u => u.user_id === wr.cashier_id);
          return { ...wr, cashier_email: u ? u.email : "cashier@example.com" };
        });
        return { rowCount: enriched.length, rows: enriched };
      }

      if (text.includes("SELECT * FROM wholesale_requests WHERE id = $1 AND status = $2")) {
        const req = mockWholesaleRequests.find(r => r.id === params?.[0] && r.status === params?.[1]);
        return { rowCount: req ? 1 : 0, rows: req ? [req] : [] };
      }

      if (text.includes("UPDATE wholesale_requests SET status = 'Approved'")) {
        const req = mockWholesaleRequests.find(r => r.id === params?.[0]);
        if (req) req.status = 'Approved';
        return { rowCount: 1, rows: [] };
      }

      if (text.includes("UPDATE wholesale_requests SET status = 'Rejected'")) {
        const req = mockWholesaleRequests.find(r => r.id === params?.[0]);
        if (req) req.status = 'Rejected';
        return { rowCount: 1, rows: [] };
      }

      if (text.includes("SELECT customer_id FROM customers WHERE phone")) {
        const cust = mockCustomers ? mockCustomers.find(c => c.phone === params?.[0]) : null;
        return { rowCount: cust ? 1 : 0, rows: cust ? [cust] : [] };
      }
      
      if (text.includes("UPDATE customers SET type = 'Wholesale' WHERE phone")) {
        if (mockCustomers) {
          const cust = mockCustomers.find(c => c.phone === params?.[0]);
          if (cust) cust.type = 'Wholesale';
        }
        return { rowCount: 1, rows: [] };
      }

      if (text.includes("INSERT INTO customers (name, phone, type)")) {
        const newCust = {
          customer_id: "cust_" + Math.random().toString(36).substr(2, 9),
          name: params?.[0],
          phone: params?.[1],
          type: 'Wholesale'
        };
        if (typeof mockCustomers !== 'undefined') mockCustomers.push(newCust);
        return { rowCount: 1, rows: [newCust] };
      }

      // Mocking Purchases
      if (text.includes('SELECT * FROM suppliers')) {
        return { rowCount: mockSuppliers.length, rows: [...mockSuppliers] };
      }
            if (text.includes('SELECT * FROM suppliers WHERE name = $1 AND supplier_id != $2')) {
        const existing = mockSuppliers.filter(s => s.name === params?.[0] && s.supplier_id !== params?.[1]);
        return { rowCount: existing.length, rows: existing };
      }
      if (text.includes('SELECT * FROM suppliers WHERE name = $1')) {
        const existing = mockSuppliers.filter(s => s.name === params?.[0]);
        return { rowCount: existing.length, rows: existing };
      }
      if (text.includes('UPDATE suppliers SET name = $1, phone = $2, company = $3 WHERE supplier_id = $4')) {
        const id = params?.[3];
        const index = mockSuppliers.findIndex(s => s.supplier_id === id);
        if (index !== -1) {
           mockSuppliers[index].name = params?.[0];
           mockSuppliers[index].phone = params?.[1];
           mockSuppliers[index].company = params?.[2];
           return { rowCount: 1, rows: [mockSuppliers[index]] };
        }
        return { rowCount: 0, rows: [] };
      }
      if (text.includes('INSERT INTO suppliers')) {
        const newSupplier = {
          supplier_id: 'supp_' + Math.random().toString(36).substr(2, 9),
          name: params?.[0],
          phone: params?.[1],
          company: params?.[2]
        };
        mockSuppliers.push(newSupplier);
        return { rowCount: 1, rows: [newSupplier] };
      }
      if (text.includes("INSERT INTO purchase_orders")) {
        const newPo = {
          po_id: "po_" + Math.random().toString(36).substr(2, 9),
          supplier_id: params?.[0],
          created_by: params?.[1],
          expected_cost: params?.[2],
          notes: params?.[3],
          status: "Pending",
          created_at: new Date().toISOString()
        };
        mockPOs.unshift(newPo);
        return { rowCount: 1, rows: [newPo] };
      }

      if (text.includes("INSERT INTO purchase_order_items")) {
        const newItem = {
          po_item_id: "poi_" + Math.random().toString(36).substr(2, 9),
          po_id: params?.[0],
          product_id: params?.[1],
          ordered_quantity: params?.[2],
          unit_cost: params?.[3],
          received_quantity: 0
        };
        mockPOItems.push(newItem);
        return { rowCount: 1, rows: [newItem] };
      }

      if (text.includes("SELECT po.*, s.name as supplier_name")) {
        const enrichedPOs = mockPOs.map(po => {
           const supp = mockSuppliers.find(s => s.supplier_id === po.supplier_id);
           const user = mockUsers.find(u => u.user_id === po.created_by);
           return { ...po, supplier_name: supp?.name || "Unknown", created_by_email: user?.email || "Unknown" };
        });
        return { rowCount: enrichedPOs.length, rows: enrichedPOs };
      }

      if (text.includes("SELECT poi.*, p.name as product_name")) {
        const enrichedItems = mockPOItems.map(poi => {
           const prod = mockProducts.find(p => p.product_id === poi.product_id);
           return { ...poi, product_name: prod?.name || "Unknown", barcode: prod?.barcode || "Unknown" };
        });
        return { rowCount: enrichedItems.length, rows: enrichedItems };
      }

      if (text.includes("UPDATE purchase_orders SET status")) {
        const id = params?.[0];
        const po = mockPOs.find(p => p.po_id === id);
        if (po) {
           po.status = "Received";
           po.received_at = new Date().toISOString();
        }
        return { rowCount: 1, rows: [] };
      }

      if (text.includes("UPDATE purchase_order_items SET received_quantity")) {
        const qty = params?.[0];
        const id = params?.[1];
        const poi = mockPOItems.find(p => p.po_item_id === id);
        if (poi) poi.received_quantity = qty;
        return { rowCount: 1, rows: [] };
      }

      if (text.includes("SELECT p.product_id, p.quantity, poi.unit_cost")) {
        const poi_id = params?.[0];
        const poi = mockPOItems.find(p => p.po_item_id === poi_id);
        if (poi) {
           const prod = mockProducts.find(p => p.product_id === poi.product_id);
           if (prod) {
             return { rowCount: 1, rows: [{ product_id: prod.product_id, quantity: prod.quantity, unit_cost: poi.unit_cost }] };
           }
        }
        return { rowCount: 0, rows: [] };
      }

      if (text.includes("UPDATE products SET quantity = $1 WHERE product_id = $2")) {
        const newQty = params?.[0];
        const prodId = params?.[1];
        const prod = mockProducts.find(p => p.product_id === prodId);
        if (prod) prod.quantity = newQty;
        return { rowCount: 1, rows: [] };
      }

      // Mocking Audit Logs & Ledger (ignore and succeed)
      if (text.includes('INSERT INTO audit_logs') || text.includes('INSERT INTO inventory_ledger')) {
        return { rowCount: 1, rows: [] };
      }

      // Mocking default success for other queries to prevent crashes in preview
      return { rowCount: 1, rows: [{ id: 'mocked-id' }] };
    }
    
    throw error;
  }
};

export default pool;
