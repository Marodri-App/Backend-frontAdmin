const db = require("../config/db");
const path = require("path");
const fs = require("fs").promises;

const documentosPath = path.join(
  __dirname,
  "..",
  "..",
  "uploads",
  "documentos",
);

const entidades = {
  empleados: {
    tabla: "usuarios",
    campo: "empleado_id",
    condicion: "AND tipo = 'empleado'",
  },

  centros: {
    tabla: "centros",
    campo: "centro_id",
    condicion: "",
  },

  servicios: {
    tabla: "servicios",
    campo: "servicio_id",
    condicion: "",
  },
};

const formatosPermitidos = {
  ".pdf": ["pdf"],
  ".doc": ["doc", "cfb"],
  ".docx": ["docx"],
  ".jpg": ["jpg"],
  ".jpeg": ["jpg"],
  ".png": ["png"],
  ".webp": ["webp"],
};

const tiposVisualizables = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

// VALIDAR IDENTIFICADOR
function validarId(id) {
  return (
    /^\d+$/.test(String(id)) &&
    Number.isSafeInteger(Number(id)) &&
    Number(id) > 0 &&
    Number(id) <= 2147483647
  );
}

// OBTENER CONFIGURACIÓN DE ENTIDAD
function obtenerEntidad(tipo) {
  return Object.hasOwn(entidades, tipo) ? entidades[tipo] : null;
}

// ELIMINAR ARCHIVO DEL DISCO
async function eliminarArchivo(ruta) {
  if (!ruta) {
    return;
  }

  try {
    await fs.unlink(ruta);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Error eliminando archivo:", error);
    }
  }
}

// VALIDAR CONTENIDO DEL ARCHIVO
async function validarArchivo(archivo) {
  if (!archivo || archivo.size === 0) {
    return false;
  }

  const extension = path.extname(archivo.originalname).toLowerCase();

  const formatos = formatosPermitidos[extension];

  if (!formatos) {
    return false;
  }

  const { fileTypeFromFile } = await import("file-type");

  let tipoDetectado;

  try {
    tipoDetectado = await fileTypeFromFile(archivo.path);
  } catch (error) {
    if (error.name === "EndOfStreamError") {
      return false;
    }

    throw error;
  }

  if (!tipoDetectado) {
    return false;
  }

  return formatos.includes(tipoDetectado.ext);
}

// OBTENER ENTIDAD ASOCIADA A UN DOCUMENTO
function obtenerAsociacion(documento) {
  if (documento.empleado_id !== null) {
    return {
      tipo: "empleados",
      id: documento.empleado_id,
    };
  }

  if (documento.centro_id !== null) {
    return {
      tipo: "centros",
      id: documento.centro_id,
    };
  }

  if (documento.servicio_id !== null) {
    return {
      tipo: "servicios",
      id: documento.servicio_id,
    };
  }

  throw new Error("Documento sin entidad asociada");
}

// OBTENER RUTA DE UN DOCUMENTO
function obtenerRutaDocumento(documento) {
  const asociacion = obtenerAsociacion(documento);

  if (
    !/^[a-f0-9-]{36}\.(pdf|doc|docx|jpg|jpeg|png|webp)$/i.test(
      documento.nombre_archivo,
    )
  ) {
    throw new Error("Nombre interno de archivo inválido");
  }

  return path.join(
    documentosPath,
    asociacion.tipo,
    String(asociacion.id),
    documento.nombre_archivo,
  );
}

// GUARDAR ARCHIVO EN SU CARPETA DEFINITIVA
async function guardarArchivo(archivo, tipo, id) {
  const carpeta = path.join(documentosPath, tipo, String(id));

  await fs.mkdir(carpeta, { recursive: true });

  const destino = path.join(carpeta, archivo.filename);

  await fs.rename(archivo.path, destino);

  return destino;
}

// COMPROBAR QUE EXISTE LA ENTIDAD
async function existeEntidad(tipo, id) {
  const entidad = obtenerEntidad(tipo);

  if (!entidad || !validarId(id)) {
    return false;
  }

  const [rows] = await db.query(
    `
    SELECT id
    FROM ${entidad.tabla}
    WHERE id = ?
    ${entidad.condicion}
    LIMIT 1
    `,
    [id],
  );

  return rows.length > 0;
}

// OBTENER DOCUMENTOS DE UNA ENTIDAD
exports.getDocumentos = async (req, res) => {
  try {
    const { tipo, id } = req.params;

    const entidad = obtenerEntidad(tipo);

    if (!entidad || !validarId(id)) {
      return res.status(400).json({
        message: "Entidad no válida",
      });
    }

    if (!(await existeEntidad(tipo, id))) {
      return res.status(404).json({
        message: "Entidad no encontrada",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        d.id,
        d.empleado_id,
        d.centro_id,
        d.servicio_id,
        d.nombre_original,
        d.tipo_mime,
        d.tamano,
        d.descripcion,
        d.subido_por,
        d.fecha_subida,
        d.editado_por,
        d.ultima_edicion,

        CONCAT(u.nombre, ' ', u.apellidos)
          AS nombre_subido_por,

        CONCAT(e.nombre, ' ', e.apellidos)
          AS nombre_editado_por

      FROM documentos d

      LEFT JOIN usuarios u
        ON d.subido_por = u.id

      LEFT JOIN usuarios e
        ON d.editado_por = e.id

      WHERE d.${entidad.campo} = ?

      ORDER BY d.fecha_subida DESC, d.id DESC
      `,
      [id],
    );

    res.json(rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener documentos",
    });
  }
};

// SUBIR DOCUMENTO
exports.createDocumento = async (req, res) => {
  let rutaNueva = null;
  let guardado = false;
  let escrituraIniciada = false;

  try {
    const { tipo, id } = req.params;
    const { descripcion } = req.body || {};

    const entidad = obtenerEntidad(tipo);

    if (!entidad || !validarId(id)) {
      return res.status(400).json({
        message: "Entidad no válida",
      });
    }

    if (!(await existeEntidad(tipo, id))) {
      return res.status(404).json({
        message: "Entidad no encontrada",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "No se ha seleccionado ningún archivo",
      });
    }

    if (descripcion !== undefined && typeof descripcion !== "string") {
      return res.status(400).json({
        message: "Descripción no válida",
      });
    }

    if (!(await validarArchivo(req.file))) {
      return res.status(400).json({
        message: "El contenido del archivo no es válido",
      });
    }

    rutaNueva = await guardarArchivo(req.file, tipo, id);

    escrituraIniciada = true;

    const [result] = await db.query(
      `
      INSERT INTO documentos (
        ${entidad.campo},
        nombre_original,
        nombre_archivo,
        tipo_mime,
        tamano,
        descripcion,
        subido_por
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        req.file.originalname,
        req.file.filename,
        req.file.mimetype,
        req.file.size,
        descripcion?.trim() || null,
        req.user.id,
      ],
    );

    guardado = true;

    res.status(201).json({
      message: "Documento subido correctamente",
      id: result.insertId,
    });
  } catch (error) {
    console.error(error);

    // Si la escritura llegó a MySQL, comprobar si
    // el registro existe antes de eliminar el archivo.
    if (escrituraIniciada && !guardado) {
      try {
        const [rows] = await db.query(
          `
          SELECT id
          FROM documentos
          WHERE nombre_archivo = ?
          `,
          [req.file.filename],
        );

        guardado = rows.length > 0;
      } catch (errorConsulta) {
        console.error(errorConsulta);

        // Conservar el archivo si no podemos verificar
        // el resultado de la escritura.
        guardado = true;
      }
    }

    res.status(500).json({
      message: "Error al subir documento",
    });
  } finally {
    await eliminarArchivo(req.file?.path);

    if (!guardado && rutaNueva) {
      await eliminarArchivo(rutaNueva);
    }
  }
};

// EDITAR O REEMPLAZAR DOCUMENTO
exports.updateDocumento = async (req, res) => {
  let connection = null;
  let rutaNueva = null;
  let rutaAnterior = null;
  let confirmado = false;
  let commitIniciado = false;

  try {
    const { id } = req.params;
    const { descripcion } = req.body || {};

    if (!validarId(id)) {
      return res.status(400).json({
        message: "Documento no válido",
      });
    }

    if (descripcion !== undefined && typeof descripcion !== "string") {
      return res.status(400).json({
        message: "Descripción no válida",
      });
    }

    if (!req.file && descripcion === undefined) {
      return res.status(400).json({
        message: "No se han indicado modificaciones",
      });
    }

    if (req.file && !(await validarArchivo(req.file))) {
      return res.status(400).json({
        message: "El contenido del archivo no es válido",
      });
    }

    connection = await db.getConnection();

    await connection.beginTransaction();

    const [rows] = await connection.query(
      `
      SELECT *
      FROM documentos
      WHERE id = ?
      FOR UPDATE
      `,
      [id],
    );

    if (!rows.length) {
      await connection.rollback();

      return res.status(404).json({
        message: "Documento no encontrado",
      });
    }

    const documento = rows[0];

    const nuevaDescripcion =
      descripcion !== undefined
        ? descripcion.trim() || null
        : documento.descripcion;

    if (req.file) {
      const asociacion = obtenerAsociacion(documento);

      rutaAnterior = obtenerRutaDocumento(documento);

      rutaNueva = await guardarArchivo(
        req.file,
        asociacion.tipo,
        asociacion.id,
      );

      await connection.query(
        `
        UPDATE documentos
        SET
          nombre_original = ?,
          nombre_archivo = ?,
          tipo_mime = ?,
          tamano = ?,
          descripcion = ?,
          editado_por = ?,
          ultima_edicion = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
        [
          req.file.originalname,
          req.file.filename,
          req.file.mimetype,
          req.file.size,
          nuevaDescripcion,
          req.user.id,
          id,
        ],
      );
    } else {
      if (nuevaDescripcion === documento.descripcion) {
        await connection.rollback();

        return res.json({
          message: "No se han realizado modificaciones",
        });
      }

      await connection.query(
        `
        UPDATE documentos
        SET
          descripcion = ?,
          editado_por = ?,
          ultima_edicion = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
        [nuevaDescripcion, req.user.id, id],
      );
    }

    commitIniciado = true;

    await connection.commit();

    confirmado = true;

    if (rutaAnterior) {
      await eliminarArchivo(rutaAnterior);
    }

    res.json({
      message: req.file
        ? "Documento reemplazado correctamente"
        : "Documento actualizado correctamente",
    });
  } catch (error) {
    if (connection && !confirmado) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(rollbackError);
      }
    }

    console.error(error);

    res.status(500).json({
      message: "Error al actualizar documento",
    });
  } finally {
    if (connection) {
      connection.release();
    }

    await eliminarArchivo(req.file?.path);

    // Si el resultado del commit es incierto,
    // conservar ambos archivos para evitar pérdidas.
    if (!confirmado && !commitIniciado && rutaNueva) {
      await eliminarArchivo(rutaNueva);
    }
  }
};

// DESCARGAR DOCUMENTO
exports.downloadDocumento = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({
        message: "Documento no válido",
      });
    }

    const [rows] = await db.query(
      `
      SELECT *
      FROM documentos
      WHERE id = ?
      `,
      [id],
    );

    if (!rows.length) {
      return res.status(404).json({
        message: "Documento no encontrado",
      });
    }

    const documento = rows[0];

    const ruta = obtenerRutaDocumento(documento);

    await fs.access(ruta);

    res.set("Cache-Control", "private, no-store");
    res.set("Content-Type", documento.tipo_mime);

    res.download(ruta, documento.nombre_original, (error) => {
      if (error) {
        console.error(error);

        if (!res.headersSent) {
          res.status(error.code === "ENOENT" ? 404 : 500).json({
            message: "Error al descargar documento",
          });
        }
      }
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ENOENT") {
      return res.status(404).json({
        message: "Archivo no encontrado",
      });
    }

    res.status(500).json({
      message: "Error al descargar documento",
    });
  }
};

// VISUALIZAR DOCUMENTO
exports.viewDocumento = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({
        message: "Documento no válido",
      });
    }

    const [rows] = await db.query(
      `
      SELECT *
      FROM documentos
      WHERE id = ?
      `,
      [id],
    );

    if (!rows.length) {
      return res.status(404).json({
        message: "Documento no encontrado",
      });
    }

    const documento = rows[0];

    if (!tiposVisualizables.includes(documento.tipo_mime)) {
      return res.status(415).json({
        message: "Este formato no permite visualización directa",
      });
    }

    const ruta = obtenerRutaDocumento(documento);

    await fs.access(ruta);

    res.set("Cache-Control", "private, no-store");

    res.set("Content-Type", documento.tipo_mime);

    res.set("Content-Disposition", "inline");

    res.sendFile(ruta, (error) => {
      if (error) {
        console.error(error);

        if (!res.headersSent) {
          res.status(error.code === "ENOENT" ? 404 : 500).json({
            message: "Error al visualizar documento",
          });
        }
      }
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ENOENT") {
      return res.status(404).json({
        message: "Archivo no encontrado",
      });
    }

    res.status(500).json({
      message: "Error al visualizar documento",
    });
  }
};

// ELIMINAR DOCUMENTO
exports.deleteDocumento = async (req, res) => {
  let connection = null;
  let confirmado = false;

  try {
    const { id } = req.params;

    if (!validarId(id)) {
      return res.status(400).json({
        message: "Documento no válido",
      });
    }

    connection = await db.getConnection();

    await connection.beginTransaction();

    const [rows] = await connection.query(
      `
      SELECT *
      FROM documentos
      WHERE id = ?
      FOR UPDATE
      `,
      [id],
    );

    if (!rows.length) {
      await connection.rollback();

      return res.status(404).json({
        message: "Documento no encontrado",
      });
    }

    const documento = rows[0];

    const ruta = obtenerRutaDocumento(documento);

    await connection.query(
      `
      DELETE FROM documentos
      WHERE id = ?
      `,
      [id],
    );

    await connection.commit();

    confirmado = true;

    await eliminarArchivo(ruta);

    res.json({
      message: "Documento eliminado correctamente",
    });
  } catch (error) {
    if (connection && !confirmado) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(rollbackError);
      }
    }

    console.error(error);

    res.status(500).json({
      message: "Error al eliminar documento",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};
