
const db = require("../config/db");
const crypto = require("crypto");

function obtenerProvinciaPorCodigoPostal(codigoPostal) {
  if (!codigoPostal) {
    return "";
  }

  const codigo = String(codigoPostal).trim();

  if (!/^\d{5}$/.test(codigo)) {
    return "";
  }

  const provincias = {
    "01": "Álava",
    "02": "Albacete",
    "03": "Alicante",
    "04": "Almería",
    "05": "Ávila",
    "06": "Badajoz",
    "07": "Illes Balears",
    "08": "Barcelona",
    "09": "Burgos",
    10: "Cáceres",
    11: "Cádiz",
    12: "Castellón",
    13: "Ciudad Real",
    14: "Córdoba",
    15: "A Coruña",
    16: "Cuenca",
    17: "Girona",
    18: "Granada",
    19: "Guadalajara",
    20: "Gipuzkoa",
    21: "Huelva",
    22: "Huesca",
    23: "Jaén",
    24: "León",
    25: "Lleida",
    26: "La Rioja",
    27: "Lugo",
    28: "Madrid",
    29: "Málaga",
    30: "Murcia",
    31: "Navarra",
    32: "Ourense",
    33: "Asturias",
    34: "Palencia",
    35: "Las Palmas",
    36: "Pontevedra",
    37: "Salamanca",
    38: "Santa Cruz de Tenerife",
    39: "Cantabria",
    40: "Segovia",
    41: "Sevilla",
    42: "Soria",
    43: "Tarragona",
    44: "Teruel",
    45: "Toledo",
    46: "Valencia",
    47: "Valladolid",
    48: "Bizkaia",
    49: "Zamora",
    50: "Zaragoza",
    51: "Ceuta",
    52: "Melilla",
  };

  return provincias[codigo.substring(0, 2)] || "";
}

// VALIDAR DIRECCIÓN ESTRUCTURADA
async function validarDireccion({
  calle,
  numero,
  barrio,
  codigo_postal,
  ciudad,
  provincia,
}) {
  try {
    if (!calle || !ciudad) {
      return null;
    }

    const apiKey = process.env.GEOAPIFY_API_KEY;

    if (!apiKey) {
      throw new Error("GEOAPIFY_API_KEY no configurada");
    }

    const params = new URLSearchParams({
      street: calle,
      city: ciudad,
      country: "España",
      format: "json",
      limit: "1",
      lang: "es",
      apiKey,
    });

    if (numero) {
      params.set("housenumber", numero);
    }

    if (codigo_postal) {
      params.set("postcode", codigo_postal);
    }

    if (provincia) {
      params.set("state", provincia);
    }

    const url = `https://api.geoapify.com/v1/geocode/search?${params.toString()}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Error Geoapify: ${response.status}`);
    }

    const data = await response.json();

    if (!data.results?.length) {
      return null;
    }

    const resultado = data.results[0];

    const calleNormalizada = resultado.street || calle;

    const numeroNormalizado = resultado.housenumber || numero || "";

    const barrioNormalizado =
      resultado.suburb || resultado.district || barrio || "";

    const cpNormalizado = resultado.postcode || codigo_postal || "";

    const ciudadNormalizada =
      resultado.city || resultado.municipality || ciudad;

    const provinciaNormalizada =
      obtenerProvinciaPorCodigoPostal(cpNormalizado) ||
      resultado.county ||
      resultado.state ||
      provincia ||
      "";

    const direccion =
      resultado.formatted ||
      [
        numeroNormalizado
          ? `${calleNormalizada}, ${numeroNormalizado}`
          : calleNormalizada,
        barrioNormalizado,
        cpNormalizado
          ? `${cpNormalizado} ${ciudadNormalizada}`
          : ciudadNormalizada,
        provinciaNormalizada,
        "España",
      ]
        .filter(Boolean)
        .join(", ");

    return {
      calle: calleNormalizada,
      numero: numeroNormalizado,
      barrio: barrioNormalizado,
      codigo_postal: cpNormalizado,
      ciudad: ciudadNormalizada,
      provincia: provinciaNormalizada,
      direccion,
      latitud: resultado.lat,
      longitud: resultado.lon,
    };
  } catch (error) {
    console.error("Error validando dirección:", error);
    return null;
  }
}

// GEOCODING DE UN CENTRO EXISTENTE
async function geocodeDireccion(direccion) {
  try {
    const apiKey = process.env.GEOAPIFY_API_KEY;

    if (!apiKey) {
      throw new Error("GEOAPIFY_API_KEY no configurada");
    }

    const params = new URLSearchParams({
      text: direccion,
      filter: "countrycode:es",
      format: "json",
      limit: "1",
      lang: "es",
      apiKey,
    });

    const url = `https://api.geoapify.com/v1/geocode/search?${params.toString()}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Error Geoapify: ${response.status}`);
    }

    const data = await response.json();

    if (!data.results?.length) {
      return null;
    }

    return {
      lat: data.results[0].lat,
      lon: data.results[0].lon,
    };
  } catch (error) {
    console.error("Error geocoding:", error);
    return null;
  }
}

// GENERAR UID NFC
function generarNfcCode() {
  return "CTR_" + crypto.randomBytes(12).toString("hex").toUpperCase();
}

// BUSCAR DIRECCIONES
exports.buscarDirecciones = async (req, res) => {
  try {
    const { q, ciudad } = req.query;

    if (!q || q.trim().length < 3) {
      return res.json([]);
    }

    const apiKey = process.env.GEOAPIFY_API_KEY;

    if (!apiKey) {
      throw new Error("GEOAPIFY_API_KEY no configurada");
    }

    const texto = [q.trim(), ciudad?.trim()].filter(Boolean).join(", ");

    const params = new URLSearchParams({
      text: texto,
      filter: "countrycode:es",
      format: "json",
      limit: "6",
      lang: "es",
      apiKey,
    });

    const url = `https://api.geoapify.com/v1/geocode/autocomplete?${params.toString()}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Error Geoapify: ${response.status}`);
    }

    const data = await response.json();

    const resultados = (data.results || [])
      .map((item) => {
        const calle = item.street || "";

        if (!calle) {
          return null;
        }

        const barrio = item.suburb || item.district || "";

        const ciudadResultado = item.city || item.municipality || "";

        const provincia =
          obtenerProvinciaPorCodigoPostal(item.postcode) ||
          item.county ||
          item.state ||
          "";

        return {
          place_id: item.place_id,
          calle,
          numero: item.housenumber || "",
          barrio,
          codigo_postal: item.postcode || "",
          ciudad: ciudadResultado,
          provincia,
          latitud: item.lat,
          longitud: item.lon,
          display_name: item.formatted,
        };
      })
      .filter(Boolean);

    res.json(resultados);
  } catch (error) {
    console.error("Error buscando direcciones:", error);

    res.status(500).json({
      message: "Error al buscar direcciones",
    });
  }
};

// VALIDAR DIRECCIÓN DESDE EL FORMULARIO
exports.validarDireccionCentro = async (req, res) => {
  try {
    const { calle, numero, barrio, codigo_postal, ciudad, provincia } =
      req.body;

    const resultado = await validarDireccion({
      calle,
      numero,
      barrio,
      codigo_postal,
      ciudad,
      provincia,
    });

    if (!resultado) {
      return res.status(400).json({
        message:
          "No se ha podido validar la dirección. Revisa los datos introducidos.",
      });
    }

    res.json({
      ok: true,
      ...resultado,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al validar la dirección",
    });
  }
};

// GET CENTROS
exports.getCentros = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM centros ORDER BY created_at DESC",
    );

    res.json(rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al obtener centros",
    });
  }
};

// CREAR CENTRO
exports.createCentro = async (req, res) => {
  const {
    codigo,
    nombre,
    calle,
    numero,
    barrio,
    codigo_postal,
    ciudad,
    provincia,
    tipo_cliente,
    telefono,
    observaciones,
    uid_nfc,
  } = req.body;

  try {
    const direccionValidada = await validarDireccion({
      calle,
      numero,
      barrio,
      codigo_postal,
      ciudad,
      provincia,
    });

    if (!direccionValidada) {
      return res.status(400).json({
        message: "La dirección introducida no se ha podido validar.",
      });
    }

    const nfc = uid_nfc || generarNfcCode();

    const [result] = await db.query(
      `
        INSERT INTO centros
      (
        codigo,
        nombre,
        calle,
        numero,
        barrio,
        codigo_postal,
        ciudad,
        provincia,
        direccion,
        tipo_cliente,
        telefono,
        observaciones,
        latitud,
        longitud,
        uid_nfc
      )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        codigo,
        nombre,
        direccionValidada.calle,
        direccionValidada.numero || null,
        direccionValidada.barrio,
        direccionValidada.codigo_postal,
        direccionValidada.ciudad,
        direccionValidada.provincia,
        direccionValidada.direccion,
        tipo_cliente,
        telefono || null,
        observaciones || null,
        direccionValidada.latitud,
        direccionValidada.longitud,
        nfc,
      ],
    );

    res.json({
      message: "Centro creado correctamente",
      centro: {
        id: result.insertId,
        uid_nfc: nfc,
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al crear centro",
    });
  }
};

// UPDATE CENTRO
exports.updateCentro = async (req, res) => {
  const { id } = req.params;

  const {
    codigo,
    nombre,
    calle,
    numero,
    barrio,
    codigo_postal,
    ciudad,
    provincia,
    tipo_cliente,
    telefono,
    observaciones,
    uid_nfc,
  } = req.body;

  try {
    const [centros] = await db.query(
      `
        SELECT *
        FROM centros
        WHERE id=?
        `,
      [id],
    );

    if (!centros.length) {
      return res.status(404).json({
        message: "Centro no encontrado",
      });
    }

    const actual = centros[0];

    const direccionModificada =
      calle !== actual.calle ||
      String(numero || "") !== String(actual.numero || "") ||
      String(barrio || "") !== String(actual.barrio || "") ||
      String(codigo_postal) !== String(actual.codigo_postal) ||
      ciudad !== actual.ciudad ||
      provincia !== actual.provincia;

    let datosDireccion = {
      calle: actual.calle,
      numero: actual.numero,
      barrio: actual.barrio,
      codigo_postal: actual.codigo_postal,
      ciudad: actual.ciudad,
      provincia: actual.provincia,
      direccion: actual.direccion,
      latitud: actual.latitud,
      longitud: actual.longitud,
    };

    if (direccionModificada) {
      const validada = await validarDireccion({
        calle,
        numero,
        barrio,
        codigo_postal,
        ciudad,
        provincia,
      });

      if (!validada) {
        return res.status(400).json({
          message: "La nueva dirección no se ha podido validar.",
        });
      }

      datosDireccion = validada;
    }

    await db.query(
      `
        UPDATE centros
      SET
        codigo=?,
        nombre=?,
        calle=?,
        numero=?,
        barrio=?,
        codigo_postal=?,
        ciudad=?,
        provincia=?,
        direccion=?,
        tipo_cliente=?,
        telefono=?,
        observaciones=?,
        latitud=?,
        longitud=?,
        uid_nfc=?
      WHERE id=?
      `,
      [
        codigo,
        nombre,
        datosDireccion.calle,
        datosDireccion.numero || null,
        datosDireccion.barrio,
        datosDireccion.codigo_postal,
        datosDireccion.ciudad,
        datosDireccion.provincia,
        datosDireccion.direccion,
        tipo_cliente,
        telefono || null,
        observaciones || null,
        datosDireccion.latitud,
        datosDireccion.longitud,
        uid_nfc || actual.uid_nfc || null,
        id,
      ],
    );

    res.json({
      message: "Centro actualizado",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al actualizar centro",
    });
  }
};

// DELETE CENTRO
exports.deleteCentro = async (req, res) => {
  const { id } = req.params;

  try {
    await db.query("DELETE FROM centros WHERE id=?", [id]);

    res.json({
      message: "Centro eliminado",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al eliminar centro",
    });
  }
};

// GEOCODIFICAR 1 CENTRO
exports.geocodificarCentro = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query(
      "SELECT id, direccion FROM centros WHERE id=?",
      [id],
    );

    if (!rows.length) {
      return res.status(404).json({
        message: "Centro no encontrado",
      });
    }

    const coords = await geocodeDireccion(rows[0].direccion);

    if (!coords) {
      return res.status(400).json({
        message: "No se pudo geocodificar la dirección",
      });
    }

    await db.query(
      `
        UPDATE centros
        SET latitud=?, longitud=?
        WHERE id=?
        `,
      [coords.lat, coords.lon, id],
    );

    res.json({
      message: "Centro geocodificado correctamente",
      latitud: coords.lat,
      longitud: coords.lon,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al geocodificar centro",
    });
  }
};

// REGENERAR UID NFC
exports.regenerarNfc = async (req, res) => {
  try {
    const { id } = req.params;

    const uid_nfc = generarNfcCode();

    await db.query(
      `
        UPDATE centros
        SET uid_nfc=?
        WHERE id=?
        `,
      [uid_nfc, id],
    );

    res.json({
      uid_nfc,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al regenerar NFC",
    });
  }
};

// BUSCAR CENTRO POR UID NFC
exports.buscarCentroPorNFC = async (req, res) => {
  try {
    const { uid_nfc } = req.body || {};

    if (typeof uid_nfc !== "string" || !uid_nfc.trim()) {
      return res.status(400).json({
        message: "Código NFC inválido",
      });
    }

    const [centros] = await db.query(
      `
          SELECT *
          FROM centros
          WHERE uid_nfc=?
          LIMIT 1
          `,
      [uid_nfc],
    );

    if (!centros.length) {
      return res.status(404).json({
        message: "Centro no encontrado",
      });
    }

    const centro = centros[0];

    const [servicios] = await db.query(
      `
          SELECT
            id,
            codigo_servicio,
            nombre,
            duracion,
            frecuencia,
            observaciones
          FROM servicios
          WHERE centro_id=?
            AND visibilidad=true
          ORDER BY nombre ASC
          `,
      [centro.id],
    );

    res.json({
      centro,
      servicios,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Error al buscar centro",
    });
  }
};
