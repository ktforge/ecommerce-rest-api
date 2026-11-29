// loads the variables from .env into process.env
require("dotenv").config();

const express = require("express");
const session = require("express-session");

const db = require("./db");
const passport = require("./config/passport");
const authRouter = require("./routes/auth");
const productsRouter = require("./routes/products");
const usersRouter = require("./routes/users");
const requireLogin = require("./middleware/requireLogin");
const cartRouter = require("./routes/cart");
const ordersRouter = require("./routes/orders");

const app = express();
// use the PORT from the environment if there is one, otherwise 3000
const PORT = process.env.PORT || 3000;

// lets routes read json request bodies
app.use(express.json());

// sessions have to be set up before passport can use them
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 },
  })
);
app.use(passport.initialize());
app.use(passport.session());

// /register, /login, /logout
app.use(authRouter);

// browsing is public, no login needed
app.use("/products", productsRouter);

// every /users route needs a logged in session
app.use("/users", requireLogin, usersRouter);

// carts belong to a user, so login is required
app.use("/cart", requireLogin, cartRouter);

// orders belong to a user, so login is required
app.use("/orders", requireLogin, ordersRouter);

// quick check that the server is up
app.get("/", (req, res) => {
  res.send("E-commerce API is running");
});

// confirms the app can talk to postgres
app.get("/health", async (req, res) => {
  const { rows } = await db.query("SELECT COUNT(*) FROM products");
  res.json({ status: "ok", products: Number(rows[0].count) });
});

// any error a route throws ends up here instead of crashing the server
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});