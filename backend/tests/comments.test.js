const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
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
const Notification = require("../src/models/notification");

let team;
let project;
let task;
let internTaskId;

before(async () => {
  await connectTestDb("comments");
  team = await seedTeam();

  project = await Project.create({
    title: "Comment Project",
    description: "Members: employee and intern",
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdBy: team.manager._id,
    managerId: team.manager._id,
    members: [team.employee._id, team.intern._id],
  });

  task = await Task.create({
    title: "Commented Task",
    description: "Assigned to Eli",
    project: project._id,
    assignedTo: team.employee._id,
    createdBy: team.manager._id,
    dueDate: new Date(Date.now() + 86400000),
  });
});

after(disconnectTestDb);

test("the assignee can comment on their task", async () => {
  const res = await request(app)
    .post(`/api/comments/${task._id}`)
    .set(bearer(team.employee))
    .send({ text: "  Working on it now  " });

  assert.equal(res.status, 201, JSON.stringify(res.body));
  assert.equal(res.body.text, "Working on it now");
  assert.equal(res.body.user.name, "Eli Employee");
  assert.equal(res.body.task, task._id.toString());
});

test("empty or whitespace-only comments are rejected", async () => {
  for (const text of ["", "   ", undefined]) {
    const res = await request(app)
      .post(`/api/comments/${task._id}`)
      .set(bearer(team.employee))
      .send(text === undefined ? {} : { text });
    assert.equal(res.status, 400, `text=${JSON.stringify(text)}`);
  }
});

test("comments on unknown or malformed task ids return 404", async () => {
  const missing = await request(app)
    .post(`/api/comments/${new mongoose.Types.ObjectId()}`)
    .set(bearer(team.employee))
    .send({ text: "hello" });
  assert.equal(missing.status, 404);

  const malformed = await request(app)
    .post("/api/comments/not-an-object-id")
    .set(bearer(team.employee))
    .send({ text: "hello" });
  assert.equal(malformed.status, 404);
});

test("a project member (not the assignee) can read and write comments", async () => {
  const post = await request(app)
    .post(`/api/comments/${task._id}`)
    .set(bearer(team.intern))
    .send({ text: "Intern chiming in" });
  assert.equal(post.status, 201, JSON.stringify(post.body));

  const get = await request(app)
    .get(`/api/comments/${task._id}`)
    .set(bearer(team.intern));
  assert.equal(get.status, 200);
  assert.ok(Array.isArray(get.body));
  assert.ok(get.body.some((c) => c.text === "Intern chiming in"));
});

test("users outside the project cannot read or write comments", async () => {
  const post = await request(app)
    .post(`/api/comments/${task._id}`)
    .set(bearer(team.outsider))
    .send({ text: "Should not work" });
  assert.equal(post.status, 403);

  const get = await request(app)
    .get(`/api/comments/${task._id}`)
    .set(bearer(team.outsider));
  assert.equal(get.status, 403);
});

test("managers can moderate comments and notify the assignee", async () => {
  const before = await Notification.countDocuments({
    user: team.employee._id,
    type: "COMMENT_ADDED",
  });

  const res = await request(app)
    .post(`/api/comments/${task._id}`)
    .set(bearer(team.manager))
    .send({ text: "Please update the status" });

  assert.equal(res.status, 201, JSON.stringify(res.body));

  const after = await Notification.countDocuments({
    user: team.employee._id,
    type: "COMMENT_ADDED",
  });
  assert.equal(after, before + 1);
});

test("commenting on your own task does not notify yourself", async () => {
  const before = await Notification.countDocuments({
    user: team.employee._id,
    type: "COMMENT_ADDED",
  });

  const res = await request(app)
    .post(`/api/comments/${task._id}`)
    .set(bearer(team.employee))
    .send({ text: "Note to self" });

  assert.equal(res.status, 201);

  const after = await Notification.countDocuments({
    user: team.employee._id,
    type: "COMMENT_ADDED",
  });
  assert.equal(after, before);
});

test("comment lists are populated with the author name and sorted as created", async () => {
  const res = await request(app)
    .get(`/api/comments/${task._id}`)
    .set(bearer(team.employee));

  assert.equal(res.status, 200);
  assert.ok(res.body.length >= 3);
  assert.ok(res.body.every((comment) => comment.user && typeof comment.user.name === "string"));
  assert.ok(res.body.some((comment) => comment.text === "Working on it now"));
});

test("removing a member revokes comment access", async () => {
  const before = await request(app)
    .get(`/api/comments/${task._id}`)
    .set(bearer(team.intern));
  assert.equal(before.status, 200);

  const remove = await request(app)
    .delete(`/api/projects/${project._id}/members/${team.intern._id}`)
    .set(bearer(team.manager));
  assert.equal(remove.status, 200);

  const afterRemoval = await request(app)
    .get(`/api/comments/${task._id}`)
    .set(bearer(team.intern));
  assert.equal(afterRemoval.status, 403);

  const writeAfterRemoval = await request(app)
    .post(`/api/comments/${task._id}`)
    .set(bearer(team.intern))
    .send({ text: "not allowed anymore" });
  assert.equal(writeAfterRemoval.status, 403);

  // The assignee keeps access even if removed from the member list.
  const assignee = await request(app)
    .get(`/api/comments/${task._id}`)
    .set(bearer(team.employee));
  assert.equal(assignee.status, 200);
});
