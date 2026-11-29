# E-Commerce REST API

The back end for an online store, built with Node.js, Express, and PostgreSQL. People can sign up, log in, browse products by category, build a cart, check out, and look up their past orders. It's the Portfolio Project from the back-end section of Codecademy's Full-Stack Engineer path.

There's no live site for this one. It runs locally, and the docs page at `/api-docs` lets you try every endpoint right from the browser.

![Swagger docs page for the API](docs/swagger-ui.png)

## How I built it

I planned it before writing any routes. First I designed the database as an ERD (7 tables, in `docs/diagrams`), then I wrote the whole API as an OpenAPI contract in `openapi.yaml`: every endpoint, what it takes in, and every response it can send back. After that, building each route meant matching the contract. Each feature got its own Git branch and was merged into `main` once it passed its tests.

The diagrams folder also has the request flow, the register and login flow, and the checkout flow.

## Built with

- Node.js and Express 5
- PostgreSQL with node-postgres (`pg`)
- Passport (local strategy) and express-session for login
- bcryptjs for password hashing
- Swagger UI serving `openapi.yaml`
- dotenv for config, curl and Swagger UI for testing

## Endpoints

Auth
- `POST /register` create an account
- `POST /login` log in and get a session cookie
- `POST /logout` end the session

Products (public)
- `GET /products` all products, or `?category=1` for one category
- `GET /products/{productId}` one product

Users (login required, and you can only see or change your own account)
- `GET /users`
- `GET /users/{userId}`
- `PUT /users/{userId}` update email, name, or password

Cart (login required)
- `POST /cart` create your cart, or get it back if you already have one
- `POST /cart/{cartId}` add a product
- `GET /cart/{cartId}` view items and the total
- `POST /cart/{cartId}/checkout` turn the cart into an order

Orders (login required)
- `GET /orders` your orders, newest first
- `GET /orders/{orderId}` one order with its items

## Running it locally

You'll need Node.js 18 or newer and PostgreSQL.

```
git clone https://github.com/ktforge/ecommerce-rest-api.git
cd ecommerce-rest-api
npm install
cp .env.example .env
```

Fill in your PostgreSQL password and a `SESSION_SECRET` in `.env`. You can make a secret with:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then create the database, load the tables and sample products, and start the server:

```
psql -U postgres -c "CREATE DATABASE ecommerce;"
psql -U postgres -d ecommerce -f db/schema.sql
psql -U postgres -d ecommerce -f db/seed.sql
npm run dev
```

Open http://localhost:3000/api-docs to explore everything. Here's a quick run with curl:

```
curl -X POST http://localhost:3000/register -H "Content-Type: application/json" -d '{"username":"ktforge","email":"devante@example.com","password":"supersecret123"}'
curl -c cookies.txt -X POST http://localhost:3000/login -H "Content-Type: application/json" -d '{"username":"ktforge","password":"supersecret123"}'
curl -b cookies.txt -X POST http://localhost:3000/cart
curl -b cookies.txt -X POST http://localhost:3000/cart/1 -H "Content-Type: application/json" -d '{"productId":1,"quantity":2}'
curl -b cookies.txt -X POST http://localhost:3000/cart/1/checkout
```

The checkout returns the new order:

```
{"id":1,"user_id":1,"total":99.98,"status":"pending","created_at":"...","items":[{"product_id":1,"name":"Wireless Earbuds","price":49.99,"quantity":2}]}
```

## Project structure

```
index.js              app setup, sessions, routers, docs, error handler
openapi.yaml          the API contract, also served at /api-docs
config/passport.js    login strategy and session handling
middleware/           requireLogin
routes/               auth, products, users, cart, orders
db/index.js           connection pool
db/orders.js          builds an order with its items
db/schema.sql         tables
db/seed.sql           sample categories and products
docs/                 project plan and diagrams
```

## What I learned

PostgreSQL's `NUMERIC` type comes back from node-postgres as a string, so prices showed up as `"49.99"` instead of `49.99`. One `types.setTypeParser` line in `db/index.js` fixed it for every price and total in the app.

My first id checks used `Number()`, which let values like `1.0` through. That passed my check but then broke the SQL query and returned a 500. I switched to a digits-only regex so bad ids get a clean 400 or 404.

Sessions are stored in memory, so every time `node --watch` restarted the server after a save, I was logged out and had to log in again before testing. A real deployment would store sessions in PostgreSQL instead.

Checkout runs as a single transaction. To prove the rollback works, I added keyboards to my cart, lowered the stock straight in psql, and tried to check out. The API refused with a 409 and no half-finished order was saved. `FOR UPDATE` also locks the product rows during checkout so two people can't buy the same last item.

`router.param` let me put each ownership check (your account, your cart, your order) in one place, and it returns 403 before looking anything up, so nobody can probe which ids exist.

Adding the same product to a cart twice uses `ON CONFLICT ... DO UPDATE`, which bumps the quantity instead of creating a duplicate row. Order items save the price paid at checkout, so old orders stay accurate if a price changes later.

## Future work

Admin routes for adding products, storing sessions in PostgreSQL, payments, and a front end, which is the next Codecademy portfolio project.

Built by DeVante Bush
