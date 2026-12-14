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

  const payload = JSON.stringify({
    items: [{ product_id: 'p1', quantity: 2, unit_price: 45 }],
    payment_method: 'cash',
    subtotal: 90,
    discount: 0,
    rounding: 0,
    total: 90
  });

  const saleOpts = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/sales',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token, 'Content-Length': payload.length }
  };
  
  const saleRes = await new Promise((resolve) => {
    const req = http.request(saleOpts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.write(payload);
    req.end();
  });
  
  console.log("Sale result:", saleRes);
};

runTest().catch(console.error);
