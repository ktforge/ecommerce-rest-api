// loads the variables from .env into process.env
require("dotenv").config();


const authRouter = require("./routes/auth");
const express = require("express");
const db = require("./db");

const app = express();
// use the PORT from the environment if there is one, otherwise 3000
const PORT = process.env.PORT || 3000;

// lets routes read json request bodies
app.use(express.json());

// /register, and later /login and /logout
app.use(authRouter);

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