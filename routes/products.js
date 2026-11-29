const express = require("express");
const db = require("../db");

const router = express.Router();

// shared by both routes, joins in the category name
const PRODUCT_SELECT = `
  SELECT p.id, p.name, p.description, p.price, p.stock, p.category_id, c.name AS category
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
`;

// GET /products and GET /products?category=1
router.get("/", async (req, res) => {
  const { category } = req.query;

  if (category === undefined) {
    const { rows } = await db.query(`${PRODUCT_SELECT} ORDER BY p.id`);
    return res.json(rows);
  }

  // only plain digits, so things like 1.0 or an empty value get rejected
  if (!/^\d+$/.test(category)) {
    return res.status(400).json({ error: "category must be a number" });
  }

  const { rows } = await db.query(
    `${PRODUCT_SELECT} WHERE p.category_id = $1 ORDER BY p.id`,
    [category],
  );
  res.json(rows);
});

// GET /products/3
router.get("/:productId", async (req, res) => {
  const { productId } = req.params;

  // a non-number id can't match anything, so treat it as not found
  if (!/^\d+$/.test(productId)) {
    return res.status(404).json({ error: "Product not found" });
  }

  const { rows } = await db.query(`${PRODUCT_SELECT} WHERE p.id = $1`, [
    productId,
  ]);
  if (rows.length === 0) {
    return res.status(404).json({ error: "Product not found" });
  }
  res.json(rows[0]);
});

module.exports = router;
