sed -i '/if (text.includes('"'"'purchase_orders'"'"') || text.includes('"'"'purchase_order_items'"'"')) {/,/return { rowCount: 1, rows: \[\] };/c\
      if (text.includes("INSERT INTO purchase_orders")) {\
        const newPo = {\
          po_id: "po_" + Math.random().toString(36).substr(2, 9),\
          supplier_id: params?.[0],\
          created_by: params?.[1],\
          expected_cost: params?.[2],\
          notes: params?.[3],\
          status: "Pending",\
          created_at: new Date().toISOString()\
        };\
        mockPOs.unshift(newPo);\
        return { rowCount: 1, rows: [newPo] };\
      }\
\
      if (text.includes("INSERT INTO purchase_order_items")) {\
        const newItem = {\
          po_item_id: "poi_" + Math.random().toString(36).substr(2, 9),\
          po_id: params?.[0],\
          product_id: params?.[1],\
          ordered_quantity: params?.[2],\
          unit_cost: params?.[3],\
          received_quantity: 0\
        };\
        mockPOItems.push(newItem);\
        return { rowCount: 1, rows: [newItem] };\
      }\
\
      if (text.includes("SELECT po.*, s.name as supplier_name")) {\
        const enrichedPOs = mockPOs.map(po => {\
           const supp = mockSuppliers.find(s => s.supplier_id === po.supplier_id);\
           const user = mockUsers.find(u => u.user_id === po.created_by);\
           return { ...po, supplier_name: supp?.name || "Unknown", created_by_email: user?.email || "Unknown" };\
        });\
        return { rowCount: enrichedPOs.length, rows: enrichedPOs };\
      }\
\
      if (text.includes("SELECT poi.*, p.name as product_name")) {\
        const enrichedItems = mockPOItems.map(poi => {\
           const prod = mockProducts.find(p => p.product_id === poi.product_id);\
           return { ...poi, product_name: prod?.name || "Unknown", barcode: prod?.barcode || "Unknown" };\
        });\
        return { rowCount: enrichedItems.length, rows: enrichedItems };\
      }\
\
      if (text.includes("UPDATE purchase_orders SET status")) {\
        const id = params?.[0];\
        const po = mockPOs.find(p => p.po_id === id);\
        if (po) {\
           po.status = "Received";\
           po.received_at = new Date().toISOString();\
        }\
        return { rowCount: 1, rows: [] };\
      }\
\
      if (text.includes("UPDATE purchase_order_items SET received_quantity")) {\
        const qty = params?.[0];\
        const id = params?.[1];\
        const poi = mockPOItems.find(p => p.po_item_id === id);\
        if (poi) poi.received_quantity = qty;\
        return { rowCount: 1, rows: [] };\
      }\
\
      if (text.includes("SELECT p.product_id, p.quantity, poi.unit_cost")) {\
        const poi_id = params?.[0];\
        const poi = mockPOItems.find(p => p.po_item_id === poi_id);\
        if (poi) {\
           const prod = mockProducts.find(p => p.product_id === poi.product_id);\
           if (prod) {\
             return { rowCount: 1, rows: [{ product_id: prod.product_id, quantity: prod.quantity, unit_cost: poi.unit_cost }] };\
           }\
        }\
        return { rowCount: 0, rows: [] };\
      }\
\
      if (text.includes("UPDATE products SET quantity = $1 WHERE product_id = $2")) {\
        const newQty = params?.[0];\
        const prodId = params?.[1];\
        const prod = mockProducts.find(p => p.product_id === prodId);\
        if (prod) prod.quantity = newQty;\
        return { rowCount: 1, rows: [] };\
      }' db/index.ts
