const { Pool, types } = require("pg");

// NUMERIC (type 1700) comes back as a string by default, so turn it into a number
types.setTypeParser(1700, (value) => parseFloat(value));

// pg reads PGHOST, PGUSER, PGPASSWORD and the rest from .env on its own
const pool = new Pool();

// every route runs sql through this one function
module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
