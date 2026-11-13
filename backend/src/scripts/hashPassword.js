const bcrypt = require("bcrypt");
const db = require("../config/db");

async function hashPasswords() {
  try {
    // Traemos todos los usuarios
    const [usuarios] = await db.query("SELECT id, password FROM usuarios");

    for (const usuario of usuarios) {
      // Solo hasheamos si no está ya hasheada
      if (!usuario.password.startsWith("$2b$")) {
        const hash = await bcrypt.hash(usuario.password, 10);

        // Actualizamos la contraseña en la base de datos
        await db.query("UPDATE usuarios SET password = ? WHERE id = ?", [
          hash,
          usuario.id,
        ]);
      }
    }
    process.exit(0);
  } catch (error) {
    console.error("Error al hashear contraseñas:", error);
    process.exit(1);
  }
}

hashPasswords();
