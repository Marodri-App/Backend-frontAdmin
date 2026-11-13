const express = require("express");
const router = express.Router();

const {
  getAvisos,
  getAvisosEmpleado,
  createAviso,
  marcarLeido,
  deleteAviso,
} = require("../controllers/avisos.controller");

const verifyToken = require("../middlewares/auth.middleware");

const requireAdmin = (req, res, next) => {
  if (req.user?.tipo !== "admin") {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  next();
};

const requireEmpleadoPropietario = (req, res, next) => {
  if (
    req.user?.tipo !== "empleado" ||
    String(req.user.id) !== String(req.params.id)
  ) {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  next();
};

// obtener avisos
router.get("/", verifyToken, requireAdmin, getAvisos);

// obtener avisos para la app
router.get(
  "/empleado/:id",
  verifyToken,
  requireEmpleadoPropietario,
  getAvisosEmpleado,
);

router.post("/", verifyToken, requireAdmin, createAviso);

// La autorización sobre el aviso concreto se revisará en el controlador
router.put("/:id/leido", verifyToken, marcarLeido);

router.delete("/:id", verifyToken, requireAdmin, deleteAviso);

module.exports = router;
