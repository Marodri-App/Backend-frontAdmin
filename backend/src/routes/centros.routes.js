const express = require("express");
const router = express.Router();
const controller = require("../controllers/centros.controller");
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

// VALIDACIÓN DIRECCIÓN
router.post(
  "/validar-direccion",
  verifyToken,
  requireAdmin,
  controller.validarDireccionCentro,
);

// CENTROS
router.get("/", verifyToken, requireAdmin, controller.getCentros);
router.post("/", verifyToken, requireAdmin, controller.createCentro);
router.put("/:id", verifyToken, requireAdmin, controller.updateCentro);
router.delete("/:id", verifyToken, requireAdmin, controller.deleteCentro);

// GEOLOCALIZACIÓN
router.post(
  "/geocode/:id",
  verifyToken,
  requireAdmin,
  controller.geocodificarCentro,
);
router.get(
  "/buscar-direcciones",
  verifyToken,
  requireAdmin,
  controller.buscarDirecciones,
);

// NFC ADMIN
router.post(
  "/:id/regenerar-nfc",
  verifyToken,
  requireAdmin,
  controller.regenerarNfc,
);

// NFC APP EMPLEADOS
router.post(
  "/buscar-nfc",
  verifyToken,
  requireEmpleado,
  controller.buscarCentroPorNFC,
);

module.exports = router;
