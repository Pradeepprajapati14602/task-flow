const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { randomUUID } = require("node:crypto");
const { db } = require("../db");
const { config } = require("../config");
const { asyncHandler, AppError } = require("../errors");
const { validateBody } = require("../middleware/validate");
const { requireAuth } = require("../middleware/auth");
const { signupSchema, loginSchema } = require("../validators/auth");

const router = express.Router();

const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

router.post(
  "/signup",
  validateBody(signupSchema),
  asyncHandler(async (req, res) => {
    const { email, password, name } = req.validatedBody;

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      throw new AppError(422, "Validation failed", { email: "Email is already in use" });
    }

    const id = randomUUID();
    const hashedPassword = await bcrypt.hash(password, config.bcryptRounds);

    db.prepare(
      "INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, 'user')"
    ).run(id, email, hashedPassword, name);

    const user = db
      .prepare("SELECT id, email, name, role, created_at FROM users WHERE id = ?")
      .get(id);

    return res.status(201).json({
      token: signToken(user),
      user,
    });
  })
);

router.post(
  "/login",
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.validatedBody;

    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user) {
      throw new AppError(401, "Invalid credentials");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new AppError(401, "Invalid credentials");
    }

    return res.json({
      token: signToken(user),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        created_at: user.created_at,
      },
    });
  })
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    return res.json({ user: req.user });
  })
);

module.exports = router;
