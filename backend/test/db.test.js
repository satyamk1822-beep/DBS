const assert = require("node:assert/strict");
const { afterEach, beforeEach, test } = require("node:test");
const mongoose = require("mongoose");
const connectDatabase = require("../config/db");

const originalUri = process.env.MONGODB_URI;
const originalConnect = mongoose.connect;
const readyStateDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");

let mockReadyState = 0;

function setReadyState(state) {
  mockReadyState = state;
  Object.defineProperty(mongoose.connection, "readyState", {
    configurable: true,
    get: () => mockReadyState
  });
}

function resetCache() {
  globalThis.__dbsMongooseCache.conn = null;
  globalThis.__dbsMongooseCache.promise = null;
}

beforeEach(() => {
  resetCache();
  setReadyState(0);
  process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/dbs_test";
});

afterEach(() => {
  resetCache();
  mongoose.connect = originalConnect;
  if (readyStateDescriptor) {
    Object.defineProperty(mongoose.connection, "readyState", readyStateDescriptor);
  } else {
    delete mongoose.connection.readyState;
  }
  if (originalUri === undefined) delete process.env.MONGODB_URI;
  else process.env.MONGODB_URI = originalUri;
});

test("disables mongoose command buffering", () => {
  assert.equal(mongoose.get("bufferCommands"), false);
});

test("throws 503 error when MONGODB_URI is missing or placeholder", async () => {
  delete process.env.MONGODB_URI;
  await assert.rejects(() => connectDatabase(), (error) => {
    assert.equal(error.statusCode, 503);
    assert.match(error.message, /MONGODB_URI/);
    return true;
  });

  process.env.MONGODB_URI = "your_mongodb_connection_string";
  await assert.rejects(() => connectDatabase(), (error) => {
    assert.equal(error.statusCode, 503);
    return true;
  });
});

test("reuses an active connection without calling mongoose.connect", async () => {
  let connectCalls = 0;
  setReadyState(1);
  mongoose.connect = async () => {
    connectCalls += 1;
    return { connection: mongoose.connection };
  };

  const conn = await connectDatabase();
  assert.equal(conn, mongoose.connection);
  assert.equal(connectCalls, 0);
  assert.equal(connectDatabase.isDatabaseConnected(), true);
});

test("deduplicates concurrent cold-start connection attempts", async () => {
  let connectCalls = 0;
  let resolveConnect;
  mongoose.connect = (uri, options) => {
    connectCalls += 1;
    assert.equal(uri, "mongodb://127.0.0.1:27017/dbs_test");
    assert.equal(options.bufferCommands, false);
    assert.equal(options.maxPoolSize, 10);
    return new Promise((resolve) => {
      resolveConnect = () => {
        setReadyState(1);
        resolve({ connection: mongoose.connection });
      };
    });
  };

  const pending = Promise.all([connectDatabase(), connectDatabase(), connectDatabase()]);
  assert.equal(connectCalls, 1);
  resolveConnect();
  const results = await pending;
  assert.equal(results.length, 3);
  assert.equal(connectCalls, 1);
});

test("clears cached promise after a failed connect so subsequent requests retry", async () => {
  let connectCalls = 0;
  mongoose.connect = async () => {
    connectCalls += 1;
    if (connectCalls === 1) {
      throw new Error("Transient connection error");
    }
    setReadyState(1);
    return { connection: mongoose.connection };
  };

  await assert.rejects(() => connectDatabase(), /Transient connection error/);
  assert.equal(globalThis.__dbsMongooseCache.promise, null);

  await connectDatabase();
  assert.equal(connectCalls, 2);
  assert.equal(connectDatabase.isDatabaseConnected(), true);
});

test("clears cached connection state on disconnected event", async () => {
  let connectCalls = 0;
  mongoose.connect = async () => {
    connectCalls += 1;
    setReadyState(1);
    return { connection: mongoose.connection };
  };

  await connectDatabase();
  assert.equal(connectCalls, 1);

  setReadyState(0);
  mongoose.connection.emit("disconnected");
  assert.equal(globalThis.__dbsMongooseCache.conn, null);
  assert.equal(globalThis.__dbsMongooseCache.promise, null);

  await connectDatabase();
  assert.equal(connectCalls, 2);
});
