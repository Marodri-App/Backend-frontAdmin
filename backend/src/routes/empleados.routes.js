const express = require("express");

const router = express.Router();

const empleadosController = require("../controllers/empleados.controller");

const verifyToken = require("../middlewares/auth.middleware");

const requireAdmin = (req, res, next) => {
  if (req.user?.tipo !== "admin") {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  next();
};

router.get("/", verifyToken, requireAdmin, empleadosController.getEmpleados);
router.post("/", verifyToken, requireAdmin, empleadosController.createEmpleado);

router.put("/ubicacion", verifyToken, empleadosController.actualizarUbicacion);

router.put(
  "/:id",
  verifyToken,
  requireAdmin,
  empleadosController.updateEmpleado,
);
router.delete(
  "/:id",
  verifyToken,
  requireAdmin,
  empleadosController.deleteEmpleado,
);

router.put(
  "/activo/:id",
  verifyToken,
  requireAdmin,
  empleadosController.cambiarEstadoEmpleado,
);

router.get("/admin", verifyToken, requireAdmin, empleadosController.getAdmins);
router.post(
  "/admin",
  verifyToken,
  requireAdmin,
  empleadosController.createAdmin,
);
router.put(
  "/admin/:id",
  verifyToken,
  requireAdmin,
  empleadosController.updateAdmin,
);
router.delete(
  "/admin/:id",
  verifyToken,
  requireAdmin,
  empleadosController.deleteAdmin,
);

module.exports = router;
