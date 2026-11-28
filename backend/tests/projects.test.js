const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const {
  connectTestDb,
  disconnectTestDb,
  seedTeam,
  bearer,
} = require("./helpers/testSetup");
const app = require("../src/app");
const Project = require("../src/models/Project");
const Task = require("../src/models/task");
const Comment = require("../src/models/comment");

let team;
let project;
let otherProject;

before(async () => {
  await connectTestDb("projects");
  team = await seedTeam();

  project = await Project.create({
    title: "Membership Project",
    description: "Mona's project",
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdBy: team.manager._id,
    managerId: team.manager._id,
    members: [team.employee._id],
  });

  otherProject = await Project.create({
    title: "Other Manager Project",
    description: "Omar's project",
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdBy: team.otherManager._id,
    managerId: team.otherManager._id,
    members: [team.intern._id],
  });
});

after(disconnectTestDb);

test("a project member can read the project", async () => {
  const res = await request(app)
    .get(`/api/projects/${project._id}`)
    .set(bearer(team.employee));

  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.project.title, "Membership Project");
  assert.ok(res.body.project.members.some((m) => m._id === team.employee._id.toString()));
});

test("a non-member employee is denied access to the project", async () => {
  const res = await request(app)
    .get(`/api/projects/${project._id}`)
    .set(bearer(team.outsider));

  assert.equal(res.status, 403);
  assert.match(res.body.message, /not part of this project/i);
});

test("a member of one project cannot read another project", async () => {
  const res = await request(app)
    .get(`/api/projects/${otherProject._id}`)
    .set(bearer(team.employee));

  assert.equal(res.status, 403);
});

test("the project manager and admins can read the project", async () => {
  const asManager = await request(app)
    .get(`/api/projects/${project._id}`)
    .set(bearer(team.manager));
  assert.equal(asManager.status, 200);

  const asAdmin = await request(app)
    .get(`/api/projects/${project._id}`)
    .set(bearer(team.admin));
  assert.equal(asAdmin.status, 200);
});

test("an unknown or malformed project id returns 404", async () => {
  const unknown = await request(app)
    .get("/api/projects/64b7f0000000000000000000")
    .set(bearer(team.admin));
  assert.equal(unknown.status, 404);

  const malformed = await request(app)
    .get("/api/projects/not-an-object-id")
    .set(bearer(team.admin));
  assert.equal(malformed.status, 404);
});

test("added members gain access to the project and to /assigned", async () => {
  const beforeAdd = await request(app)
    .get("/api/projects/assigned")
    .set(bearer(team.outsider));
  assert.equal(beforeAdd.status, 200);
  assert.equal(beforeAdd.body.projects.length, 0);

  const add = await request(app)
    .post(`/api/projects/${project._id}/members`)
    .set(bearer(team.manager))
    .send({ userId: team.outsider._id });

  assert.equal(add.status, 200, JSON.stringify(add.body));
  assert.ok(
    add.body.project.members.some(
      (memberId) => memberId.toString() === team.outsider._id.toString(),
    ),
  );

  const view = await request(app)
    .get(`/api/projects/${project._id}`)
    .set(bearer(team.outsider));
  assert.equal(view.status, 200);

  const assigned = await request(app)
    .get("/api/projects/assigned")
    .set(bearer(team.outsider));
  assert.equal(assigned.status, 200);
  assert.ok(
    assigned.body.projects.some((p) => p._id === project._id.toString()),
    "project should appear in the member's assigned projects",
  );
});

test("adding the same member twice is rejected (no duplicate membership)", async () => {
  const res = await request(app)
    .post(`/api/projects/${project._id}/members`)
    .set(bearer(team.manager))
    .send({ userId: team.outsider._id });

  assert.equal(res.status, 400, JSON.stringify(res.body));

  const stored = await Project.findById(project._id);
  const matches = stored.members.filter(
    (memberId) => memberId.toString() === team.outsider._id.toString(),
  );
  assert.equal(matches.length, 1);
});

test("adding an unknown user or omitting userId is rejected", async () => {
  const unknownUser = await request(app)
    .post(`/api/projects/${project._id}/members`)
    .set(bearer(team.manager))
    .send({ userId: "64b7f0000000000000000000" });
  assert.equal(unknownUser.status, 400);

  const missing = await request(app)
    .post(`/api/projects/${project._id}/members`)
    .set(bearer(team.manager))
    .send({});
  assert.equal(missing.status, 400);
});

test("employees cannot manage project members", async () => {
  const res = await request(app)
    .post(`/api/projects/${project._id}/members`)
    .set(bearer(team.employee))
    .send({ userId: team.outsider._id });

  assert.equal(res.status, 403);
});

test("assigned projects differ per role", async () => {
  const asManager = await request(app)
    .get("/api/projects/assigned")
    .set(bearer(team.manager));
  assert.equal(asManager.status, 200);
  assert.ok(asManager.body.projects.some((p) => p._id === project._id.toString()));
  assert.ok(
    !asManager.body.projects.some((p) => p._id === otherProject._id.toString()),
    "a manager must not see another manager's project in /assigned",
  );

  const asEmployee = await request(app)
    .get("/api/projects/assigned")
    .set(bearer(team.employee));
  assert.equal(asEmployee.status, 200);
  assert.ok(asEmployee.body.projects.some((p) => p._id === project._id.toString()));
  assert.ok(!asEmployee.body.projects.some((p) => p._id === otherProject._id.toString()));
});

test("removing a member revokes access", async () => {
  const res = await request(app)
    .delete(`/api/projects/${project._id}/members/${team.outsider._id}`)
    .set(bearer(team.manager));
  assert.equal(res.status, 200, JSON.stringify(res.body));

  const view = await request(app)
    .get(`/api/projects/${project._id}`)
    .set(bearer(team.outsider));
  assert.equal(view.status, 403);
});

test("deleting a project removes its tasks and comments", async () => {
  const created = await request(app)
    .post("/api/projects")
    .set(bearer(team.manager))
    .send({
      title: "To Be Deleted",
      description: "Cleanup test",
      deadline: "2030-01-01",
    });
  assert.equal(created.status, 201);

  const projectId = created.body.project._id;
  const task = await Task.create({
    title: "Doomed task",
    description: "Should be removed with the project",
    project: projectId,
    assignedTo: team.employee._id,
    createdBy: team.manager._id,
    dueDate: new Date(Date.now() + 86400000),
  });
  await Comment.create({ task: task._id, user: team.employee._id, text: "doomed comment" });

  const asEmployee = await request(app)
    .delete(`/api/projects/${projectId}`)
    .set(bearer(team.employee));
  assert.equal(asEmployee.status, 403);

  const asManager = await request(app)
    .delete(`/api/projects/${projectId}`)
    .set(bearer(team.manager));
  assert.equal(asManager.status, 200, JSON.stringify(asManager.body));

  assert.equal(await Project.findById(projectId), null);
  assert.equal(await Task.countDocuments({ project: projectId }), 0);
  assert.equal(await Comment.countDocuments({ task: task._id }), 0);
});
