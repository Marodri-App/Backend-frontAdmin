const express = require("express");
const router = express.Router();

const controller = require("../controllers/fichajes.controller");
const verifyToken = require("../middlewares/auth.middleware");

const requireAdmin = (req, res, next) => {
  if (req.user?.tipo !== "admin") {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  next();
};

const requireEmpleado = (req, res, next) => {
  if (req.user?.tipo !== "empleado") {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  next();
};

// Web
router.get("/", verifyToken, requireAdmin, controller.getFichajes);
router.get(
  "/ultimos-estados",
  verifyToken,
  requireAdmin,
  controller.getUltimosEstadosEmpleados,
);
router.put(
  "/:id/forzar-cierre",
  verifyToken,
  requireAdmin,
  controller.forzarCierreFichaje,
);

// App
router.post(
  "/iniciar",
  verifyToken,
  requireEmpleado,
  controller.iniciarFichaje,
);
router.put(
  "/finalizar/:id",
  verifyToken,
  requireEmpleado,
  controller.finalizarFichaje,
);
router.get(
  "/activo/:empleado_id",
  verifyToken,
  requireEmpleado,
  controller.getFichajeActivoEmpleado,
);

module.exports = router;
