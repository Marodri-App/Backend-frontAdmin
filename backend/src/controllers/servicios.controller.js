const db = require("../config/db");

// Obtener servicios
exports.getServicios = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, c.nombre AS nombre_centro
      FROM servicios s
      JOIN centros c ON s.centro_id = c.id
    `);

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener servicios" });
  }
};

// Crear servicio
exports.createServicio = async (req, res) => {
  const {
    centro_id,
    codigo_servicio,
    nombre,
    duracion,
    frecuencia,
    observaciones,
  } = req.body;

  try {
    await db.query(
      `INSERT INTO servicios
      (centro_id, codigo_servicio, nombre, duracion, frecuencia, observaciones, visibilidad)
      VALUES (?, ?, ?, ?, ?, ?, true)`,
      [centro_id, codigo_servicio, nombre, duracion, frecuencia, observaciones],
    );

    res.json({ message: "Servicio creado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear servicio" });
  }
};

// Actualizar servicio
exports.updateServicio = async (req, res) => {
  const { id } = req.params;

  const {
    centro_id,
    codigo_servicio,
    nombre,
    duracion,
    frecuencia,
    observaciones,
  } = req.body;

  try {
    await db.query(
      `UPDATE servicios
       SET centro_id=?,
           codigo_servicio=?,
           nombre=?,
           duracion=?,
           frecuencia=?,
           observaciones=?
       WHERE id=?`,
      [
        centro_id,
        codigo_servicio,
        nombre,
        duracion,
        frecuencia,
        observaciones,
        id,
      ],
    );

    res.json({ message: "Servicio actualizado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al actualizar servicio" });
  }
};

// Eliminar servicio
exports.deleteServicio = async (req, res) => {
  const { id } = req.params;

  try {
    await db.query("DELETE FROM servicios WHERE id=?", [id]);

    res.json({ message: "Servicio eliminado" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al eliminar servicio" });
  }
};

// Ocultar / mostrar servicio
exports.visibilidadServicio = async (req, res) => {
  const { id } = req.params;
  const { visibilidad } = req.body;

  try {
    await db.query(
      `UPDATE servicios
       SET visibilidad=?
       WHERE id=?`,
      [visibilidad, id],
    );

    res.json({
      message: "Visibilidad del servicio actualizada",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al actualizar la visibilidad del servicio",
    });
  }
};

// Obtener servicios visibles para la app
exports.getServiciosApp = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, c.nombre AS nombre_centro
      FROM servicios s
      JOIN centros c ON s.centro_id = c.id
      WHERE s.visibilidad = true
    `);

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener servicios" });
  }
};
