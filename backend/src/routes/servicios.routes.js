const express = require("express");
const router = express.Router();
const controller = require("../controllers/servicios.controller");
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

router.get("/app", verifyToken, requireEmpleado, controller.getServiciosApp);
router.get("/", verifyToken, requireAdmin, controller.getServicios);
router.post("/", verifyToken, requireAdmin, controller.createServicio);
router.put(
  "/visible/:id",
  verifyToken,
  requireAdmin,
  controller.visibilidadServicio,
);
router.put("/:id", verifyToken, requireAdmin, controller.updateServicio);
router.delete("/:id", verifyToken, requireAdmin, controller.deleteServicio);

module.exports = router;
