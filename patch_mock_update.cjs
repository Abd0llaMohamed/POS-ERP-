const fs = require('fs');
let file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

const oldUpdateMock = `mockProducts[index] = {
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
            updated_at: new Date().toISOString()
          };`;
          
const newUpdateMock = `mockProducts[index] = {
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
          };`;

content = content.replace(oldUpdateMock, newUpdateMock);
fs.writeFileSync(file, content);
