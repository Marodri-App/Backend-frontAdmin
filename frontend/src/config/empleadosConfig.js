export const empleadosConfig = {
  title: "Empleados",

  endpoint: "empleados",

  columns: [
    { key: "codigo", label: "Código" },
    "nombre",
    "apellidos",
    "email",
    { key: "telefono", label: "Teléfono" },
    { key: "salario", label: "Salario" },
    { key: "geolocalizacion", label: "GPS" },
    { key: "estado_empleado", label: "Estado" },
    { key: "created_at", label: "Fecha de creación" },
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
      name: "apellidos",
      label: "Apellidos",
    },
    {
      name: "email",
      label: "Email",
      type: "email",
    },
    {
      name: "telefono",
      label: "Teléfono",
      type: "tel",
    },
    {
      name: "salario",
      label: "Salario",
      type: "number",
    },
  ],

  mapData: (emp) => {
    const lat = Number(emp.latitud);
    const lng = Number(emp.longitud);

    const gpsActivo =
      emp.latitud !== null &&
      emp.longitud !== null &&
      emp.latitud !== "" &&
      emp.longitud !== "" &&
      !Number.isNaN(lat) &&
      !Number.isNaN(lng);

    const fecha = emp.created_at
      ? new Date(emp.created_at).toLocaleDateString("es-ES")
      : "";

    return {
      ...emp,

      geolocalizacion: gpsActivo ? "Activo" : "Inactivo",

      estado_empleado: Number(emp.activo) === 1 ? "Activo" : "Inactivo",

      created_at: fecha,
    };
  },

  features: {
    search: true,
    pagination: true,
    exportExcel: true,
    passwordEditOptional: true,
  },

  filters: [
    {
      name: "mostrarInactivos",
      label: "Mostrar solo empleados inactivos",
      type: "checkbox",

      filterFn: (empleado, mostrarInactivos) => {
        if (mostrarInactivos) {
          return Number(empleado.activo) === 0;
        }

        return Number(empleado.activo) === 1;
      },
    },
  ],

  actions: [
    {
      label: "Activar / Desactivar",

      confirm: (row) => Number(row.activo) === 1,

      confirmTitle: "Cambiar estado del empleado",

      confirmMessage: () =>
        "¿Seguro que quieres marcar este empleado como inactivo?",

      editBeforeAction: (row) => Number(row.activo) === 0,

      requiredFields: ["email"],

      onClick: async (row, api) => {
        const nuevoEstado = Number(row.activo) === 1 ? 0 : 1;

        await api.put(`/empleados/activo/${row.id}`, {
          activo: nuevoEstado,
        });
      },
    },
  ],
};
