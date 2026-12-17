const jwt = require("jsonwebtoken");
const db = require("../config/db");

const verifyToken = async (req, res, next) => {
  let token = req.cookies?.token;

  // Si no hay cookie, comprobar Authorization: Bearer xxxx
  if (!token) {
    const authHeader = req.headers.authorization;

    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
  }

  if (!token) {
    return res.status(401).json({ message: "No autorizado" });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ message: "Token inválido" });
  }

  try {
    if (decoded.tipo !== "admin" && decoded.tipo !== "empleado") {
      return res.status(403).json({
        message: "Tipo de usuario no autorizado",
      });
    }

    const [rows] = await db.query(
      `
      SELECT id
      FROM usuarios
      WHERE id = ?
        AND tipo = ?
        AND activo = 1
      LIMIT 1
      `,
      [decoded.id, decoded.tipo],
    );

    if (rows.length === 0) {
      return res.status(403).json({
        message:
          decoded.tipo === "empleado"
            ? "Empleado inactivo o no encontrado"
            : "Administrador inactivo o no encontrado",
      });
    }

    req.user = decoded;

    next();
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error al verificar usuario",
    });
  }
};

module.exports = verifyToken;
