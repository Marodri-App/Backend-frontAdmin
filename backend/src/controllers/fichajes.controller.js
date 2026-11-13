
const db = require("../config/db");

// FICHAJES (TABLA)
const getFichajes = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        f.*,
        u.nombre AS empleado_nombre,
        u.apellidos AS empleado_apellidos,
        u.telefono,
        u.latitud,
        u.longitud,
        s.nombre AS servicio_nombre,
        c.nombre AS centro_nombre
      FROM fichajes f
      LEFT JOIN usuarios u ON f.empleado_id = u.id
      LEFT JOIN servicios s ON f.servicio_id = s.id
      LEFT JOIN centros c ON f.centro_id = c.id
      ORDER BY f.created_at DESC
    `);

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener fichajes" });
  }
};

// ÚLTIMO ESTADO (MAPA)
const getUltimosEstadosEmpleados = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        f.empleado_id,
        f.tipo,
        f.hora_inicio,
        f.hora_fin,
        f.created_at,
        u.nombre AS empleado_nombre,
        u.apellidos AS empleado_apellidos,
        u.latitud,
        u.longitud
      FROM fichajes f
      INNER JOIN (
        SELECT empleado_id, MAX(created_at) as max_date
        FROM fichajes
        GROUP BY empleado_id
      ) ult
        ON f.empleado_id = ult.empleado_id
       AND f.created_at = ult.max_date
      LEFT JOIN usuarios u
        ON u.id = f.empleado_id
    `);

    const ahora = new Date();

    const cleaned = rows.map((r) => {
      let estado = "rojo";

      if (!r.hora_fin) {
        estado = "amarillo";
      } else {
        const fin = new Date(r.hora_fin);

        const diffHoras = (ahora - fin) / (1000 * 60 * 60);

        estado = diffHoras <= 8 ? "verde" : "rojo";
      }

      return {
        ...r,
        latitud: r.latitud !== null ? Number(r.latitud) : null,
        longitud: r.longitud !== null ? Number(r.longitud) : null,
        estado,
      };
    });

    res.json(cleaned);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener últimos estados",
    });
  }
};

// INICIAR FICHAJE
const iniciarFichaje = async (req, res) => {
  try {
    const empleado_id = req.user.id;
    const { centro_id, servicio_id } = req.body;

    const [empleados] = await db.query(
      "SELECT id FROM usuarios WHERE id = ? AND tipo = 'empleado' AND activo = 1",
      [empleado_id],
    );

    if (empleados.length === 0) {
      return res.status(403).json({
        message: "Empleado no autorizado",
      });
    }

    const [activo] = await db.query(
      `
      SELECT id
      FROM fichajes
      WHERE empleado_id = ?
      AND tipo = 'En curso'
      LIMIT 1
      `,
      [empleado_id],
    );

    if (activo.length > 0) {
      return res.status(409).json({
        message:
          "Ya tienes un servicio en curso. Debes finalizarlo antes de iniciar otro.",
        fichaje_id: activo[0].id,
      });
    }

    const [result] = await db.query(
      `
      INSERT INTO fichajes
      (
        empleado_id,
        servicio_id,
        centro_id,
        tipo,
        hora_inicio
      )
      VALUES
      (?, ?, ?, 'En curso', NOW())
      `,
      [empleado_id, servicio_id, centro_id],
    );

    const [nuevo] = await db.query(
      `
      SELECT
        id,
        hora_inicio
      FROM fichajes
      WHERE id = ?
      `,
      [result.insertId],
    );

    res.json({
      message: "Fichaje iniciado",
      id: result.insertId,
      hora_inicio: nuevo[0].hora_inicio,
    });
  } catch (error) {
    console.error(error);

    if (
      error.code === "ER_DUP_ENTRY" &&
      error.message?.includes("uq_empleado_fichaje_activo")
    ) {
      return res.status(409).json({
        message:
          "Ya tienes un servicio en curso. Debes finalizarlo antes de iniciar otro.",
      });
    }

    res.status(500).json({
      message: "Error al iniciar fichaje",
    });
  }
};

// FICHAJE ACTIVO DE UN EMPLEADO
const getFichajeActivoEmpleado = async (req, res) => {
  try {
    const { empleado_id } = req.params;

    if (String(empleado_id) !== String(req.user.id)) {
      return res.status(403).json({
        message: "Acceso denegado",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        f.*,

        s.nombre AS servicio_nombre,
        s.codigo_servicio,
        s.duracion,
        s.frecuencia,
        s.observaciones AS servicio_observaciones,

        c.nombre AS centro_nombre,
        c.codigo AS centro_codigo,
        c.direccion AS centro_direccion,
        c.uid_nfc
      FROM fichajes f
      LEFT JOIN servicios s
        ON s.id = f.servicio_id
      LEFT JOIN centros c
        ON c.id = f.centro_id
      WHERE
        f.empleado_id = ?
        AND f.tipo = 'En curso'
      LIMIT 1
      `,
      [req.user.id],
    );

    if (rows.length === 0) {
      return res.json(null);
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener fichaje activo",
    });
  }
};

// FINALIZAR FICHAJE
const finalizarFichaje = async (req, res) => {
  try {
    const { id } = req.params;
    const { uid } = req.body;

    // Buscar el fichaje
    const [fichajes] = await db.query(
      `
      SELECT
        centro_id,
        empleado_id,
        tipo
      FROM fichajes
      WHERE id = ?
      `,
      [id],
    );

    if (!fichajes.length) {
      return res.status(404).json({
        message: "Fichaje no encontrado",
      });
    }

    const fichaje = fichajes[0];

    if (String(fichaje.empleado_id) !== String(req.user.id)) {
      return res.status(403).json({
        message: "Este fichaje no pertenece al empleado.",
      });
    }

    if (fichaje.tipo === "Finalizado") {
      return res.status(400).json({
        message: "El fichaje ya está finalizado",
      });
    }

    // Obtener el UID del centro
    const [centros] = await db.query(
      `
      SELECT uid_nfc
      FROM centros
      WHERE id = ?
      `,
      [fichaje.centro_id],
    );

    if (!centros.length) {
      return res.status(404).json({
        message: "Centro no encontrado",
      });
    }

    // Comprobar que la tarjeta es la correcta
    if (centros[0].uid_nfc !== uid) {
      return res.status(403).json({
        message: "La tarjeta NFC no pertenece a este centro",
      });
    }

    const [resultado] = await db.query(
      `
      UPDATE fichajes
      SET
        tipo = 'Finalizado',
        hora_fin = NOW()
      WHERE id = ?
        AND empleado_id = ?
        AND tipo = 'En curso'
      `,
      [id, req.user.id],
    );

    if (resultado.affectedRows === 0) {
      return res.status(400).json({
        message: "El fichaje ya está finalizado",
      });
    }

    res.json({
      message: "Fichaje finalizado correctamente",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al finalizar fichaje",
    });
  }
};

// FORZAR CIERRE DE FICHAJE DESDE ADMIN
const forzarCierreFichaje = async (req, res) => {
  try {
    const { id } = req.params;

    const [fichajes] = await db.query(
      `
      SELECT
        id,
        tipo,
        hora_fin
      FROM fichajes
      WHERE id = ?
      `,
      [id],
    );

    if (!fichajes.length) {
      return res.status(404).json({
        message: "Fichaje no encontrado",
      });
    }

    const fichaje = fichajes[0];

    if (fichaje.tipo === "Finalizado" || fichaje.hora_fin) {
      return res.status(400).json({
        message: "El fichaje ya está finalizado",
      });
    }

    await db.query(
      `
      UPDATE fichajes
      SET
        tipo = 'Finalizado',
        hora_fin = NOW()
      WHERE id = ?
      `,
      [id],
    );

    res.json({
      message: "Fichaje cerrado manualmente",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al cerrar el fichaje",
    });
  }
};

module.exports = {
  getFichajes,
  getUltimosEstadosEmpleados,
  iniciarFichaje,
  finalizarFichaje,
  getFichajeActivoEmpleado,
  forzarCierreFichaje,
};
