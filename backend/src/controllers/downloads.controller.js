const path = require("path");
const fs = require("fs").promises;

const downloadsPath = path.join(__dirname, "..", "..", "downloads");

const androidPath = path.join(downloadsPath, "android");
const nfcPath = path.join(downloadsPath, "nfc");

async function obtenerVersion(res, carpeta) {
  try {
    const archivo = path.join(carpeta, "version.json");

    const contenido = await fs.readFile(archivo, "utf8");

    const version = JSON.parse(contenido);

    res.set("Cache-Control", "no-store");

    return res.json(version);
  } catch (error) {
    console.error(error);

    if (error.code === "ENOENT") {
      return res.status(404).json({
        message: "Información de versión no disponible",
      });
    }

    return res.status(500).json({
      message: "Error al obtener la versión",
    });
  }
}

async function descargarArchivo(res, carpeta, nombre) {
  try {
    const archivo = path.join(carpeta, nombre);

    await fs.access(archivo);

    res.set("Cache-Control", "no-store");

    res.download(archivo, nombre, (error) => {
      if (error) {
        console.error(error);

        if (!res.headersSent) {
          res.status(500).json({
            message: "Error al descargar el archivo",
          });
        }
      }
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ENOENT") {
      return res.status(404).json({
        message: "Instalador no disponible",
      });
    }

    return res.status(500).json({
      message: "Error al acceder al instalador",
    });
  }
}

// ================= ANDROID =================

exports.getAndroidVersion = async (req, res) => {
  return obtenerVersion(res, androidPath);
};

exports.downloadAndroid = async (req, res) => {
  return descargarArchivo(res, androidPath, "marodri.apk");
};

// ================= NFC =================

exports.getNfcVersion = async (req, res) => {
  return obtenerVersion(res, nfcPath);
};

exports.downloadNfc = async (req, res) => {
  return descargarArchivo(res, nfcPath, "marodri-nfc-setup.exe");
};