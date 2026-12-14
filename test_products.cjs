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

  const getOpts = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/products',
    method: 'GET',
    headers: { 'Authorization': 'Bearer ' + token }
  };
  
  const products = await new Promise((resolve) => {
    const req = http.request(getOpts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.end();
  });
  
  console.log("Products count:", products.length);
  const p1 = products.find(p => p.product_id === 'p1');
  console.log("Product p1 qty:", p1?.quantity); // Should be 150 - 10 = 140
};

runTest();
