export const centrosConfig = {
  title: "Centros de Trabajo",

  endpoint: "centros",

  columns: [
    { key: "codigo", label: "Código" },
    "nombre",
    {
      key: "direccion",
      label: "Dirección",
    },
    {
      key: "tipo_cliente",
      label: "Tipo",
    },
    {
      key: "telefono",
      label: "Teléfono",
    },
    "observaciones",
    {
      key: "created_at",
      label: "Fecha de creación",
    },
  ],

  formFields: [
    {
      name: "codigo",
      label: "Código",
    },

    {
      name: "nombre",
      label: "Nombre",
    },

    {
      name: "direccion_structurada",
      label: "Dirección",
      type: "addressGroup",
      fullWidth: true,
    },

    {
      name: "tipo_cliente",
      label: "Tipo",
      type: "select",
      options: [
        {
          value: "recurrente",
          label: "Recurrente",
        },
        {
          value: "puntual",
          label: "Puntual",
        },
      ],
    },

    {
      name: "telefono",
      label: "Teléfono",
      type: "tel",
    },

    {
      name: "observaciones",
      label: "Observaciones",
      type: "textarea",
      fullWidth: true,
    },
  ],

  mapData: (centro) => {
    const fecha = centro.created_at
      ? new Date(centro.created_at).toLocaleDateString("es-ES")
      : "";

    return {
      ...centro,
      created_at: fecha,
    };
  },

  features: {
    search: true,
    pagination: true,
    exportExcel: true,
  },

  afterCreateAction: {
    label: "Grabar tarjeta NFC después de crear el centro",

    onClick: async ({ response }) => {
      const centro = response?.centro || null;

      if (!centro?.id || !centro?.uid_nfc) {
        return {
          title: "Error",
          message:
            "El centro se ha creado, pero no se pudieron obtener sus datos NFC.",
        };
      }

      try {
        const statusRes = await fetch("http://127.0.0.1:3210/status");

        if (!statusRes.ok) {
          throw new Error("Servicio NFC local no disponible");
        }

        const status = await statusRes.json();

        if (!status.readerConnected) {
          return {
            title: "Lector NFC no encontrado",
            message:
              "El centro se ha creado correctamente, pero no se ha detectado ningún lector NFC conectado.",
          };
        }
      } catch (error) {
        console.error(error);

        return {
          title: "Marodri NFC no disponible",
          message:
            "El centro se ha creado correctamente, pero el servicio Marodri NFC no está instalado o no se está ejecutando.",
        };
      }

      try {
        const res = await fetch("http://127.0.0.1:3210/write", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: centro.uid_nfc,
          }),
        });

        const data = await res.json();

        if (res.ok && data.ok) {
          return {
            title: "NFC guardado",
            message:
              "El centro se ha creado y la tarjeta NFC se ha escrito correctamente.",
          };
        }

        if (data.message === "No hay lector NFC conectado") {
          return {
            title: "Lector NFC no encontrado",
            message:
              "El centro se ha creado correctamente, pero no se ha detectado ningún lector NFC conectado.",
          };
        }

        if (data.message === "Ya hay una escritura NFC en curso") {
          return {
            title: "Escritura NFC en curso",
            message:
              "El centro se ha creado correctamente, pero ya hay una escritura NFC en curso.",
          };
        }

        return {
          title: "Error",
          message:
            "El centro se ha creado, pero no se pudo escribir la tarjeta NFC.",
        };
      } catch (error) {
        console.error(error);

        return {
          title: "Error",
          message:
            "El centro se ha creado, pero no se pudo escribir la tarjeta NFC.",
        };
      }
    },
  },

  actions: [
    {
      label: "Geolocalizar",

      onClick: async (row, api) => {
        await api.post(`/centros/geocode/${row.id}`);
      },
    },
  ],
};
