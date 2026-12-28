require("dotenv").config();
const connectDatabase = require("../config/db");
const Product = require("../models/Product");
const products = require("../data/products");

async function seedProducts() {
  await connectDatabase();
  const operations = products.map((product) => ({
    updateOne: {
      filter: { id: product.id },
      update: { $set: product, $unset: { name: "" } },
      upsert: true
    }
  }));
  await Product.bulkWrite(operations);
  console.log(`Seeded ${products.length} products`);
}

seedProducts()
  .catch((error) => {
    console.error("Product seeding failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = require("mongoose");
    await mongoose.disconnect();
  });
