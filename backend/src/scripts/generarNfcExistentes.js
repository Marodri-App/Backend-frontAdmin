const db = require("../config/db");

function generarNfcCode() {
  return "CTR_" + Math.random().toString(36).substring(2, 10).toUpperCase();
}

async function main() {
  const [centros] = await db.query(`
    SELECT id
    FROM centros
    WHERE nfc_code IS NULL
  `);

  for (const centro of centros) {
    await db.query(
      `
      UPDATE centros
      SET nfc_code = ?
      WHERE id = ?
      `,
      [generarNfcCode(), centro.id],
    );
  }
  process.exit();
}

main();
