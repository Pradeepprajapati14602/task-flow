const { ZodError } = require("zod");
const { AppError } = require("../errors");

const errorHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    const payload = { error: error.message };
    if (error.fields) {
      payload.fields = error.fields;
    }
    return res.status(error.statusCode).json(payload);
  }

  if (error instanceof ZodError) {
    return res.status(422).json({ error: "Validation failed" });
  }

  if (error && error.code === "SQLITE_CONSTRAINT_UNIQUE") {
    return res.status(422).json({
      error: "Validation failed",
      fields: { email: "Email is already in use" },
    });
  }

  return res.status(500).json({ error: "Internal server error" });
};

module.exports = { errorHandler };
