const express = require("express");
const router = express.Router();
const { cerrarMes, getInformes } = require("../controllers/informesController");
const verifyToken = require("../middlewares/auth.middleware");

const requireAdmin = (req, res, next) => {
  if (req.user?.tipo !== "admin") {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  next();
};

router.get("/", verifyToken, requireAdmin, getInformes);
router.post("/cerrar-mes", verifyToken, requireAdmin, cerrarMes);

module.exports = router;
