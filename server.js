require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT) || 8080;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const dbHost = process.env.DB_HOST || "127.0.0.1";
const isLocalDb = ["127.0.0.1", "localhost", "::1"].includes(dbHost);
const isRds = dbHost.endsWith(".rds.amazonaws.com");

const dbConfig = {
  // RDS: encrypted, verified connection. Local MySQL: allow the password key exchange.
  ...(isRds && { ssl: "Amazon RDS" }),
  ...(isLocalDb && { allowPublicKeyRetrieval: true }),
  host: dbHost,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "minimart",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

async function initializeDatabase() {
  const connection = await pool.getConnection();
  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        description VARCHAR(500) NOT NULL,
        category VARCHAR(60) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        image_url VARCHAR(500) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_name VARCHAR(120) NOT NULL,
        customer_email VARCHAR(190) NOT NULL,
        total_amount DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NOT NULL,
        product_name VARCHAR(120) NOT NULL,
        quantity INT NOT NULL,
        unit_price DECIMAL(10,2) NOT NULL,
        CONSTRAINT fk_order_items_order
          FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_order_items_product
          FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);

    const [rows] = await connection.query("SELECT COUNT(*) AS count FROM products");
    if (Number(rows[0].count) === 0) {
      const demoProducts = [
        ["Everyday Backpack", "A lightweight everyday backpack with plenty of room for your essentials.", "Accessories", 39.99, "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&q=85"],
        ["Classic Sneakers", "Comfortable low-top sneakers designed for all-day wear.", "Footwear", 64.50, "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&q=85"],
        ["Minimal Watch", "A clean, timeless watch that works with every outfit.", "Accessories", 89.00, "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=85"],
        ["Wireless Headphones", "Enjoy your favourite music with rich, balanced sound.", "Electronics", 74.99, "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&q=85"],
        ["Travel Bottle", "A reusable insulated bottle for your daily commute and trips.", "Lifestyle", 24.00, "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=900&q=85"],
        ["Canvas Tote", "A simple, durable tote bag for everyday essentials.", "Accessories", 18.50, "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=900&q=85"]
      ];
      await connection.query(
        "INSERT INTO products (name, description, category, price, image_url) VALUES ?",
        [demoProducts]
      );
    }
  } finally {
    connection.release();
  }
}

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", app: "MiniMart" });
});

app.get("/api/products", async (_req, res) => {
  try {
    const [products] = await pool.query(
      "SELECT id, name, description, category, price, image_url FROM products ORDER BY id"
    );
    res.json(products);
  } catch (error) {
    console.error("Products query failed:", error.message);
    res.status(500).json({ error: "Could not load products. Check database configuration." });
  }
});

app.post("/api/orders", async (req, res) => {
  const { customerName, customerEmail, items } = req.body || {};

  if (!customerName || !customerEmail || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Enter your name, email and add at least one item." });
  }

  const normalizedItems = items.map((item) => ({
    productId: Number(item.productId),
    quantity: Number(item.quantity)
  }));

  if (normalizedItems.some((item) =>
    !Number.isInteger(item.productId) || item.productId < 1 ||
    !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20
  )) {
    return res.status(400).json({ error: "One or more cart items are invalid." });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const ids = normalizedItems.map((item) => item.productId);
    const placeholders = ids.map(() => "?").join(",");
    const [products] = await connection.query(
      `SELECT id, name, price FROM products WHERE id IN (${placeholders})`,
      ids
    );

    if (products.length !== new Set(ids).size) {
      await connection.rollback();
      return res.status(400).json({ error: "A product in your cart is no longer available." });
    }

    const productMap = new Map(products.map((product) => [Number(product.id), product]));
    let total = 0;
    const orderLines = normalizedItems.map((item) => {
      const product = productMap.get(item.productId);
      const unitPrice = Number(product.price);
      total += unitPrice * item.quantity;
      return [item.productId, product.name, item.quantity, unitPrice];
    });

    const [orderResult] = await connection.query(
      "INSERT INTO orders (customer_name, customer_email, total_amount) VALUES (?, ?, ?)",
      [String(customerName).trim().slice(0, 120), String(customerEmail).trim().slice(0, 190), total]
    );

    const orderId = orderResult.insertId;
    const itemRows = orderLines.map((line) => [orderId, ...line]);
    await connection.query(
      "INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price) VALUES ?",
      [itemRows]
    );

    await connection.commit();
    res.status(201).json({ message: "Order placed successfully!", orderId, total: total.toFixed(2) });
  } catch (error) {
    await connection.rollback();
    console.error("Order creation failed:", error.message);
    res.status(500).json({ error: "Could not place your order. Please try again." });
  } finally {
    connection.release();
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

async function start() {
  try {
    await initializeDatabase();
    console.log("Database is ready.");
  } catch (error) {
    console.error("Database initialization failed:", error.message);
    console.error("Check DB_HOST, DB_USER, DB_PASSWORD and DB_NAME.");
    process.exit(1);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MiniMart is running on port ${PORT}`);
  });
}

start();
