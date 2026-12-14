import { Client } from 'pg';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const BCRYPT_SALT_ROUNDS = 12;

async function seedUsers() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'pos_erp',
  });

  try {
    await client.connect();
    console.log("Connected to the database. Seeding users...");

    const usersToSeed = [
      { email: 'admin@sherbin.com', rawPassword: 'Admin@2026', role: 'Admin' },
      { email: 'cashier1@sherbin.com', rawPassword: 'Cashier#123', role: 'Cashier' },
      { email: 'viewer@sherbin.com', rawPassword: 'ViewOnly$99', role: 'Viewer' }
    ];

    for (const user of usersToSeed) {
      // Check if user already exists
      const checkRes = await client.query('SELECT user_id FROM users WHERE email = $1', [user.email]);
      if (checkRes.rowCount && checkRes.rowCount > 0) {
        console.log(`User ${user.email} already exists. Skipping...`);
        continue;
      }

      // Hash the password before inserting
      const hashedPassword = await bcrypt.hash(user.rawPassword, BCRYPT_SALT_ROUNDS);

      // Insert securely using parameterized queries
      const insertQuery = `
        INSERT INTO users (email, password_hash, role) 
        VALUES ($1, $2, $3)
        RETURNING user_id, email, role;
      `;
      const values = [user.email, hashedPassword, user.role];

      const res = await client.query(insertQuery, values);
      console.log(`Successfully seeded user: ${res.rows[0].email} with role ${res.rows[0].role}`);
    }

    console.log("Database seeding completed securely.");
  } catch (error) {
    console.error("Error seeding the database:", error);
  } finally {
    await client.end();
  }
}

// Execute the seed script
seedUsers();
