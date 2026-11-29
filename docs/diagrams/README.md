# Diagrams

The blueprints for the API, drawn before building it.

| File | Shows |
|---|---|
| 01-erd | Database design: 7 tables, their columns, keys, and relationships |
| 02-request-flow | How a request travels from the client through Express and the routes to PostgreSQL and back |
| 03-auth-flow | Register and login steps, including the error responses |
| 04-checkout-flow | Shopping from browsing to checkout, and what happens inside the checkout transaction |

## Tables

- `users`: account details and a bcrypt password hash
- `categories`: product categories
- `products`: name, description, price, stock, and category
- `carts`: one cart per user
- `cart_items`: which products are in a cart and how many
- `orders`: a placed order with its total and status
- `order_items`: the products in an order and the price paid for each

## Colors

Accent #2563EB, Accent light #DBEAFE, Background #F6F7F8, Surface #FFFFFF, Border #D0D4D9, Text #1C1C1C, Muted #6B7280, Error #DC2626, Success #16A34A
