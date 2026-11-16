import { useEffect, useMemo, useState } from "react";
import { Bar, Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import api from "../../api/axios";
import "./InformesGraficos.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

const MESES = [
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

const COLORES = ["#3b82f6", "#f59e0b"];

function convertirNumero(valor) {
  if (typeof valor === "number") return valor;

  const texto = String(valor ?? "").trim();

  if (!texto) return 0;

  const normalizado = texto.includes(",")
    ? texto.replace(/\./g, "").replace(",", ".")
    : texto;

  const numero = Number(normalizado);
  return Number.isFinite(numero) ? numero : 0;
}

function formatearEuros(valor) {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

function SelectorEmpleado({
  label,
  empleados,
  value,
  onChange,
  excluir = "",
  opcional = false,
}) {
  const [busqueda, setBusqueda] = useState("");
  const [abierto, setAbierto] = useState(false);

  const seleccionado = empleados.find((empleado) => empleado.id === value);

  const disponibles = empleados.filter((empleado) => {
    if (empleado.id === excluir) return false;

    const texto = `${empleado.codigo} ${empleado.nombre}`.toLowerCase();

    return texto.includes(busqueda.toLowerCase());
  });

  return (
    <div className="informes-graficos-campo informes-graficos-empleado">
      <label>{label}</label>

      <button
        type="button"
        className="informes-graficos-selector"
        onClick={() => {
          setBusqueda("");
          setAbierto(!abierto);
        }}
      >
        <span>
          {seleccionado
            ? `${seleccionado.nombre} (${seleccionado.codigo})`
            : opcional
              ? "Sin comparación"
              : "Seleccionar empleado"}
        </span>
        <span>▾</span>
      </button>

      {abierto && (
        <div className="informes-graficos-desplegable">
          <input
            type="text"
            placeholder="Buscar empleado..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            autoFocus
          />

          <div className="informes-graficos-opciones">
            {opcional && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setAbierto(false);
                }}
              >
                Sin comparación
              </button>
            )}

            {disponibles.map((empleado) => (
              <button
                type="button"
                key={empleado.id}
                onClick={() => {
                  onChange(empleado.id);
                  setAbierto(false);
                }}
              >
                {empleado.nombre} ({empleado.codigo})
              </button>
            ))}

            {disponibles.length === 0 && <p>No se encontraron empleados.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function InformesGraficos() {
  const [informes, setInformes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [empleado1, setEmpleado1] = useState("");
  const [empleado2, setEmpleado2] = useState("");
  const [comparar, setComparar] = useState(false);

  const [periodo, setPeriodo] = useState("anual");
  const [ano, setAno] = useState("");
  const [mes, setMes] = useState("");

  useEffect(() => {
    let cancelado = false;

    async function cargarInformes() {
      try {
        const respuesta = await api.get("/informes");

        if (cancelado) return;

        if (!Array.isArray(respuesta.data)) {
          throw new Error("Formato de informes no válido");
        }

        setInformes(respuesta.data);
      } catch (err) {
        if (!cancelado) {
          console.error(err);
          setError("No se pudieron cargar los informes.");
        }
      } finally {
        if (!cancelado) setCargando(false);
      }
    }

    cargarInformes();

    return () => {
      cancelado = true;
    };
  }, []);

  const empleados = useMemo(() => {
    const mapa = new Map();

    // Los informes llegan ordenados desde el backend, comenzando por los más recientes.
    informes.forEach((informe) => {
      const id = String(informe.usuario_id ?? "");

      if (!id || mapa.has(id)) return;

      mapa.set(id, {
        id,
        codigo: informe.codigo_empleado || id,
        nombre: `${informe.nombre || ""} ${informe.apellidos || ""}`.trim(),
      });
    });

    return [...mapa.values()].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es"),
    );
  }, [informes]);

  const anosDisponibles = useMemo(() => {
    return [...new Set(informes.map((i) => Number(i.ano)))]
      .filter(Number.isInteger)
      .sort((a, b) => b - a);
  }, [informes]);

  const anoSeleccionado = anosDisponibles.includes(Number(ano))
    ? Number(ano)
    : anosDisponibles[0];

  const mesesDisponibles = useMemo(() => {
    return [
      ...new Set(
        informes
          .filter((i) => Number(i.ano) === anoSeleccionado)
          .map((i) => Number(i.mes)),
      ),
    ]
      .filter((m) => Number.isInteger(m) && m >= 1 && m <= 12)
      .sort((a, b) => a - b);
  }, [informes, anoSeleccionado]);

  const mesSeleccionado = mesesDisponibles.includes(Number(mes))
    ? Number(mes)
    : mesesDisponibles[mesesDisponibles.length - 1];

  const idsSeleccionados = [
    empleado1,
    ...(comparar && empleado2 && empleado2 !== empleado1 ? [empleado2] : []),
  ].filter(Boolean);

  const informesSeleccionados = informes.filter(
    (informe) =>
      idsSeleccionados.includes(String(informe.usuario_id)) &&
      Number(informe.ano) === anoSeleccionado &&
      (periodo === "anual" || Number(informe.mes) === mesSeleccionado),
  );

  const obtenerInforme = (id, numeroMes) =>
    informesSeleccionados.find(
      (informe) =>
        String(informe.usuario_id) === id && Number(informe.mes) === numeroMes,
    );

  const empleadosSeleccionados = idsSeleccionados
    .map((id) => empleados.find((e) => e.id === id))
    .filter(Boolean);

  const datasets = empleadosSeleccionados.map((empleado, indice) => {
    const color = COLORES[indice];

    if (periodo === "anual") {
      return {
        label: empleado.nombre,
        data: mesesDisponibles.map((numeroMes) => {
          const informe = obtenerInforme(empleado.id, numeroMes);

          if (!informe) return null;

          const horas = convertirNumero(informe.horas_trabajadas);

          return horas > 0 ? convertirNumero(informe.precio_hora) : null;
        }),
        borderColor: color,
        backgroundColor: color,
        tension: 0.25,
        spanGaps: false,
      };
    }

    const informe = obtenerInforme(empleado.id, mesSeleccionado);

    return {
      label: empleado.nombre,
      data: [
        informe && convertirNumero(informe.horas_trabajadas) > 0
          ? convertirNumero(informe.precio_hora)
          : null,
      ],
      borderColor: color,
      backgroundColor: color,
    };
  });

  const chartData = {
    labels:
      periodo === "anual"
        ? mesesDisponibles.map((m) => MESES[m - 1])
        : [MESES[mesSeleccionado - 1] || ""],
    datasets,
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: {
        display: empleadosSeleccionados.length > 1,
        position: "top",
      },
      tooltip: {
        callbacks: {
          label: (contexto) =>
            `${contexto.dataset.label}: ${formatearEuros(contexto.parsed.y)}/h`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: "Salario por hora (€/h)",
        },
        ticks: {
          callback: (valor) => `${valor} €`,
        },
      },
    },
  };

  if (cargando) {
    return (
      <div className="informes-graficos">
        <p>Cargando informes...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="informes-graficos">
        <p>{error}</p>
      </div>
    );
  }

  if (informes.length === 0) {
    return (
      <div className="informes-graficos">
        <h2>Gráficos de informes</h2>
        <p>Todavía no hay informes mensuales cerrados.</p>
      </div>
    );
  }

  return (
    <div className="informes-graficos">
      <h2>Gráficos de informes</h2>

      <div className="informes-graficos-filtros">
        <SelectorEmpleado
          label="Empleado"
          empleados={empleados}
          value={empleado1}
          onChange={(id) => {
            setEmpleado1(id);
            if (id === empleado2) setEmpleado2("");
          }}
        />

        <div className="informes-graficos-campo">
          <label className="informes-graficos-checkbox">
            <input
              type="checkbox"
              checked={comparar}
              onChange={(e) => setComparar(e.target.checked)}
            />
            Comparar empleados
          </label>
        </div>

        {comparar && (
          <SelectorEmpleado
            label="Segundo empleado"
            empleados={empleados}
            value={empleado2}
            onChange={setEmpleado2}
            excluir={empleado1}
            opcional
          />
        )}

        <div className="informes-graficos-campo">
          <label htmlFor="grafico-periodo">Período</label>
          <select
            id="grafico-periodo"
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
          >
            <option value="anual">Año completo</option>
            <option value="mensual">Mes concreto</option>
          </select>
        </div>

        <div className="informes-graficos-campo">
          <label htmlFor="grafico-ano">Año</label>
          <select
            id="grafico-ano"
            value={anoSeleccionado ?? ""}
            onChange={(e) => {
              setAno(e.target.value);
              setMes("");
            }}
          >
            {anosDisponibles.map((valor) => (
              <option key={valor} value={valor}>
                {valor}
              </option>
            ))}
          </select>
        </div>

        {periodo === "mensual" && (
          <div className="informes-graficos-campo">
            <label htmlFor="grafico-mes">Mes</label>
            <select
              id="grafico-mes"
              value={mesSeleccionado ?? ""}
              onChange={(e) => setMes(e.target.value)}
            >
              {mesesDisponibles.map((numeroMes) => (
                <option key={numeroMes} value={numeroMes}>
                  {MESES[numeroMes - 1]}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!empleado1 ? (
        <div className="informes-graficos-vacio">
          Selecciona un empleado para visualizar su evolución.
        </div>
      ) : (
        <>
          <div className="informes-graficos-panel">
            <h3>
              {periodo === "anual"
                ? `Evolución del salario/hora — ${anoSeleccionado}`
                : `Salario/hora — ${MESES[mesSeleccionado - 1]} ${anoSeleccionado}`}
            </h3>

            {informesSeleccionados.some(
              (informe) => convertirNumero(informe.horas_trabajadas) > 0,
            ) ? (
              <div className="informes-graficos-chart">
                {periodo === "anual" ? (
                  <Line data={chartData} options={chartOptions} />
                ) : (
                  <Bar data={chartData} options={chartOptions} />
                )}
              </div>
            ) : (
              <p>No hay horas registradas para esta selección.</p>
            )}
          </div>

          {periodo === "mensual" && (
            <div className="informes-graficos-resumen">
              {empleadosSeleccionados.map((empleado) => {
                const informe = obtenerInforme(empleado.id, mesSeleccionado);

                return (
                  <div className="informes-graficos-tarjeta" key={empleado.id}>
                    <h3>{empleado.nombre}</h3>

                    {informe ? (
                      <>
                        <p>
                          Horas trabajadas:{" "}
                          <strong>
                            {convertirNumero(
                              informe.horas_trabajadas,
                            ).toLocaleString("es-ES", {
                              maximumFractionDigits: 2,
                            })}{" "}
                            h
                          </strong>
                        </p>
                        <p>
                          Salario:{" "}
                          <strong>
                            {formatearEuros(convertirNumero(informe.salario))}
                          </strong>
                        </p>
                        <p>
                          Salario/hora:{" "}
                          <strong>
                            {convertirNumero(informe.horas_trabajadas) > 0
                              ? `${formatearEuros(
                                  convertirNumero(informe.precio_hora),
                                )}/h`
                              : "Sin horas registradas"}
                          </strong>
                        </p>
                      </>
                    ) : (
                      <p>Sin informe para este mes.</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <p className="informes-graficos-nota">
            Los valores proceden de los informes mensuales cerrados. El
            salario/hora representa el salario registrado dividido entre las
            horas trabajadas.
          </p>
        </>
      )}
    </div>
  );
}
