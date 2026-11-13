export const serviciosConfig = {
  title: "Servicios",

  endpoint: "servicios",

  columns: [
    { key: "codigo_servicio", label: "Código" },
    { key: "nombre_centro", label: "Centro" },
    { key: "nombre", label: "Nombre del servicio" },
    { key: "duracion", label: "Duración" },
    "frecuencia",
    "observaciones",
    { key: "estado_servicio", label: "Estado" },
    { key: "created_at", label: "Fecha de creación" },
  ],

  formFields: [
    {
      name: "codigo_servicio",
      label: "Código",
    },

    {
      name: "centro_id",
      label: "Centro",
      type: "select",
      endpoint: "centros",
      optionLabel: "nombre",
      optionValue: "id",
    },

    {
      name: "nombre",
      label: "Nombre del servicio",
    },

    {
      name: "duracion",
      label: "Duración",
      type: "number",
    },

    {
      name: "frecuencia",
      label: "Frecuencia",
      type: "select",
      options: [
        { value: "Diario", label: "Diario" },
        { value: "Semanal", label: "Semanal" },
        { value: "Mensual", label: "Mensual" },
        { value: "Trimestral", label: "Trimestral" },
        { value: "Semestral", label: "Semestral" },
        { value: "Anual", label: "Anual" },
      ],
    },

    {
      name: "observaciones",
      label: "Observaciones",
      type: "textarea",
    },
  ],

  mapData: (servicio) => {
    const fecha = servicio.created_at
      ? new Date(servicio.created_at).toLocaleDateString("es-ES")
      : "";

    return {
      ...servicio,

      estado_servicio:
        Number(servicio.visibilidad) === 1 ? "Activo" : "Inactivo",

      created_at: fecha,
    };
  },

  features: {
    search: true,
    pagination: true,
    exportExcel: true,
  },

  filters: [
    {
      name: "mostrarInactivos",
      label: "Mostrar solo servicios inactivos",
      type: "checkbox",

      filterFn: (servicio, mostrarInactivos) => {
        if (mostrarInactivos) {
          return Number(servicio.visibilidad) === 0;
        }

        return Number(servicio.visibilidad) === 1;
      },
    },
  ],

  actions: [
    {
      label: "Activar / Desactivar",

      confirm: true,

      confirmTitle: "Cambiar estado del servicio",

      confirmMessage: (row) =>
        Number(row.visibilidad) === 1
          ? "¿Seguro que quieres desactivar este servicio?"
          : "¿Seguro que quieres activar este servicio?",

      onClick: async (row, api) => {
        const nuevaVisibilidad = Number(row.visibilidad) === 1 ? 0 : 1;

        await api.put(`/servicios/visible/${row.id}`, {
          visibilidad: nuevaVisibilidad,
        });
      },
    },
  ],
};
