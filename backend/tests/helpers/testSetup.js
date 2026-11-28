const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../../src/models/User");

const JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-not-for-production";
process.env.JWT_SECRET = JWT_SECRET;

const PASSWORD = "test1234";
const BASE_URI = (
  process.env.TEST_MONGO_BASE || "mongodb://127.0.0.1:27017"
).replace(/\/+$/, "");

// Every suite gets its own database on the throwaway mongod instance.
const connectTestDb = async (suite) => {
  const uri = `${BASE_URI}/lnt-test-${suite}`;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.dropDatabase();
  return uri;
};

const disconnectTestDb = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
};

const makeUser = async ({
  name = "Test User",
  email,
  role = "Employee",
  isActive = true,
  mustChangePassword = false,
  password = PASSWORD,
} = {}) => {
  const hashedPassword = await bcrypt.hash(password, 4);
  return User.create({
    name,
    email,
    role,
    password: hashedPassword,
    isActive,
    mustChangePassword,
  });
};

const tokenFor = (user) =>
  jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: "1h" },
  );

const bearer = (userOrToken) => ({
  Authorization: `Bearer ${
    typeof userOrToken === "string" ? userOrToken : tokenFor(userOrToken)
  }`,
});

// One team used by most suites. `outsider` is never a member of any fixture project.
const seedTeam = async () => ({
  admin: await makeUser({
    name: "Ada Admin",
    email: "admin@test.local",
    role: "Admin",
  }),
  manager: await makeUser({
    name: "Mona Manager",
    email: "manager@test.local",
    role: "Manager",
  }),
  otherManager: await makeUser({
    name: "Omar Manager",
    email: "manager2@test.local",
    role: "Manager",
  }),
  employee: await makeUser({
    name: "Eli Employee",
    email: "employee@test.local",
    role: "Employee",
  }),
  intern: await makeUser({
    name: "Ines Intern",
    email: "intern@test.local",
    role: "Intern",
  }),
  outsider: await makeUser({
    name: "Otto Outsider",
    email: "outsider@test.local",
    role: "Employee",
  }),
});

module.exports = {
  PASSWORD,
  connectTestDb,
  disconnectTestDb,
  makeUser,
  seedTeam,
  tokenFor,
  bearer,
};
