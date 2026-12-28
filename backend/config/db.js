const mongoose = require("mongoose");

const CONNECTION_OPTIONS = {
  serverSelectionTimeoutMS: 8000,
  connectTimeoutMS: 8000,
  socketTimeoutMS: 45000,
  maxPoolSize: 10,
  bufferCommands: false
};

// Cache connection state on globalThis so warm serverless containers reuse it.
const cache = globalThis.__dbsMongooseCache || {
  conn: null,
  promise: null,
  listenersAttached: false
};
globalThis.__dbsMongooseCache = cache;

mongoose.set("bufferCommands", false);

function attachConnectionListeners() {
  if (cache.listenersAttached) return;
  cache.listenersAttached = true;

  mongoose.connection.on("disconnected", () => {
    cache.conn = null;
    cache.promise = null;
  });

  mongoose.connection.on("error", (error) => {
    console.error("MongoDB connection error:", error.message);
  });
}

function getMongoUri() {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri === "your_mongodb_connection_string") {
    const error = new Error("Set a valid MONGODB_URI in backend/.env before starting the backend");
    error.statusCode = 503;
    throw error;
  }
  return uri;
}

async function connectDatabase() {
  attachConnectionListeners();

  // Reuse an established connection immediately.
  if (mongoose.connection.readyState === 1) {
    cache.conn = mongoose.connection;
    return mongoose.connection;
  }

  // Share the in-flight connection promise across concurrent cold-start requests.
  if (cache.promise) {
    return cache.promise;
  }

  // Wait if another caller already initiated a Mongoose connection.
  if (mongoose.connection.readyState === 2) {
    return mongoose.connection.asPromise();
  }

  const uri = getMongoUri();

  cache.promise = mongoose
    .connect(uri, CONNECTION_OPTIONS)
    .then((instance) => {
      cache.conn = instance.connection;
      console.log("MongoDB connected");
      return instance.connection;
    })
    .catch((error) => {
      cache.promise = null;
      cache.conn = null;
      throw error;
    });

  return cache.promise;
}

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = connectDatabase;
module.exports.isDatabaseConnected = isDatabaseConnected;
