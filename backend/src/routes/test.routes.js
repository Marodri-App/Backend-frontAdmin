
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const verifyToken = require("../middlewares/auth.middleware");

const requireAdmin = (req, res, next) => {
  if (req.user?.tipo !== "admin") {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  next();
};

// Ruta test
router.get("/", verifyToken, requireAdmin, async (req, res) => {
  try {
    await db.query("SELECT 1");

    res.json({
      message: "Conexión correcta",
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error en la conexión",
    });
  }
});

module.exports = router;
