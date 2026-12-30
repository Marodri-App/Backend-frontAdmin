const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const uploadsPath = path.join(__dirname, "..", "..", "uploads");
const temporalPath = path.join(uploadsPath, "temp");

fs.mkdirSync(temporalPath, { recursive: true });

const formatosPermitidos = {
  ".pdf": ["application/pdf"],
  ".doc": ["application/msword"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  ".odt": ["application/vnd.oasis.opendocument.text"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"],
  ".webp": ["image/webp"],
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, temporalPath);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const nombre = `${crypto.randomUUID()}${extension}`;

    cb(null, nombre);
  },
});

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const tiposPermitidos = formatosPermitidos[extension];

  if (!tiposPermitidos) {
    return cb(new Error("Formato de archivo no permitido"));
  }

  if (!tiposPermitidos.includes(file.mimetype)) {
    return cb(new Error("El tipo de archivo no es válido"));
  }

  if (!file.originalname.trim() || file.originalname.length > 255) {
    return cb(new Error("El nombre del archivo no es válido"));
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 1,
    fields: 5,
    fieldSize: 64 * 1024,
    parts: 6,
  },
});

const subirDocumento = (req, res, next) => {
  upload.single("archivo")(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          message: "El archivo supera el tamaño máximo de 25 MB",
        });
      }

      if (
        error.code === "LIMIT_FILE_COUNT" ||
        error.code === "LIMIT_UNEXPECTED_FILE"
      ) {
        return res.status(400).json({
          message: "Solo se permite subir un archivo por operación",
        });
      }

      return res.status(400).json({
        message: "La subida del archivo no es válida",
      });
    }

    if (
      [
        "Formato de archivo no permitido",
        "El tipo de archivo no es válido",
        "El nombre del archivo no es válido",
      ].includes(error.message)
    ) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error(error);

    return res.status(500).json({
      message: "Error al recibir el archivo",
    });
  });
};

module.exports = subirDocumento;