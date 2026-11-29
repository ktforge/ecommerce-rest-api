const express = require("express");
const db = require("../db");
const { getOrderWithItems } = require("../db/orders");

const router = express.Router();

// GET /orders: just the summaries, newest first
router.get("/", async (req, res) => {
  const { rows } = await db.query(
    "SELECT id, total, status, created_at FROM orders WHERE user_id = $1 ORDER BY created_at DESC",
    [req.user.id],
  );
  res.json(rows);
});

// same pattern as carts: the order has to exist and be yours
router.param("orderId", async (req, res, next, orderId) => {
  try {
    if (!/^\d+$/.test(orderId)) {
      return res.status(404).json({ error: "Order not found" });
    }
    const { rows } = await db.query("SELECT * FROM orders WHERE id = $1", [
      orderId,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Order not found" });
    }
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: "Not your order" });
    }
    req.order = rows[0];
    next();
  } catch (err) {
    next(err);
  }
});

// GET /orders/1: the full order with its items
router.get("/:orderId", async (req, res) => {
  res.json(await getOrderWithItems(req.order));
});

module.exports = router;
