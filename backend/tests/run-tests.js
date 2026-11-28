#!/usr/bin/env node
/**
 * Test runner for the backend.
 *
 * Starts a throwaway MongoDB instance (temp dbpath, random free port) so the
 * tests never touch the development database, then runs the node:test suites
 * one file at a time and shuts MongoDB down again.
 */
const { spawn, spawnSync } = require("node:child_process");
const net = require("node:net");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const getFreePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

const waitForPort = async (port, timeoutMs = 20000) => {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const connected = await new Promise((resolve) => {
      const socket = net.connect(port, "127.0.0.1");
      socket.once("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.once("error", () => {
        socket.destroy();
        resolve(false);
      });
      socket.setTimeout(500, () => {
        socket.destroy();
        resolve(false);
      });
    });

    if (connected) return true;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  return false;
};

const stopMongod = (mongod) =>
  new Promise((resolve) => {
    if (!mongod || mongod.exitCode !== null) return resolve();
    mongod.once("exit", resolve);
    mongod.kill("SIGTERM");
  });

async function main() {
  const testsDir = __dirname;
  const testFiles = fs
    .readdirSync(testsDir)
    .filter((file) => file.endsWith(".test.js"))
    .sort()
    .map((file) => path.join(testsDir, file));

  if (testFiles.length === 0) {
    console.error("No test files found in", testsDir);
    process.exit(1);
  }

  const mongodPath = process.env.MONGOD_PATH || "mongod";
  const probe = spawnSync(mongodPath, ["--version"], { stdio: "ignore" });
  if (probe.status !== 0) {
    console.error(
      `Could not run "${mongodPath}". Install MongoDB or set MONGOD_PATH to the mongod binary.`,
    );
    process.exit(1);
  }

  const port = await getFreePort();
  const dbPath = fs.mkdtempSync(path.join(os.tmpdir(), "lnt-test-mongo-"));
  const logPath = path.join(dbPath, "mongod.log");

  const mongod = spawn(
    mongodPath,
    [
      "--dbpath",
      dbPath,
      "--port",
      String(port),
      "--bind_ip",
      "127.0.0.1",
      "--logpath",
      logPath,
      "--quiet",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );

  let mongodError = "";
  mongod.stderr.on("data", (chunk) => {
    mongodError += chunk.toString();
  });
  mongod.on("error", (error) => {
    mongodError += error.message;
  });

  const ready = await waitForPort(port);
  if (!ready) {
    await stopMongod(mongod);
    console.error("MongoDB did not start in time.");
    if (mongodError) console.error(mongodError);
    if (fs.existsSync(logPath)) {
      console.error(fs.readFileSync(logPath, "utf8").split("\n").slice(-30).join("\n"));
    }
    fs.rmSync(dbPath, { recursive: true, force: true });
    process.exit(1);
  }

  const result = spawnSync(
    process.execPath,
    ["--test", "--test-concurrency=1", ...testFiles],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        NODE_ENV: "test",
        JWT_SECRET: process.env.JWT_SECRET || "test-jwt-secret-not-for-production",
        TEST_MONGO_BASE: `mongodb://127.0.0.1:${port}`,
      },
    },
  );

  await stopMongod(mongod);
  fs.rmSync(dbPath, { recursive: true, force: true });

  process.exit(result.status === null ? 1 : result.status);
}

main().catch(async (error) => {
  console.error(error);
  process.exit(1);
});
