export const adminsConfig = {
  title: "Administradores",

  endpoint: "empleados/admin",

  columns: [
    {
      key: "codigo",
      label: "Código",
    },
    "nombre",
    "apellidos",
    "email",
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
      name: "password",
      label: "Password",
      type: "password",
    },
  ],

  features: {
    search: true,
    pagination: true,
    exportExcel: true,
    passwordEditOptional: true,
  },
};
