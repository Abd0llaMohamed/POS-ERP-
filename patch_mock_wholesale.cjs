const fs = require('fs');
const file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

// Add the mock array
if (!content.includes('let mockWholesaleRequests')) {
  content = content.replace(
    "let mockExpenses: any[] = [];",
    "let mockExpenses: any[] = [];\nlet mockWholesaleRequests: any[] = [];"
  );
}

// Add the query handlers
const wholesaleQueryMock = `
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
`;

if (!content.includes('INSERT INTO wholesale_requests')) {
  content = content.replace(
    "// Mocking Purchases",
    wholesaleQueryMock + "\n      // Mocking Purchases"
  );
  fs.writeFileSync(file, content);
}
