const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const {
  connectTestDb,
  disconnectTestDb,
  seedTeam,
  makeUser,
  bearer,
  PASSWORD,
} = require("./helpers/testSetup");
const app = require("../src/app");
const Project = require("../src/models/Project");
const Task = require("../src/models/task");
const User = require("../src/models/User");

let team;
let project;
let toggleTarget;
let promotable;

before(async () => {
  await connectTestDb("access");
  team = await seedTeam();

  project = await Project.create({
    title: "Alpha Project",
    description: "Managed by Mona",
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdBy: team.manager._id,
    managerId: team.manager._id,
    members: [team.employee._id],
  });

  // Exists only to prove the manager/admin dashboard counts are scoped.
  await Project.create({
    title: "Beta Project",
    description: "Managed by Omar",
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdBy: team.otherManager._id,
    managerId: team.otherManager._id,
    members: [team.employee._id],
  });

  await Task.create({
    title: "Alpha Task",
    description: "Assigned to Eli",
    project: project._id,
    assignedTo: team.employee._id,
    createdBy: team.manager._id,
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  toggleTarget = await makeUser({
    name: "Toggle Target",
    email: "toggle@test.local",
    role: "Employee",
  });

  promotable = await makeUser({
    name: "Promotable",
    email: "promotable@test.local",
    role: "Employee",
  });
});

after(disconnectTestDb);

test("user administration is restricted to manager/admin", async () => {
  const asEmployee = await request(app).get("/api/users").set(bearer(team.employee));
  assert.equal(asEmployee.status, 403);

  const asIntern = await request(app).get("/api/users").set(bearer(team.intern));
  assert.equal(asIntern.status, 403);

  const asManager = await request(app).get("/api/users").set(bearer(team.manager));
  assert.equal(asManager.status, 200, JSON.stringify(asManager.body));
  assert.ok(asManager.body.users.length >= 6);
  assert.ok(asManager.body.users.every((user) => user.password === undefined));

  const asAdmin = await request(app).get("/api/users").set(bearer(team.admin));
  assert.equal(asAdmin.status, 200);
});

test("employees cannot create users; managers cannot create Admins", async () => {
  const asEmployee = await request(app)
    .post("/api/users")
    .set(bearer(team.employee))
    .send({ name: "X", email: "x1@test.local", password: PASSWORD, role: "Employee" });
  assert.equal(asEmployee.status, 403);

  const asManagerAdmin = await request(app)
    .post("/api/users")
    .set(bearer(team.manager))
    .send({ name: "X", email: "x2@test.local", password: PASSWORD, role: "Admin" });
  assert.equal(asManagerAdmin.status, 403);

  const asManagerEmployee = await request(app)
    .post("/api/users")
    .set(bearer(team.manager))
    .send({ name: "X", email: "x3@test.local", password: PASSWORD, role: "Employee" });
  assert.equal(asManagerEmployee.status, 201, JSON.stringify(asManagerEmployee.body));
});

test("managers cannot edit Admin or Manager accounts", async () => {
  const editAdmin = await request(app)
    .put(`/api/users/${team.admin._id}`)
    .set(bearer(team.manager))
    .send({ name: "Hijacked Admin", email: "hijack@test.local" });
  assert.equal(editAdmin.status, 403);

  const editManager = await request(app)
    .put(`/api/users/${team.otherManager._id}`)
    .set(bearer(team.manager))
    .send({ isActive: false });
  assert.equal(editManager.status, 403);

  const admin = await User.findById(team.admin._id);
  assert.equal(admin.name, "Ada Admin");
  assert.equal(admin.email, "admin@test.local");
  assert.equal(admin.isActive, true);
});

test("managers cannot reset an Admin or Manager password", async () => {
  for (const target of [team.admin, team.otherManager]) {
    const res = await request(app)
      .post(`/api/users/${target._id}/reset-password`)
      .set(bearer(team.manager));
    assert.equal(res.status, 403, JSON.stringify(res.body));
    assert.equal(res.body.temporaryPassword, undefined);
  }

  // The admin can still log in with the original password.
  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: team.admin.email, password: PASSWORD });
  assert.equal(login.status, 200);
});

test("a manager cannot change the role of an account (only admins can)", async () => {
  const res = await request(app)
    .put(`/api/users/${promotable._id}`)
    .set(bearer(team.manager))
    .send({ role: "Admin" });

  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.user.role, "Employee");

  const stored = await User.findById(promotable._id);
  assert.equal(stored.role, "Employee");

  const asAdmin = await request(app)
    .put(`/api/users/${promotable._id}`)
    .set(bearer(team.admin))
    .send({ role: "Manager" });
  assert.equal(asAdmin.status, 200, JSON.stringify(asAdmin.body));
  assert.equal(asAdmin.body.user.role, "Manager");
});

test("invalid roles and duplicate emails are rejected on update", async () => {
  const invalidRole = await request(app)
    .put(`/api/users/${promotable._id}`)
    .set(bearer(team.admin))
    .send({ role: "Wizard" });
  assert.equal(invalidRole.status, 400);

  const duplicateEmail = await request(app)
    .put(`/api/users/${promotable._id}`)
    .set(bearer(team.admin))
    .send({ email: team.employee.email });
  assert.equal(duplicateEmail.status, 400);
});

test("project listing and creation are restricted by role", async () => {
  const listAsEmployee = await request(app)
    .get("/api/projects")
    .set(bearer(team.employee));
  assert.equal(listAsEmployee.status, 403);

  const createAsEmployee = await request(app)
    .post("/api/projects")
    .set(bearer(team.employee))
    .send({ title: "Nope", description: "Nope", deadline: "2030-01-01" });
  assert.equal(createAsEmployee.status, 403);
});

test("a project created without managerId is owned by its creator", async () => {
  const asManager = await request(app)
    .post("/api/projects")
    .set(bearer(team.manager))
    .send({
      title: "Manager Owned",
      description: "No explicit manager",
      deadline: "2030-01-01",
    });

  assert.equal(asManager.status, 201, JSON.stringify(asManager.body));
  assert.equal(asManager.body.project.managerId, team.manager._id.toString());

  const asAdmin = await request(app)
    .post("/api/projects")
    .set(bearer(team.admin))
    .send({
      title: "Admin Owned",
      description: "No explicit manager",
      deadline: "2030-01-01",
    });

  assert.equal(asAdmin.status, 201, JSON.stringify(asAdmin.body));
  assert.equal(asAdmin.body.project.managerId, team.admin._id.toString());
});

test("a project cannot be assigned to a non-manager", async () => {
  const res = await request(app)
    .post("/api/projects")
    .set(bearer(team.admin))
    .send({
      title: "Bad Manager",
      description: "Employee as manager",
      deadline: "2030-01-01",
      managerId: team.employee._id,
    });

  assert.equal(res.status, 400);
});

test("dashboard stats are filtered by role", async () => {
  const asEmployee = await request(app)
    .get("/api/dashboard/stats")
    .set(bearer(team.employee));
  assert.equal(asEmployee.status, 200, JSON.stringify(asEmployee.body));
  assert.equal(asEmployee.body.stats.totalProjects, 0);
  assert.equal(asEmployee.body.stats.totalTasks, 1);

  const asManager = await request(app)
    .get("/api/dashboard/stats")
    .set(bearer(team.manager));
  assert.equal(asManager.status, 200);
  // Only projects Mona created/is assigned to, not Omar's and not the admin's later ones
  assert.equal(asManager.body.stats.totalProjects, 2);
  assert.equal(asManager.body.stats.totalTasks, 1);

  const asAdmin = await request(app)
    .get("/api/dashboard/stats")
    .set(bearer(team.admin));
  assert.equal(asAdmin.status, 200);
  assert.ok(asAdmin.body.stats.totalProjects >= 4);
  assert.equal(asAdmin.body.stats.totalTasks, 1);
});

test("only admins can toggle account status, and deactivation blocks login", async () => {
  const asManager = await request(app)
    .patch(`/api/users/${toggleTarget._id}/toggle-status`)
    .set(bearer(team.manager));
  assert.equal(asManager.status, 403);

  const deactivate = await request(app)
    .patch(`/api/users/${toggleTarget._id}/toggle-status`)
    .set(bearer(team.admin));
  assert.equal(deactivate.status, 200, JSON.stringify(deactivate.body));
  assert.equal(deactivate.body.user.isActive, false);

  const blockedLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: toggleTarget.email, password: PASSWORD });
  assert.equal(blockedLogin.status, 401);

  const reactivate = await request(app)
    .patch(`/api/users/${toggleTarget._id}/toggle-status`)
    .set(bearer(team.admin));
  assert.equal(reactivate.status, 200);
  assert.equal(reactivate.body.user.isActive, true);

  const login = await request(app)
    .post("/api/auth/login")
    .send({ email: toggleTarget.email, password: PASSWORD });
  assert.equal(login.status, 200);
});

