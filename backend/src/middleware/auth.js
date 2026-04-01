const jwt = require("jsonwebtoken");
const { db } = require("../db");
const { config } = require("../config");
const { AppError } = require("../errors");

const requireAuth = (req, _res, next) => {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new AppError(401, "Unauthorized"));
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = db
      .prepare("SELECT id, email, name, role, created_at FROM users WHERE id = ?")
      .get(payload.sub);

    if (!user) {
      return next(new AppError(401, "Unauthorized"));
    }

    req.user = user;
    return next();
  } catch (_error) {
    return next(new AppError(401, "Unauthorized"));
  }
};

const canAccessTask = (user, task) => {
  if (!user || !task) return false;
  if (user.role === "admin") return true;
  return task.created_by === user.id || task.assigned_to === user.id;
};

// Only task creator or admin can delete — assigned users cannot
const canDeleteTask = (user, task) => {
  if (!user || !task) return false;
  if (user.role === "admin") return true;
  return task.created_by === user.id;
};

module.exports = {
  requireAuth,
  canAccessTask,
  canDeleteTask,
};
