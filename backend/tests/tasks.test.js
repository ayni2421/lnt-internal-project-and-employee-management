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
const Notification = require("../src/models/notification");

let team;
let project;
let employeeTask;
let internTask;

const futureDate = (days = 7) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

before(async () => {
  await connectTestDb("tasks");
  team = await seedTeam();

  project = await Project.create({
    title: "Task Project",
    description: "Project used for task tests",
    deadline: futureDate(30),
    createdBy: team.manager._id,
    managerId: team.manager._id,
    members: [team.employee._id, team.intern._id],
  });

  employeeTask = await Task.create({
    title: "Employee Task",
    description: "Assigned to Eli",
    project: project._id,
    assignedTo: team.employee._id,
    createdBy: team.manager._id,
    dueDate: futureDate(),
  });

  internTask = await Task.create({
    title: "Intern Task",
    description: "Assigned to Ines",
    project: project._id,
    assignedTo: team.intern._id,
    createdBy: team.manager._id,
    dueDate: futureDate(),
  });
});

after(disconnectTestDb);

test("a manager can create a task and the assignee is notified", async () => {
  const res = await request(app)
    .post("/api/tasks")
    .set(bearer(team.manager))
    .send({
      title: "Fresh Task",
      description: "Created through the API",
      project: project._id,
      assignedTo: team.employee._id,
      priority: "high",
      dueDate: futureDate(3),
    });

  assert.equal(res.status, 201, JSON.stringify(res.body));
  assert.equal(res.body.task.status, "todo");
  assert.equal(res.body.task.priority, "high");

  const notifications = await Notification.find({
    user: team.employee._id,
    type: "TASK_ASSIGNED",
  });
  assert.ok(
    notifications.some((n) => n.message.includes("Fresh Task")),
    "assignee should receive a TASK_ASSIGNED notification",
  );
});

test("employees cannot create tasks", async () => {
  const res = await request(app)
    .post("/api/tasks")
    .set(bearer(team.employee))
    .send({
      title: "Nope",
      description: "Nope",
      project: project._id,
      assignedTo: team.employee._id,
      dueDate: futureDate(),
    });

  assert.equal(res.status, 403);
});

test("task creation validates required fields", async () => {
  const res = await request(app)
    .post("/api/tasks")
    .set(bearer(team.manager))
    .send({ title: "Only a title" });

  assert.equal(res.status, 400);
});

test("the assignee can update the task status only", async () => {
  const res = await request(app)
    .put(`/api/tasks/${employeeTask._id}/status`)
    .set(bearer(team.employee))
    .send({ status: "done" });

  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.task.status, "done");

  const updated = await Notification.find({
    user: team.employee._id,
    type: "TASK_UPDATED",
  });
  assert.ok(updated.length >= 1, "status updates should notify the assignee");
});

test("accepts status aliases such as 'In Progress' and 'Completed'", async () => {
  const inProgress = await request(app)
    .put(`/api/tasks/${employeeTask._id}/status`)
    .set(bearer(team.employee))
    .send({ status: "In Progress" });
  assert.equal(inProgress.status, 200);
  assert.equal(inProgress.body.task.status, "in_progress");

  const completed = await request(app)
    .put(`/api/tasks/${employeeTask._id}/status`)
    .set(bearer(team.employee))
    .send({ status: "Completed" });
  assert.equal(completed.status, 200);
  assert.equal(completed.body.task.status, "done");
});

test("non-assignees cannot change a task status", async () => {
  const asIntern = await request(app)
    .put(`/api/tasks/${employeeTask._id}/status`)
    .set(bearer(team.intern))
    .send({ status: "done" });
  assert.equal(asIntern.status, 403);

  const asOutsider = await request(app)
    .put(`/api/tasks/${employeeTask._id}/status`)
    .set(bearer(team.outsider))
    .send({ status: "done" });
  assert.equal(asOutsider.status, 403);
});

test("invalid statuses are rejected instead of being silently ignored", async () => {
  const viaStatus = await request(app)
    .put(`/api/tasks/${employeeTask._id}/status`)
    .set(bearer(team.employee))
    .send({ status: "banana" });
  assert.equal(viaStatus.status, 400);

  const viaUpdate = await request(app)
    .put(`/api/tasks/${employeeTask._id}`)
    .set(bearer(team.manager))
    .send({ status: "banana" });
  assert.equal(viaUpdate.status, 400);
});

test("the assignee cannot edit task details through PUT /api/tasks/:id", async () => {
  const onlyTitle = await request(app)
    .put(`/api/tasks/${employeeTask._id}`)
    .set(bearer(team.employee))
    .send({ title: "Hijacked title" });
  assert.equal(onlyTitle.status, 400);

  const withStatus = await request(app)
    .put(`/api/tasks/${employeeTask._id}`)
    .set(bearer(team.employee))
    .send({ status: "in_progress", title: "Hijacked title", priority: "low" });
  assert.equal(withStatus.status, 200, JSON.stringify(withStatus.body));
  assert.equal(withStatus.body.task.status, "in_progress");

  const stored = await Task.findById(employeeTask._id);
  assert.equal(stored.title, "Employee Task");
  assert.equal(stored.priority, "medium");
});

test("a manager can edit task details", async () => {
  const res = await request(app)
    .put(`/api/tasks/${employeeTask._id}`)
    .set(bearer(team.manager))
    .send({
      title: "Renamed Task",
      description: "Updated description",
      priority: "urgent",
      status: "todo",
      dueDate: futureDate(10),
    });

  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.task.title, "Renamed Task");
  assert.equal(res.body.task.priority, "urgent");
  assert.equal(res.body.task.status, "todo");
});

test("task lists are scoped by role", async () => {
  const asEmployee = await request(app).get("/api/tasks").set(bearer(team.employee));
  assert.equal(asEmployee.status, 200);
  // employeeTask plus the "Fresh Task" created earlier in this suite
  assert.equal(asEmployee.body.tasks.length, 2);
  assert.ok(
    asEmployee.body.tasks.every(
      (t) => t.assignedTo && t.assignedTo._id === team.employee._id.toString(),
    ),
  );
  assert.ok(
    asEmployee.body.tasks.some((t) => t._id === employeeTask._id.toString()),
  );

  const asIntern = await request(app).get("/api/tasks").set(bearer(team.intern));
  assert.equal(asIntern.status, 200);
  assert.ok(asIntern.body.tasks.every((t) => t.assignedTo && t.assignedTo._id === team.intern._id.toString()));

  const asManager = await request(app).get("/api/tasks").set(bearer(team.manager));
  assert.equal(asManager.status, 200);
  assert.ok(asManager.body.tasks.length >= 3);
});

test("project task lists are scoped by role", async () => {
  const asEmployee = await request(app)
    .get(`/api/tasks/project/${project._id}`)
    .set(bearer(team.employee));
  assert.equal(asEmployee.status, 200);
  assert.ok(asEmployee.body.tasks.length >= 1);
  assert.ok(
    asEmployee.body.tasks.every(
      (t) => t.assignedTo && t.assignedTo._id === team.employee._id.toString(),
    ),
  );

  const asManager = await request(app)
    .get(`/api/tasks/project/${project._id}`)
    .set(bearer(team.manager));
  assert.equal(asManager.status, 200);
  assert.ok(asManager.body.tasks.length >= 3);
});

test("unknown tasks return 404", async () => {
  const res = await request(app)
    .get("/api/tasks/64b7f0000000000000000000")
    .set(bearer(team.manager));
  assert.equal(res.status, 404);
});

test("deleting a task removes its comments", async () => {
  await Comment.create({
    task: internTask._id,
    user: team.intern._id,
    text: "will be deleted",
  });

  const asEmployee = await request(app)
    .delete(`/api/tasks/${internTask._id}`)
    .set(bearer(team.employee));
  assert.equal(asEmployee.status, 403);

  const asManager = await request(app)
    .delete(`/api/tasks/${internTask._id}`)
    .set(bearer(team.manager));
  assert.equal(asManager.status, 200, JSON.stringify(asManager.body));

  assert.equal(await Task.findById(internTask._id), null);
  assert.equal(await Comment.countDocuments({ task: internTask._id }), 0);
});
