const express = require("express");
const db = require("../db");
const { getOrderWithItems } = require("../db/orders");

const router = express.Router();

// builds the full cart the contract describes: items, line totals, and a total
async function getCartWithItems(cart) {
  const { rows: items } = await db.query(
    `SELECT ci.product_id, p.name, p.price, ci.quantity, p.price * ci.quantity AS line_total
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.cart_id = $1
     ORDER BY p.name`,
    [cart.id],
  );
  // round to cents so adding prices doesn't leave tiny decimal leftovers
  const total =
    Math.round(items.reduce((sum, item) => sum + item.line_total, 0) * 100) /
    100;
  return { id: cart.id, user_id: cart.user_id, items, total };
}

// POST /cart: one cart per user, so hand back the existing one if it's there
router.post("/", async (req, res) => {
  const existing = await db.query("SELECT * FROM carts WHERE user_id = $1", [
    req.user.id,
  ]);
  if (existing.rows.length > 0) {
    return res.status(200).json(await getCartWithItems(existing.rows[0]));
  }

  const { rows } = await db.query(
    "INSERT INTO carts (user_id) VALUES ($1) RETURNING *",
    [req.user.id],
  );
  res.status(201).json(await getCartWithItems(rows[0]));
});

// runs before any :cartId route: the cart has to exist and belong to you
router.param("cartId", async (req, res, next, cartId) => {
  try {
    if (!/^\d+$/.test(cartId)) {
      return res.status(404).json({ error: "Cart not found" });
    }
    const { rows } = await db.query("SELECT * FROM carts WHERE id = $1", [
      cartId,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Cart not found" });
    }
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: "Not your cart" });
    }
    // save it so the route below doesn't have to look it up again
    req.cart = rows[0];
    next();
  } catch (err) {
    next(err);
  }
});

// GET /cart/1
router.get("/:cartId", async (req, res) => {
  res.json(await getCartWithItems(req.cart));
});

// POST /cart/1 with { productId, quantity }
router.post("/:cartId", async (req, res) => {
  const { productId, quantity } = req.body;

  // both have to be whole numbers, and quantity at least 1
  if (
    !Number.isInteger(productId) ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    return res
      .status(400)
      .json({ error: "productId and a quantity of at least 1 are required" });
  }

  const product = await db.query(
    "SELECT id, stock FROM products WHERE id = $1",
    [productId],
  );
  if (product.rows.length === 0) {
    return res.status(404).json({ error: "Product not found" });
  }

  // count what's already in the cart so the total can't go over stock
  const inCart = await db.query(
    "SELECT quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2",
    [req.cart.id, productId],
  );
  const alreadyInCart = inCart.rows.length > 0 ? inCart.rows[0].quantity : 0;
  if (alreadyInCart + quantity > product.rows[0].stock) {
    return res.status(409).json({ error: "Not enough stock" });
  }

  // adding the same product again bumps the quantity instead of making a second row
  await db.query(
    `INSERT INTO cart_items (cart_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (cart_id, product_id)
     DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
    [req.cart.id, productId, quantity],
  );

  res.json(await getCartWithItems(req.cart));
});

// POST /cart/1/checkout: every step succeeds together or none of them happen
router.post("/:cartId/checkout", async (req, res) => {
  // a transaction needs one connection for all its queries, not the shared pool
  const client = await db.pool.connect();

  try {
    await client.query("BEGIN");

    // FOR UPDATE locks these product rows until we finish, so two checkouts can't sell the same stock
    const { rows: items } = await client.query(
      `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = $1
       FOR UPDATE OF p`,
      [req.cart.id],
    );

    if (items.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Cart is empty" });
    }

    // stock may have dropped since the item went into the cart
    const shortItem = items.find((item) => item.quantity > item.stock);
    if (shortItem) {
      await client.query("ROLLBACK");
      return res
        .status(409)
        .json({ error: `Not enough stock for ${shortItem.name}` });
    }

    const total =
      Math.round(
        items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100,
      ) / 100;

    const { rows } = await client.query(
      "INSERT INTO orders (user_id, total) VALUES ($1, $2) RETURNING *",
      [req.user.id, total],
    );
    const order = rows[0];

    // copy the cart into the order, saving today's price with each item
    await client.query(
      `INSERT INTO order_items (order_id, product_id, quantity, price)
       SELECT $1, ci.product_id, ci.quantity, p.price
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = $2`,
      [order.id, req.cart.id],
    );

    // take the sold quantities off the shelf
    await client.query(
      `UPDATE products p
       SET stock = p.stock - ci.quantity
       FROM cart_items ci
       WHERE ci.product_id = p.id AND ci.cart_id = $1`,
      [req.cart.id],
    );

    // empty the cart, but keep the cart itself for next time
    await client.query("DELETE FROM cart_items WHERE cart_id = $1", [
      req.cart.id,
    ]);

    await client.query("COMMIT");
    res.status(201).json(await getOrderWithItems(order));
  } catch (err) {
    // anything failed, so undo every step above
    await client.query("ROLLBACK");
    throw err;
  } finally {
    // always hand the connection back to the pool
    client.release();
  }
});

module.exports = router;
