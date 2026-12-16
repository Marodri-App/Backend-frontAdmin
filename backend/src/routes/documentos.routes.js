
const express = require("express");

const router = express.Router();

const db = require("../config/db");

const documentosController = require(
  "../controllers/documentos.controller",
);

const verifyToken = require(
  "../middlewares/auth.middleware",
);

const subirDocumento = require(
  "../middlewares/upload.middleware",
);

// COMPROBAR PERMISOS DE ADMINISTRADOR
const requireAdmin = async (req, res, next) => {
  if (req.user?.tipo !== "admin") {
    return res.status(403).json({
      message: "Acceso denegado",
    });
  }

  try {
    const [rows] = await db.query(
      `
      SELECT id
      FROM usuarios
      WHERE id = ?
        AND tipo = 'admin'
        AND activo = 1
      LIMIT 1
      `,
      [req.user.id],
    );

    if (!rows.length) {
      return res.status(403).json({
        message: "Administrador inactivo o no encontrado",
      });
    }

    next();
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al verificar permisos",
    });
  }
};

// PROTEGER TODAS LAS RUTAS
router.use(verifyToken, requireAdmin);

// DESCARGAR DOCUMENTO
router.get(
  "/:id/download",
  documentosController.downloadDocumento,
);

// VISUALIZAR DOCUMENTO
router.get(
  "/:id/view",
  documentosController.viewDocumento,
);

// LISTAR DOCUMENTOS
router.get(
  "/:tipo/:id",
  documentosController.getDocumentos,
);

// SUBIR DOCUMENTO
router.post(
  "/:tipo/:id",
  subirDocumento,
  documentosController.createDocumento,
);

// EDITAR O REEMPLAZAR DOCUMENTO
router.put(
  "/:id",
  subirDocumento,
  documentosController.updateDocumento,
);

// ELIMINAR DOCUMENTO
router.delete(
  "/:id",
  documentosController.deleteDocumento,
);

module.exports = router;
