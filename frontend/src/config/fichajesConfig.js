export const fichajesConfig = {
  title: "Fichajes",

  endpoint: "fichajes",

  columns: [
    { key: "empleado_nombre_completo", label: "Empleado" },
    { key: "servicio_nombre", label: "Servicio" },
    { key: "centro_nombre", label: "Centro" },
    "tipo",
    { key: "hora_inicio", label: "Inicio" },
    { key: "hora_fin", label: "Final" },
    { key: "created_at", label: "Fecha de creación" },
  ],

  mapData: (item) => ({
    ...item,

    empleado_nombre_completo: `${item.empleado_nombre} ${item.empleado_apellidos || ""}`,

    created_at: item.created_at
      ? new Date(item.created_at).toLocaleDateString("es-ES")
      : "",

    hora_inicio: item.hora_inicio
      ? new Date(item.hora_inicio).toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "",

    hora_fin: item.hora_fin
      ? new Date(item.hora_fin).toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "",
  }),

  formFields: [],

  features: {
    create: false,
    edit: false,
    delete: false,
    pagination: true,
    search: true,
    exportExcel: true,
  },

  filters: [
    {
      name: "fecha",
      label: "Fecha",
      type: "dateRange",
      field: "created_at",
    },
  ],

  actions: [
    {
      label: "Forzar cierre",

      visible: (row) => row.hora_fin === null || row.hora_fin === "",

      confirm: true,

      confirmTitle: "Forzar cierre de fichaje",

      confirmMessage: (row) =>
        `¿Seguro que quieres finalizar manualmente el fichaje de ${row.empleado_nombre} ${row.empleado_apellidos || ""}?`,

      onClick: async (row, api) => {
        await api.put(`/fichajes/${row.id}/forzar-cierre`);
      },
    },
  ],
};
