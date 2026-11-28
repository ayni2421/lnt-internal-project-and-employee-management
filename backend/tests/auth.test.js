const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const jwt = require("jsonwebtoken");

const {
  connectTestDb,
  disconnectTestDb,
  seedTeam,
  makeUser,
  bearer,
  PASSWORD,
} = require("./helpers/testSetup");
const app = require("../src/app");
const User = require("../src/models/User");

let team;

before(async () => {
  await connectTestDb("auth");
  team = await seedTeam();
});

after(disconnectTestDb);

test("login returns a token and the user without the password hash", async () => {
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: team.employee.email, password: PASSWORD });

  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.success, true);
  assert.ok(res.body.token);
  assert.equal(res.body.user.role, "Employee");
  assert.equal(res.body.user.password, undefined);
});

test("login normalizes the email case", async () => {
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: "EMPLOYEE@TEST.LOCAL", password: PASSWORD });

  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.ok(res.body.token);
});

test("login rejects a wrong password", async () => {
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: team.employee.email, password: "wrong-password" });

  assert.equal(res.status, 401);
  assert.equal(res.body.token, undefined);
});

test("login rejects an unknown email with the same message (no enumeration)", async () => {
  const unknown = await request(app)
    .post("/api/auth/login")
    .send({ email: "nobody@test.local", password: PASSWORD });
  const wrongPassword = await request(app)
    .post("/api/auth/login")
    .send({ email: team.employee.email, password: "wrong-password" });

  assert.equal(unknown.status, 401);
  assert.equal(unknown.body.message, wrongPassword.body.message);
});

test("login requires email and password", async () => {
  const res = await request(app).post("/api/auth/login").send({ email: team.employee.email });
  assert.equal(res.status, 400);
});

test("login rejects a deactivated account", async () => {
  const inactive = await makeUser({
    name: "Inactive User",
    email: "inactive@test.local",
    role: "Employee",
    isActive: false,
  });

  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: inactive.email, password: PASSWORD });

  assert.equal(res.status, 401);
  assert.match(res.body.message, /deactivated/i);
});

test("protected routes require a valid bearer token", async () => {
  const missing = await request(app).get("/api/auth/profile");
  assert.equal(missing.status, 401);

  const malformed = await request(app)
    .get("/api/auth/profile")
    .set("Authorization", "Bearer not-a-real-token");
  assert.equal(malformed.status, 401);

  const ok = await request(app).get("/api/auth/profile").set(bearer(team.manager));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.email, team.manager.email);
  assert.equal(ok.body.user.password, undefined);
});

test("a token signed with a different secret is rejected", async () => {
  const forged = jwt.sign(
    { id: team.admin._id, email: team.admin.email, role: "Admin" },
    "some-other-secret",
  );

  const res = await request(app).get("/api/auth/profile").set(bearer(forged));
  assert.equal(res.status, 401);
});

test("change-password requires authentication", async () => {
  const res = await request(app)
    .post("/api/auth/change-password")
    .send({ currentPassword: PASSWORD, newPassword: "whatever123" });

  assert.equal(res.status, 401);
});

test("change-password rejects a wrong current password", async () => {
  const res = await request(app)
    .post("/api/auth/change-password")
    .set(bearer(team.employee))
    .send({ currentPassword: "not-my-password", newPassword: "whatever123" });

  assert.equal(res.status, 401);
});

test("change-password rejects a short new password", async () => {
  const res = await request(app)
    .post("/api/auth/change-password")
    .set(bearer(team.employee))
    .send({ currentPassword: PASSWORD, newPassword: "123" });

  assert.equal(res.status, 400);
});

test("change-password updates the password, clears the flag and returns a fresh token", async () => {
  const res = await request(app)
    .post("/api/auth/change-password")
    .set(bearer(team.intern))
    .send({ currentPassword: PASSWORD, newPassword: "brandNewPass1" });

  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.ok(res.body.token);
  assert.equal(res.body.user.mustChangePassword, false);

  const oldLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: team.intern.email, password: PASSWORD });
  assert.equal(oldLogin.status, 401);

  const newLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: team.intern.email, password: "brandNewPass1" });
  assert.equal(newLogin.status, 200);

  // The returned token still authenticates after the password change.
  const withNewToken = await request(app)
    .get("/api/auth/profile")
    .set(bearer(res.body.token));
  assert.equal(withNewToken.status, 200);
});

test("register is closed to employee and intern accounts", async () => {
  const res = await request(app)
    .post("/api/auth/register")
    .set(bearer(team.employee))
    .send({ name: "Sneaky", email: "sneaky@test.local", password: PASSWORD, role: "Admin" });

  assert.equal(res.status, 403);
});

test("a manager can create an Intern/Employee account", async () => {
  const res = await request(app)
    .post("/api/auth/register")
    .set(bearer(team.manager))
    .send({
      name: "New Intern",
      email: "new.intern@test.local",
      password: PASSWORD,
      role: "Intern",
    });

  assert.equal(res.status, 201, JSON.stringify(res.body));
  assert.equal(res.body.user.role, "Intern");
  assert.equal(res.body.user.password, undefined);

  const created = await User.findOne({ email: "new.intern@test.local" });
  assert.ok(created);
  assert.equal(created.mustChangePassword, false);
});

test("a manager cannot register an Admin or Manager (privilege escalation)", async () => {
  for (const role of ["Admin", "Manager"]) {
    const res = await request(app)
      .post("/api/auth/register")
      .set(bearer(team.manager))
      .send({ name: "Escalation", email: `escalate.${role}@test.local`, password: PASSWORD, role });

    assert.equal(res.status, 403, `${role}: ${JSON.stringify(res.body)}`);
  }

  assert.equal(await User.countDocuments({ email: /escalate\./ }), 0);
});

test("an admin can register a Manager and duplicate emails are rejected", async () => {
  const created = await request(app)
    .post("/api/auth/register")
    .set(bearer(team.admin))
    .send({
      name: "New Manager",
      email: "new.manager@test.local",
      password: PASSWORD,
      role: "Manager",
    });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.user.role, "Manager");

  const duplicate = await request(app)
    .post("/api/auth/register")
    .set(bearer(team.admin))
    .send({
      name: "Duplicate",
      email: "new.manager@test.local",
      password: PASSWORD,
      role: "Employee",
    });
  assert.equal(duplicate.status, 400);
});

test("only admins can list users through /api/auth/users", async () => {
  const asManager = await request(app)
    .get("/api/auth/users")
    .set(bearer(team.manager));
  assert.equal(asManager.status, 403);

  const asAdmin = await request(app).get("/api/auth/users").set(bearer(team.admin));
  assert.equal(asAdmin.status, 200);
  assert.ok(Array.isArray(asAdmin.body.users));
  assert.ok(asAdmin.body.users.length >= 6);
  assert.ok(asAdmin.body.users.every((user) => user.password === undefined));
});

test("reset-password does not reveal whether an account exists", async () => {
  const unknown = await request(app)
    .post("/api/auth/reset-password")
    .send({ email: "nobody@test.local" });
  const existing = await request(app)
    .post("/api/auth/reset-password")
    .send({ email: team.outsider.email });

  assert.equal(unknown.status, 200);
  assert.equal(existing.status, 200);
  assert.equal(unknown.body.message, existing.body.message);
  assert.equal(existing.body.temporaryPassword, undefined);
  assert.equal(existing.body.password, undefined);

  const updated = await User.findById(team.outsider._id);
  assert.equal(updated.mustChangePassword, true);
});

test("reset-password requires an email", async () => {
  const res = await request(app).post("/api/auth/reset-password").send({});
  assert.equal(res.status, 400);
});
