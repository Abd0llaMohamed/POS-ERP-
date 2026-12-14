import pg from 'pg';
const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});
async function run() {
  const res = await pool.query("SELECT * FROM suppliers");
  console.log(res.rows);
  process.exit(0);
}
run();
