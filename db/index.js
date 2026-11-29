const { Pool } = require("pg");


// pg reads PGHOST, PGUSER, PGPASSWORD and the rest from .env on its own
const pool = new Pool();

// every route runs sql through this one function
module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};