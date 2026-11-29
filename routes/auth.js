const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");

const router = express.Router();

// the columns we send back, never password_hash
const USER_FIELDS = "id, username, email, first_name, last_name, created_at";

router.post("/register", async (req, res) => {
  const { username, email, password, first_name, last_name } = req.body;

  // all three are required, matching NewUser in openapi.yaml
  if (!username || !email || !password) {
    return res.status(400).json({ error: "Username, email, and password are required" });
  }

  // stop duplicates before hashing so we don't waste the work
  const existing = await db.query(
    "SELECT id FROM users WHERE username = $1 OR email = $2",
    [username, email]
  );
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: "Username or email already taken" });
  }

  // 10 salt rounds is the usual balance of safe and fast
  const passwordHash = await bcrypt.hash(password, 10);

  // RETURNING hands back the new row so we don't need a second query
  const { rows } = await db.query(
    `INSERT INTO users (username, email, password_hash, first_name, last_name)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${USER_FIELDS}`,
    [username, email, passwordHash, first_name, last_name]
  );

  res.status(201).json(rows[0]);
});

module.exports = router;