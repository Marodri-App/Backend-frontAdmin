const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

exports.login = async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: "Email y contraseña obligatorios",
    });
  }

  try {
    const [rows] = await db.query(
      "SELECT * FROM usuarios WHERE email = ? AND tipo = 'admin'",
      [email],
    );

    if (rows.length === 0) {
      return res
        .status(401)
        .json({ message: "Email o contraseña incorrectos" });
    }

    const usuario = rows[0];

    const validPassword = await bcrypt.compare(password, usuario.password);

    if (!validPassword) {
      return res
        .status(401)
        .json({ message: "Email o contraseña incorrectos" });
    }

    if (Number(usuario.activo) !== 1) {
      return res.status(403).json({
        message: "Administrador inactivo",
      });
    }

    const token = jwt.sign(
      { id: usuario.id, tipo: usuario.tipo, nombre: usuario.nombre },
      process.env.JWT_SECRET,
      { expiresIn: "10h" },
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Strict",
      maxAge: 10 * 60 * 60 * 1000,
    });

    return res.json({
      message: "Login correcto",
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({ message: "Error en el login" });
  }
};

exports.me = (req, res) => {
  res.json({ user: req.user });
};

exports.logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "Strict",
  });

  return res.json({ message: "Logout correcto" });
};

exports.loginEmpleado = async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: "Email y contraseña obligatorios",
    });
  }

  try {
    const [rows] = await db.query(
      "SELECT * FROM usuarios WHERE email = ? AND tipo = 'empleado'",
      [email],
    );

    if (rows.length === 0) {
      return res
        .status(401)
        .json({ message: "Email o contraseña incorrectos" });
    }

    const usuario = rows[0];

    const validPassword = await bcrypt.compare(password, usuario.password);

    if (!validPassword) {
      return res
        .status(401)
        .json({ message: "Email o contraseña incorrectos" });
    }

    if (Number(usuario.activo) !== 1) {
      return res.status(403).json({
        message: "Empleado inactivo",
      });
    }

    const token = jwt.sign(
      {
        id: usuario.id,
        tipo: usuario.tipo,
        nombre: usuario.nombre,
      },
      process.env.JWT_SECRET,
      { expiresIn: "12h" },
    );

    return res.json({
      message: "Login empleado correcto",
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
      },
      token,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error en login empleado",
    });
  }
};
