// loads the variables from .env into process.env
require("dotenv").config();

const express = require("express");
const db = require("./db");

const app = express();
// use the PORT from the environment if there is one, otherwise 3000
const PORT = process.env.PORT || 3000;

// lets routes read json request bodies
app.use(express.json());

// quick check that the server is up
app.get("/", (req, res) => {
  res.send("E-commerce API is running");
});

// confirms the app can talk to postgres
app.get("/health", async (req, res) => {
  const { rows } = await db.query("SELECT COUNT(*) FROM products");
  res.json({ status: "ok", products: Number(rows[0].count) });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});