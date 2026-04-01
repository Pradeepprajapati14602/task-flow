const express = require("express");
const { db } = require("../db");
const { asyncHandler } = require("../errors");

const router = express.Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const users = db
      .prepare("SELECT id, email, name, role, created_at FROM users ORDER BY name ASC")
      .all();
    return res.json({ data: users });
  })
);

module.exports = router;
