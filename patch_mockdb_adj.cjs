const fs = require('fs');

let dbFile = 'db/index.ts';
let dbCode = fs.readFileSync(dbFile, 'utf8');

if (!dbCode.includes('mockAdjustments')) {
  dbCode = dbCode.replace(
    "let mockWholesaleRequests: any[] = [];",
    "let mockWholesaleRequests: any[] = [];\nlet mockAdjustments: any[] = [];"
  );
  
  const mockAdjustmentLogic = `
      // Inventory Adjustments (Spoilage)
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
  `;
  
  dbCode = dbCode.replace(
    "// Mocking Shifts",
    mockAdjustmentLogic + "\n      // Mocking Shifts"
  );
  fs.writeFileSync(dbFile, dbCode);
}
