
const db = require("../config/db");

// OBTENER AVISOS
exports.getAvisos = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        a.*,

        u.nombre AS destinatario_nombre,
        u.apellidos AS destinatario_apellidos

      FROM avisos a

      LEFT JOIN usuarios u
      ON a.destinatario_id = u.id

      ORDER BY a.created_at DESC
    `);

    res.json(rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener avisos",
    });
  }
};

// CREAR AVISO
exports.createAviso = async (req, res) => {
  try {
    const { titulo, mensaje, destinatario_id } = req.body;

    await db.query(
      `
      INSERT INTO avisos (
        titulo,
        mensaje,
        destinatario_id
      )
      VALUES (?, ?, ?)
    `,
      [titulo, mensaje, destinatario_id || null],
    );

    res.json({
      message: "Aviso creado correctamente",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al crear aviso",
    });
  }
};

// MARCAR COMO LEÍDO
exports.marcarLeido = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user?.tipo !== "empleado") {
      return res.status(403).json({
        message: "Acceso denegado",
      });
    }

    const empleado_id = req.user.id;

    const [avisos] = await db.query(
      `
      SELECT id
      FROM avisos
      WHERE id = ?
        AND (destinatario_id IS NULL OR destinatario_id = ?)
      LIMIT 1
      `,
      [id, empleado_id],
    );

    if (!avisos.length) {
      return res.status(404).json({
        message: "Aviso no encontrado",
      });
    }

    await db.query(
      `
      INSERT IGNORE INTO avisos_leidos
      (
        aviso_id,
        empleado_id
      )
      VALUES (?, ?)
      `,
      [id, empleado_id],
    );

    res.json({
      message: "Aviso marcado como leído",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al actualizar aviso",
    });
  }
};

// ELIMINAR AVISO
exports.deleteAviso = async (req, res) => {
  try {
    const { id } = req.params;

    await db.query(
      `
      DELETE FROM avisos
      WHERE id = ?
    `,
      [id],
    );

    res.json({
      message: "Aviso eliminado",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al eliminar aviso",
    });
  }
};

// AVISOS EMPLEADOS APP
exports.getAvisosEmpleado = async (req, res) => {
  try {
    const id = req.user.id;

    const [rows] = await db.query(
      `
SELECT
    a.*,
    u.nombre AS destinatario_nombre,
    u.apellidos AS destinatario_apellidos,

    CASE
        WHEN al.id IS NULL THEN false
        ELSE true
    END AS leido

FROM avisos a

LEFT JOIN usuarios u
ON a.destinatario_id = u.id

LEFT JOIN avisos_leidos al
ON al.aviso_id = a.id
AND al.empleado_id = ?

WHERE
    a.destinatario_id IS NULL
    OR a.destinatario_id = ?

ORDER BY a.created_at DESC
`,
      [id, id],
    );

    res.json(rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener avisos",
    });
  }
};
