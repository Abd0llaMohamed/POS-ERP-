const http = require('http');

const runTest = async () => {
  const loginData = JSON.stringify({ email: 'admin@sherbin.com', password: 'Admin@2026' });
  const loginOpts = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': loginData.length }
  };
  
  const token = await new Promise((resolve) => {
    const req = http.request(loginOpts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data).token));
    });
    req.write(loginData);
    req.end();
  });

  const getProductsOpts = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/products',
    method: 'GET',
    headers: { 'Authorization': 'Bearer ' + token }
  };
  
  const products = await new Promise((resolve) => {
    const req = http.request(getProductsOpts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.end();
  });
  
  const p1 = products[0];
  console.log("Using product:", p1.product_id, "Qty:", p1.quantity);

  const adjData = JSON.stringify({ product_id: p1.product_id, quantity: 1, store: 'Main', reason: 'Test' });
  const createOpts = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/adjustments',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(adjData), 'Authorization': 'Bearer ' + token }
  };
  
  const created = await new Promise((resolve) => {
    const req = http.request(createOpts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.write(adjData);
    req.end();
  });
  
  console.log("Created adj:", created);
  const adjId = created.data.id;

  const approveOpts = {
    hostname: 'localhost',
    port: 3000,
    path: `/api/adjustments/${adjId}/approve`,
    method: 'PUT',
    headers: { 'Authorization': 'Bearer ' + token }
  };
  
  const approved = await new Promise((resolve) => {
    const req = http.request(approveOpts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
         console.log('Approve Status:', res.statusCode);
         resolve(data);
      });
    });
    req.end();
  });
  
  console.log("Approved Response:", approved);
};

runTest().catch(console.error);
