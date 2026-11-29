const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");

const router = express.Router();

// same safe columns as auth.js, never password_hash
const USER_FIELDS = "id, username, email, first_name, last_name, created_at";

// GET /users
router.get("/", async (req, res) => {
  const { rows } = await db.query(
    `SELECT ${USER_FIELDS} FROM users ORDER BY id`,
  );
  res.json(rows);
});

// runs before any route with :userId, so the checks live in one place
router.param("userId", (req, res, next, userId) => {
  if (!/^\d+$/.test(userId)) {
    return res.status(404).json({ error: "User not found" });
  }
  // checked before looking anything up, so nobody can probe which ids exist
  if (Number(userId) !== req.user.id) {
    return res
      .status(403)
      .json({ error: "You can only access your own account" });
  }
  next();
});

// GET /users/1
router.get("/:userId", async (req, res) => {
  const { rows } = await db.query(
    `SELECT ${USER_FIELDS} FROM users WHERE id = $1`,
    [req.params.userId],
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: "User not found" });
  }
  res.json(rows[0]);
});

// PUT /users/1, only the fields sent get changed
router.put("/:userId", async (req, res) => {
  const { email, first_name, last_name, password } = req.body;

  // only hash when a new password was sent
  const passwordHash = password ? await bcrypt.hash(password, 10) : null;

  try {
    // COALESCE keeps the old value whenever the new one is null
    const { rows } = await db.query(
      `UPDATE users SET
         email = COALESCE($1, email),
         first_name = COALESCE($2, first_name),
         last_name = COALESCE($3, last_name),
         password_hash = COALESCE($4, password_hash)
       WHERE id = $5
       RETURNING ${USER_FIELDS}`,
      [
        email ?? null,
        first_name ?? null,
        last_name ?? null,
        passwordHash,
        req.params.userId,
      ],
    );
    res.json(rows[0]);
  } catch (err) {
    // 23505 is postgres for "unique value already exists", here the email
    if (err.code === "23505") {
      return res.status(409).json({ error: "Email already taken" });
    }
    throw err;
  }
});

module.exports = router;
