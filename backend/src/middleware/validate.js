const { ZodError } = require("zod");
const { AppError } = require("../errors");

const buildFields = (issues) => {
  const fields = {};

  for (const issue of issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys || []) {
        if (!fields[key]) {
          fields[key] = "Unknown field";
        }
      }
      continue;
    }

    const path = issue.path?.length ? issue.path.join(".") : "_error";
    if (!fields[path]) {
      fields[path] = issue.message;
    }
  }

  return fields;
};

const parseOrThrow = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(422, "Validation failed", buildFields(result.error.issues));
  }
  return result.data;
};

const validateBody = (schema) => (req, _res, next) => {
  try {
    req.validatedBody = parseOrThrow(schema, req.body);
    next();
  } catch (error) {
    next(error);
  }
};

const validateQuery = (schema) => (req, _res, next) => {
  try {
    req.validatedQuery = parseOrThrow(schema, req.query);
    next();
  } catch (error) {
    next(error);
  }
};

const validateParams = (schema) => (req, _res, next) => {
  try {
    req.validatedParams = parseOrThrow(schema, req.params);
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  validateBody,
  validateQuery,
  validateParams,
};
