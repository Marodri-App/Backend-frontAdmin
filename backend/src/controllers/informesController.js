const db = require("../config/db");

// OBTENER MES ANTERIOR
function obtenerMesAnterior() {
  const fecha = new Date();

  let mes = fecha.getMonth();
  let ano = fecha.getFullYear();

  if (mes === 0) {
    mes = 12;
    ano--;
  }

  return {
    mes,
    ano,
  };
}

// VALIDAR MES Y AÑO
function validarMesAno(mes, ano) {
  const mesNumero = Number(mes);
  const anoNumero = Number(ano);

  if (!Number.isInteger(mesNumero) || mesNumero < 1 || mesNumero > 12) {
    return false;
  }

  if (!Number.isInteger(anoNumero) || anoNumero < 2000) {
    return false;
  }

  const fechaActual = new Date();

  const mesActual = fechaActual.getMonth() + 1;
  const anoActual = fechaActual.getFullYear();

  if (
    anoNumero > anoActual ||
    (anoNumero === anoActual && mesNumero >= mesActual)
  ) {
    return false;
  }

  return true;
}

// PROCESAR CIERRE DE MES
async function procesarCierreMes(mes, ano, { permitirExistente = false } = {}) {
  mes = Number(mes);
  ano = Number(ano);

  if (!validarMesAno(mes, ano)) {
    throw new Error("Mes o año no válidos");
  }

  const connection = await db.getConnection();

  const lockName = `informes_cierre_${ano}_${mes}`;
  let lockAdquirido = false;

  try {
    // Evitar cierres simultáneos del mismo mes
    const [lockRows] = await connection.query(
      "SELECT GET_LOCK(?, 10) AS adquirido",
      [lockName],
    );

    if (lockRows[0]?.adquirido !== 1) {
      throw new Error("No se pudo obtener el bloqueo del cierre mensual");
    }

    lockAdquirido = true;

    await connection.beginTransaction();

    // Comprobar si ya existen informes del mes
    const [informesExistentes] = await connection.query(
      `
        SELECT COUNT(*) AS total
        FROM historico_horas
        WHERE mes = ?
          AND ano = ?
        `,
      [mes, ano],
    );

    if (Number(informesExistentes[0].total) > 0 && !permitirExistente) {
      await connection.rollback();

      return {
        cerrado: false,
        yaCerrado: true,
        mes,
        ano,
      };
    }

    // Comprobar fichajes abiertos del mes
    const [fichajesAbiertos] = await connection.query(
      `
        SELECT
          f.id,
          f.empleado_id,
          f.hora_inicio,
          u.nombre,
          u.apellidos
        FROM fichajes f
        LEFT JOIN usuarios u
          ON u.id = f.empleado_id
        WHERE
          f.tipo = 'En curso'
          AND YEAR(f.hora_inicio) = ?
          AND MONTH(f.hora_inicio) = ?
        `,
      [ano, mes],
    );

    if (fichajesAbiertos.length > 0) {
      await connection.rollback();

      const error = new Error("Existen fichajes sin finalizar en el mes.");

      error.code = "FICHAJES_ABIERTOS";
      error.fichajesAbiertos = fichajesAbiertos;

      throw error;
    }

    // Calcular horas reales desde los fichajes
    const [empleados] = await connection.query(
      `
        SELECT
          u.id,
          u.codigo,
          u.nombre,
          u.apellidos,
          u.salario,

          COALESCE(
            SUM(
              TIMESTAMPDIFF(
                SECOND,
                f.hora_inicio,
                f.hora_fin
              )
            ) / 3600,
            0
          ) AS horas_trabajadas

        FROM usuarios u

        LEFT JOIN fichajes f
          ON f.empleado_id = u.id
          AND f.tipo = 'Finalizado'
          AND f.hora_inicio IS NOT NULL
          AND f.hora_fin IS NOT NULL
          AND YEAR(f.hora_inicio) = ?
          AND MONTH(f.hora_inicio) = ?

        WHERE u.tipo = 'empleado'
          AND (u.activo = 1 OR f.id IS NOT NULL)

        GROUP BY
          u.id,
          u.codigo,
          u.nombre,
          u.apellidos,
          u.salario
        `,
      [ano, mes],
    );

    let informesGenerados = 0;

    for (const emp of empleados) {
      const horas = Number(Number(emp.horas_trabajadas || 0).toFixed(2));

      const salario = Number(emp.salario || 0);

      const precio_hora = horas > 0 ? Number((salario / horas).toFixed(2)) : 0;

      await connection.query(
        `
        INSERT INTO historico_horas
        (
          usuario_id,
          codigo_empleado,
          nombre,
          apellidos,
          horas_trabajadas,
          salario,
          precio_hora,
          mes,
          ano
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)

        ON DUPLICATE KEY UPDATE
          codigo_empleado =
            VALUES(codigo_empleado),

          nombre =
            VALUES(nombre),

          apellidos =
            VALUES(apellidos),

          horas_trabajadas =
            VALUES(horas_trabajadas),

          salario =
            VALUES(salario),

          precio_hora =
            VALUES(precio_hora)
        `,
        [
          emp.id,
          emp.codigo,
          emp.nombre,
          emp.apellidos,
          horas,
          salario,
          precio_hora,
          mes,
          ano,
        ],
      );

      informesGenerados++;
    }

    await connection.commit();

    return {
      cerrado: true,
      yaCerrado: false,
      mes,
      ano,
      informesGenerados,
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      console.error("Error haciendo rollback:", rollbackError);
    }

    throw error;
  } finally {
    if (lockAdquirido) {
      try {
        await connection.query("SELECT RELEASE_LOCK(?)", [lockName]);
      } catch (lockError) {
        console.error("Error liberando bloqueo de cierre:", lockError);
      }
    }

    connection.release();
  }
}

// CERRAR MES MANUALMENTE
exports.cerrarMes = async (req, res) => {
  try {
    let { mes, ano } = req.body || {};

    // Si no se especifica nada, se cierra el mes anterior
    if (mes === undefined || ano === undefined) {
      const anterior = obtenerMesAnterior();

      mes = anterior.mes;
      ano = anterior.ano;
    }

    const resultado = await procesarCierreMes(mes, ano);

    if (resultado.yaCerrado) {
      return res.status(400).json({
        message: "Ese mes ya está cerrado.",
        mes: resultado.mes,
        ano: resultado.ano,
      });
    }

    res.json({
      message: "Mes cerrado correctamente",

      mes: resultado.mes,

      ano: resultado.ano,

      informes_generados: resultado.informesGenerados,
    });
  } catch (error) {
    console.error(error);

    if (error.code === "FICHAJES_ABIERTOS") {
      return res.status(400).json({
        message:
          "No se puede cerrar el mes porque existen fichajes sin finalizar.",

        fichajes_abiertos: error.fichajesAbiertos,
      });
    }

    res.status(500).json({
      message: "Error al cerrar mes",
    });
  }
};

// CIERRE AUTOMÁTICO DEL MES ANTERIOR
exports.cerrarMesAutomatico = async () => {
  const { mes, ano } = obtenerMesAnterior();

  try {
    const resultado = await procesarCierreMes(mes, ano);

    if (resultado.yaCerrado) {
      return;
    }

    console.log(
      `[Informes] Cierre automático ${mes}/${ano} completado. Informes: ${resultado.informesGenerados}`,
    );
  } catch (error) {
    if (error.code === "FICHAJES_ABIERTOS") {
      console.warn(
        `[Informes] No se puede cerrar ${mes}/${ano}: existen ${error.fichajesAbiertos.length} fichajes abiertos`,
      );

      return;
    }

    console.error("[Informes] Error en cierre automático:", error);
  }
};

// OBTENER HISTÓRICO
exports.getInformes = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
      SELECT *
      FROM historico_horas
      ORDER BY
        ano DESC,
        mes DESC,
        apellidos ASC,
        nombre ASC
      `,
    );

    res.json(rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener informes",
    });
  }
};