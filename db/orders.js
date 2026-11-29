const db = require("./index");

// the full order the contract describes, with the price each item was bought at
async function getOrderWithItems(order) {
  const { rows: items } = await db.query(
    `SELECT oi.product_id, p.name, oi.price, oi.quantity
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = $1
     ORDER BY p.name`,
    [order.id],
  );
  return { ...order, items };
}

module.exports = { getOrderWithItems };
