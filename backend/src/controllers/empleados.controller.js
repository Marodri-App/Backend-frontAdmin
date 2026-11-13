const db = require("../config/db");
const bcrypt = require("bcrypt");
const crypto = require("crypto");

//Generar contraseña
function generarPassword(longitud = 8) {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let password = "";

  for (let i = 0; i < longitud; i++) {
    const randomIndex = crypto.randomInt(chars.length);
    password += chars[randomIndex];
  }

  return password;
}

// CALCULAR ESTADO EMPLEADO
function calcularEstadoEmpleado(ultimoFichaje) {
  if (!ultimoFichaje) return "rojo";

  // fichaje abierto
  if (!ultimoFichaje.hora_fin) return "amarillo";

  const fin = new Date(ultimoFichaje.hora_fin);
  const ahora = new Date();

  const diffHoras = (ahora - fin) / (1000 * 60 * 60);

  return diffHoras > 8 ? "rojo" : "verde";
}

//EMPLEADOS
exports.getEmpleados = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, codigo, nombre, apellidos, email, telefono, horas_trabajadas, salario, latitud, longitud, activo, created_at FROM usuarios WHERE tipo='empleado'",
    );

    const [fichajes] = await db.query(`
      SELECT *
      FROM fichajes
      ORDER BY created_at DESC
    `);

    const empleadosConEstado = rows.map((emp) => {
      const ultimoFichaje = fichajes.find((f) => f.empleado_id === emp.id);

      return {
        ...emp,
        estado: calcularEstadoEmpleado(ultimoFichaje),
        ultimo_fichaje: ultimoFichaje || null,
      };
    });

    res.json(empleadosConEstado);
  } catch (error) {
    res.status(500).json({ message: "Error al obtener empleados" });
  }
};

exports.createEmpleado = async (req, res) => {
  try {
    const { codigo, nombre, apellidos, email, telefono, salario } = req.body;

    // 🔑 generar password automática
    const passwordPlano = generarPassword();
    const hash = await bcrypt.hash(passwordPlano, 10);

    await db.query(
      `INSERT INTO usuarios
      (tipo, codigo, nombre, apellidos, email, password, telefono, salario, activo)
      VALUES ('empleado', ?, ?, ?, ?, ?, ?, ?, 1)`,
      [codigo, nombre, apellidos, email, hash, telefono || null, salario || 0],
    );

    res.json({
      message: "Empleado creado",
      codigo,
      password: passwordPlano,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear empleado" });
  }
};

exports.updateEmpleado = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      codigo,
      nombre,
      apellidos,
      email,
      telefono,
      salario,
      horas_trabajadas,
      resetPassword,
    } = req.body;

    const campos = [];
    const valores = [];

    let nuevaPassword = null;

    if (codigo) {
      campos.push("codigo=?");
      valores.push(codigo);
    }

    if (nombre) {
      campos.push("nombre=?");
      valores.push(nombre);
    }

    if (apellidos) {
      campos.push("apellidos=?");
      valores.push(apellidos);
    }

    if (email) {
      campos.push("email=?");
      valores.push(email);
    }

    if (telefono !== undefined) {
      campos.push("telefono=?");
      valores.push(telefono || null);
    }

    if (salario !== undefined) {
      campos.push("salario=?");
      valores.push(salario);
    }

    if (horas_trabajadas !== undefined) {
      campos.push("horas_trabajadas=?");
      valores.push(horas_trabajadas);
    }

    // Solo si se solicita explícitamente
    if (
      resetPassword === true ||
      resetPassword === "true" ||
      resetPassword === 1 ||
      resetPassword === "1"
    ) {
      nuevaPassword = generarPassword();

      const hash = await bcrypt.hash(nuevaPassword, 10);

      campos.push("password=?");
      valores.push(hash);
    }

    if (campos.length === 0) {
      return res.status(400).json({ message: "No hay campos para actualizar" });
    }

    valores.push(id);

    await db.query(
      `UPDATE usuarios SET ${campos.join(", ")} WHERE id=? AND tipo='empleado'`,
      valores,
    );

    res.json({
      message: "Empleado actualizado",
      ...(nuevaPassword && { password: nuevaPassword }),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al actualizar empleado" });
  }
};

exports.cambiarEstadoEmpleado = async (req, res) => {
  const { id } = req.params;
  const { activo } = req.body;

  try {
    if (
      activo === false ||
      activo === 0 ||
      activo === "0" ||
      activo === "false"
    ) {
      await db.query(
        `UPDATE usuarios
         SET activo=0, email=NULL
         WHERE id=? AND tipo='empleado'`,
        [id],
      );
    } else {
      await db.query(
        `UPDATE usuarios
         SET activo=1
         WHERE id=? AND tipo='empleado'`,
        [id],
      );
    }

    res.json({
      message: "Estado del empleado actualizado",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al actualizar el estado del empleado",
    });
  }
};

exports.deleteEmpleado = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM usuarios WHERE id=? AND tipo='empleado'", [id]);
    res.json({ message: "Empleado eliminado" });
  } catch (error) {
    res.status(500).json({ message: "Error al eliminar empleado" });
  }
};

exports.actualizarUbicacion = async (req, res) => {
  try {
    if (req.user?.tipo !== "empleado") {
      return res.status(403).json({
        message: "Acceso denegado",
      });
    }

    const { latitud, longitud } = req.body || {};

    if (
      latitud === null ||
      longitud === null ||
      !Number.isFinite(Number(latitud)) ||
      !Number.isFinite(Number(longitud)) ||
      Number(latitud) < -90 ||
      Number(latitud) > 90 ||
      Number(longitud) < -180 ||
      Number(longitud) > 180
    ) {
      return res.status(400).json({
        message: "Coordenadas inválidas",
      });
    }

    const [resultado] = await db.query(
      `
      UPDATE usuarios
      SET latitud = ?, longitud = ?
      WHERE id = ? AND tipo = 'empleado' AND activo = 1
      `,
      [Number(latitud), Number(longitud), req.user.id],
    );

    if (resultado.affectedRows === 0) {
      return res.status(403).json({
        message: "Empleado no autorizado",
      });
    }

    res.json({
      message: "Ubicación actualizada",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al actualizar ubicación",
    });
  }
};

// ================= ADMINS =================

exports.getAdmins = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, tipo, codigo, nombre, apellidos, email, telefono, horas_trabajadas, salario, latitud, longitud, created_at FROM usuarios WHERE tipo='admin'",
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Error al obtener admins" });
  }
};

exports.createAdmin = async (req, res) => {
  try {
    const { codigo, nombre, apellidos, email, password } = req.body;

    const hash = await bcrypt.hash(password, 10);

    await db.query(
      `INSERT INTO usuarios (tipo, codigo, nombre, apellidos, email, password)
       VALUES ('admin', ?, ?, ?, ?, ?)`,
      [codigo, nombre, apellidos, email, hash],
    );

    res.json({ message: "Admin creado", codigo });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear admin" });
  }
};

exports.updateAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { codigo, nombre, apellidos, email, password } = req.body;

    const campos = [];
    const valores = [];

    if (codigo) {
      campos.push("codigo=?");
      valores.push(codigo);
    }

    if (nombre) {
      campos.push("nombre=?");
      valores.push(nombre);
    }

    if (apellidos) {
      campos.push("apellidos=?");
      valores.push(apellidos);
    }

    if (email) {
      campos.push("email=?");
      valores.push(email);
    }

    if (password) {
      const hash = await bcrypt.hash(password, 10);
      campos.push("password=?");
      valores.push(hash);
    }

    if (campos.length === 0) {
      return res.status(400).json({ message: "No hay campos para actualizar" });
    }

    valores.push(id);

    await db.query(
      `UPDATE usuarios SET ${campos.join(", ")} WHERE id=? AND tipo='admin'`,
      valores,
    );

    res.json({ message: "Admin actualizado" });
  } catch (error) {
    res.status(500).json({ message: "Error al actualizar admin" });
  }
};

exports.deleteAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM usuarios WHERE id=? AND tipo='admin'", [id]);
    res.json({ message: "Admin eliminado" });
  } catch (error) {
    res.status(500).json({ message: "Error al eliminar admin" });
  }
};
