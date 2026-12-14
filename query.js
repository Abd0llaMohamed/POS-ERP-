const { query } = require('./dist/db/index.js');
async function run() {
  const res = await query('SELECT * FROM suppliers');
  console.log(res.rows);
}
run();
