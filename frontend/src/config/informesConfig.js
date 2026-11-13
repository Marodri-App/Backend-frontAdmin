const meses = [
  "",
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export const informesConfig = {
  title: "Informes mensuales",

  endpoint: "informes",

  columns: [
    {
      key: "codigo_empleado",
      label: "Código",
    },

    "nombre",

    "apellidos",

    {
      key: "horas_trabajadas",
      label: "Horas",
    },

    {
      key: "salario",
      label: "Salario",
    },

    {
      key: "precio_hora",
      label: "Precio/hora",
    },

    {
      key: "mes_nombre",
      label: "Mes",
    },

    {
      key: "ano",
      label: "Año",
    },
  ],

  formFields: [],

  mapData: (informe) => ({
    ...informe,

    mes_nombre: meses[Number(informe.mes)] || informe.mes,
  }),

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
      name: "mes",
      label: "Mes",
      type: "select",
      field: "mes",

      options: [
        {
          value: "1",
          label: "Enero",
        },
        {
          value: "2",
          label: "Febrero",
        },
        {
          value: "3",
          label: "Marzo",
        },
        {
          value: "4",
          label: "Abril",
        },
        {
          value: "5",
          label: "Mayo",
        },
        {
          value: "6",
          label: "Junio",
        },
        {
          value: "7",
          label: "Julio",
        },
        {
          value: "8",
          label: "Agosto",
        },
        {
          value: "9",
          label: "Septiembre",
        },
        {
          value: "10",
          label: "Octubre",
        },
        {
          value: "11",
          label: "Noviembre",
        },
        {
          value: "12",
          label: "Diciembre",
        },
      ],
    },

    {
      name: "ano",
      label: "Año",
      type: "select",
      field: "ano",
      dynamicOptions: true,
    },
  ],

  actions: [
    {
      label: "Cerrar mes anterior",

      global: true,

      confirm: true,

      confirmTitle: "Cerrar mes anterior",

      confirmMessage:
        "¿Seguro que quieres generar los informes del mes anterior? El cierre no se realizará si existen fichajes abiertos.",

      onClick: async (row, api) => {
        await api.post("/informes/cerrar-mes");
      },
    },
  ],
};
