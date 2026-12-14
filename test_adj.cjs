const http = require('http');

const runTest = async () => {
  // 1. Get token by logging in as Admin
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
  
  console.log("Token:", token);

  // 2. Create adjustment
  const adjData = JSON.stringify({ product_id: 'p1', quantity: 10, store: 'Main', reason: 'Test' });
  const createOpts = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/adjustments',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': adjData.length, 'Authorization': 'Bearer ' + token }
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
  
  console.log("Created:", created);
  const adjId = created.data.id;

  // 3. Approve adjustment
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

runTest();
