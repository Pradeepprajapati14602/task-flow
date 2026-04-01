const { z } = require("zod");

const taskStatus = ["todo", "in_progress", "done"];
const taskPriority = ["low", "medium", "high"];

const uuidSchema = z.uuid("Must be a valid UUID");

const dueDateSchema = z
  .string()
  .datetime({ offset: true, message: "dueDate must be a valid ISO 8601 datetime" });

const createTaskSchema = z
  .object({
    title: z
      .string({ error: "title is required" })
      .trim()
      .min(1, "title is required")
      .max(200, "title must be at most 200 characters"),
    description: z
      .string()
      .max(2000, "description must be at most 2000 characters")
      .optional(),
    status: z.enum(taskStatus, { error: "status is invalid" }).optional(),
    priority: z.enum(taskPriority, { error: "priority is invalid" }).optional(),
    dueDate: dueDateSchema.optional(),
    assignedTo: uuidSchema.optional(),
  })
  .strict();

const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "title cannot be empty")
      .max(200, "title must be at most 200 characters")
      .optional(),
    description: z
      .string()
      .max(2000, "description must be at most 2000 characters")
      .nullable()
      .optional(),
    status: z.enum(taskStatus, { error: "status is invalid" }).optional(),
    priority: z.enum(taskPriority, { error: "priority is invalid" }).optional(),
    dueDate: z.union([dueDateSchema, z.null()]).optional(),
    assignedTo: z.union([uuidSchema, z.null()]).optional(),
  })
  .strict()
  .refine((payload) => Object.keys(payload).length > 0, {
    message: "At least one field must be provided",
    path: ["_error"],
  });

const taskIdParamSchema = z
  .object({
    id: uuidSchema,
  })
  .strict();

const listTasksQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    status: z.enum(taskStatus, { error: "status is invalid" }).optional(),
    priority: z.enum(taskPriority, { error: "priority is invalid" }).optional(),
    assignedTo: uuidSchema.optional(),
    sortBy: z
      .enum([
        "title",
        "status",
        "priority",
        "due_date",
        "created_at",
        "updated_at",
      ])
      .default("created_at"),
    order: z.enum(["asc", "desc"]).default("desc"),
    search: z.string().trim().max(200).optional(),
  })
  .strict();

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  taskIdParamSchema,
  listTasksQuerySchema,
};
