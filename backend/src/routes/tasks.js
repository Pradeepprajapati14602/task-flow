const express = require("express");
const { randomUUID } = require("node:crypto");
const { db } = require("../db");
const { asyncHandler, AppError } = require("../errors");
const { canAccessTask, canDeleteTask } = require("../middleware/auth");
const {
  validateBody,
  validateParams,
  validateQuery,
} = require("../middleware/validate");
const {
  createTaskSchema,
  updateTaskSchema,
  taskIdParamSchema,
  listTasksQuerySchema,
} = require("../validators/tasks");

const router = express.Router();

const getTaskById = (id) =>
  db
    .prepare(
      `
      SELECT t.*, 
        u1.name AS assigned_to_name,
        u1.email AS assigned_to_email,
        u2.name AS created_by_name,
        u2.email AS created_by_email
      FROM tasks t
      LEFT JOIN users u1 ON u1.id = t.assigned_to
      LEFT JOIN users u2 ON u2.id = t.created_by
      WHERE t.id = ?
    `
    )
    .get(id);

const ensureAssignableUser = (assignedTo) => {
  if (!assignedTo) return;
  const assignee = db.prepare("SELECT id FROM users WHERE id = ?").get(assignedTo);
  if (!assignee) {
    throw new AppError(422, "Validation failed", {
      assignedTo: "assignedTo must reference an existing user",
    });
  }
};

router.get(
  "/",
  validateQuery(listTasksQuerySchema),
  asyncHandler(async (req, res) => {
    const user = req.user;
    const { page, limit, status, priority, assignedTo, sortBy, order, search } = req.validatedQuery;

    const where = [];
    const params = {};

    if (user.role !== "admin") {
      where.push("(t.created_by = @userId OR t.assigned_to = @userId)");
      params.userId = user.id;
    }

    if (status) {
      where.push("t.status = @status");
      params.status = status;
    }

    if (priority) {
      where.push("t.priority = @priority");
      params.priority = priority;
    }

    if (assignedTo) {
      where.push("t.assigned_to = @assignedTo");
      params.assignedTo = assignedTo;
    }

    if (search) {
      where.push("LOWER(t.title) LIKE @search");
      params.search = `%${search.toLowerCase()}%`;
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const offset = (page - 1) * limit;

    const total = db
      .prepare(`SELECT COUNT(*) AS count FROM tasks t ${whereSql}`)
      .get(params).count;

    const rows = db
      .prepare(
        `
        SELECT t.*, 
          u1.name AS assigned_to_name,
          u1.email AS assigned_to_email,
          u2.name AS created_by_name,
          u2.email AS created_by_email
        FROM tasks t
        LEFT JOIN users u1 ON u1.id = t.assigned_to
        LEFT JOIN users u2 ON u2.id = t.created_by
        ${whereSql}
        ORDER BY t.${sortBy} ${order.toUpperCase()}
        LIMIT @limit OFFSET @offset
      `
      )
      .all({ ...params, limit, offset });

    return res.json({
      data: rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  })
);

router.post(
  "/",
  validateBody(createTaskSchema),
  asyncHandler(async (req, res) => {
    const payload = req.validatedBody;
    ensureAssignableUser(payload.assignedTo);

    const id = randomUUID();

    db.prepare(
      `
      INSERT INTO tasks (id, title, description, status, priority, due_date, assigned_to, created_by)
      VALUES (@id, @title, @description, @status, @priority, @due_date, @assigned_to, @created_by)
    `
    ).run({
      id,
      title: payload.title,
      description: payload.description || null,
      status: payload.status || "todo",
      priority: payload.priority || "medium",
      due_date: payload.dueDate || null,
      assigned_to: payload.assignedTo || null,
      created_by: req.user.id,
    });

    const task = getTaskById(id);
    return res.status(201).json({ data: task });
  })
);

router.get(
  "/:id",
  validateParams(taskIdParamSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.validatedParams;
    const task = getTaskById(id);

    if (!task) {
      throw new AppError(404, "Task not found");
    }

    if (!canAccessTask(req.user, task)) {
      throw new AppError(403, "Forbidden");
    }

    return res.json({ data: task });
  })
);

router.put(
  "/:id",
  validateParams(taskIdParamSchema),
  validateBody(updateTaskSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.validatedParams;
    const payload = req.validatedBody;

    const existing = getTaskById(id);
    if (!existing) {
      throw new AppError(404, "Task not found");
    }

    if (!canAccessTask(req.user, existing)) {
      throw new AppError(403, "Forbidden");
    }

    if (Object.prototype.hasOwnProperty.call(payload, "assignedTo") && payload.assignedTo) {
      ensureAssignableUser(payload.assignedTo);
    }

    const merged = {
      title: Object.prototype.hasOwnProperty.call(payload, "title") ? payload.title : existing.title,
      description: Object.prototype.hasOwnProperty.call(payload, "description")
        ? payload.description
        : existing.description,
      status: Object.prototype.hasOwnProperty.call(payload, "status") ? payload.status : existing.status,
      priority: Object.prototype.hasOwnProperty.call(payload, "priority")
        ? payload.priority
        : existing.priority,
      due_date: Object.prototype.hasOwnProperty.call(payload, "dueDate")
        ? payload.dueDate
        : existing.due_date,
      assigned_to: Object.prototype.hasOwnProperty.call(payload, "assignedTo")
        ? payload.assignedTo
        : existing.assigned_to,
    };

    db.prepare(
      `
      UPDATE tasks
      SET title = @title,
          description = @description,
          status = @status,
          priority = @priority,
          due_date = @due_date,
          assigned_to = @assigned_to,
          updated_at = datetime('now')
      WHERE id = @id
    `
    ).run({ ...merged, id });

    const updated = getTaskById(id);
    return res.json({ data: updated });
  })
);

router.delete(
  "/:id",
  validateParams(taskIdParamSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.validatedParams;
    const task = getTaskById(id);

    if (!task) {
      throw new AppError(404, "Task not found");
    }

    if (!canDeleteTask(req.user, task)) {
      throw new AppError(403, "Forbidden");
    }

    db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
    return res.status(204).send();
  })
);

module.exports = router;
