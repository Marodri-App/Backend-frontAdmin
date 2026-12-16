const express = require("express");

const router = express.Router();

const downloadsController = require("../controllers/downloads.controller");

const verifyToken = require("../middlewares/auth.middleware");

const requireAdmin = (req, res, next) => {
  if (req.user?.tipo !== "admin") {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  next();
};

const requireUsuario = (req, res, next) => {
  if (req.user?.tipo !== "admin" && req.user?.tipo !== "empleado") {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  next();
};

// ANDROID 

router.get("/android/version", downloadsController.getAndroidVersion);

router.get(
  "/android/download",
  verifyToken,
  requireUsuario,
  downloadsController.downloadAndroid,
);

// NFC 

router.get(
  "/nfc/version",
  verifyToken,
  requireAdmin,
  downloadsController.getNfcVersion,
);

router.get(
  "/nfc/download",
  verifyToken,
  requireAdmin,
  downloadsController.downloadNfc,
);

module.exports = router;
