// src/db/db.js
require('dotenv').config(); // load .env
const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DATABASE_USER,
  host: process.env.DATABASE_HOST,
  database: process.env.DATABASE_NAME,
  password: process.env.DATABASE_PASSWORD,
  port: process.env.DATABASE_PORT,
});

pool.connect()
  .then(() => console.log("✅ Postgres connected"))
  .catch(err => console.error("❌ Postgres connection error:", err));

module.exports = pool; // export pool directly
