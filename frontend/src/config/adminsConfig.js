import { saveAs } from "file-saver";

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

  actions: [
    {
      label: "Descargar APK",
      global: true,
      refresh: false,
      onClick: async (row, api) => {
        try {
          const res = await api.get("/downloads/android/download", {
            responseType: "blob",
          });

          saveAs(res.data, "Marodri.apk");
        } catch (error) {
          console.error(error);

          window.alert("No se pudo descargar la aplicación Marodri.");
        }
      },
    },
  ],
};
