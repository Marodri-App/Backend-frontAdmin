import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import api from "../../api/axios";
import L from "leaflet";
import { RiUserSearchFill, RiFullscreenFill } from "react-icons/ri";
import Pagination from "../Pagination/Pagination";
import "leaflet/dist/leaflet.css";
import "./MapaEmpleados.css";

//Coordenadas inicio
const VIGO_CENTER = [42.2333, -8.7167];

const getIconByEstado = (estado) => {
  const claseEstado =
    estado === "verde"
      ? "verde"
      : estado === "amarillo"
        ? "amarillo"
        : "rojo";

  return L.divIcon({
    className: "mapa-marker-wrapper",
    html: `<div class="mapa-marker ${claseEstado}"></div>`,
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -42],
  });
};

const iconCentro = L.divIcon({
  className: "mapa-marker-wrapper",
  html: '<div class="mapa-marker azul"></div>',
  iconSize: [32, 42],
  iconAnchor: [16, 42],
  popupAnchor: [0, -42],
});

function MapController({ target }) {
  const map = useMap();

  useEffect(() => {
    if (!target) return;

    map.flyTo([target.lat, target.lng], 16, {
      duration: 1,
    });
  }, [target, map]);

  return null;
}

function ResizeMap() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();

    const actualizarMapa = () => {
      map.invalidateSize();
    };

    const timeout = setTimeout(actualizarMapa, 150);

    const observer = new ResizeObserver(actualizarMapa);

    observer.observe(container);

    window.addEventListener("resize", actualizarMapa);

    return () => {
      clearTimeout(timeout);

      observer.disconnect();

      window.removeEventListener("resize", actualizarMapa);
    };
  }, [map]);

  return null;
}

export default function MapaEmpleados({ onPantallaCompleta }) {
  const [empleados, setEmpleados] = useState([]);
  const [ultimosEstados, setUltimosEstados] = useState([]);
  const [fichajesTabla, setFichajesTabla] = useState([]);
  const [centros, setCentros] = useState([]);

  const [busqueda, setBusqueda] = useState("");

  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const [empleadoActivo, setEmpleadoActivo] = useState(null);

  const [pagina, setPagina] = useState(1);

  const porPagina = 15;

  const mapaRef = useRef(null);

  const [filtros, setFiltros] = useState({
    verde: true,
    amarillo: true,
    rojo: true,
    centros: true,
  });

  useEffect(() => {
    const fetchMapa = async () => {
      try {
        const [empRes, estadosRes] = await Promise.all([
          api.get("/empleados"),
          api.get("/fichajes/ultimos-estados"),
        ]);

        setEmpleados(empRes.data || []);
        setUltimosEstados(estadosRes.data || []);
      } catch (error) {
        console.error("Error cargando datos del mapa:", error);
      }
    };

    fetchMapa();

    const interval = setInterval(fetchMapa, 120000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchTabla = async () => {
      try {
        const [fichRes, centrosRes] = await Promise.all([
          api.get("/fichajes"),
          api.get("/centros"),
        ]);

        setFichajesTabla(fichRes.data || []);
        setCentros(centrosRes.data || []);
      } catch (error) {
        console.error("Error cargando tabla del mapa:", error);
      }
    };

    fetchTabla();
  }, []);

  const coordenadasValidas = (latitud, longitud) => {
    const lat = Number(latitud);
    const lng = Number(longitud);

    return Number.isFinite(lat) && Number.isFinite(lng);
  };

  const empleadosConEstado = empleados
    .filter((emp) => Number(emp.activo) === 1)
    .map((emp) => {
      const estado = ultimosEstados.find(
        (u) => Number(u.empleado_id) === Number(emp.id),
      );

      return {
        ...emp,
        estado: estado?.estado || "rojo",
      };
    });

  const obtenerEstadoEmpleado = (empleadoId) => {
    const empleado = empleadosConEstado.find(
      (emp) => Number(emp.id) === Number(empleadoId),
    );

    return empleado?.estado || "rojo";
  };

  const ultimosFichajesPorEmpleado = Object.values(
    fichajesTabla.reduce((acc, fichaje) => {
      const empleadoId = fichaje.empleado_id;

      if (!empleadoId) {
        return acc;
      }

      if (!acc[empleadoId]) {
        acc[empleadoId] = fichaje;

        return acc;
      }

      const fechaActual = new Date(
        acc[empleadoId].created_at || acc[empleadoId].hora_inicio,
      );

      const fechaNueva = new Date(fichaje.created_at || fichaje.hora_inicio);

      if (fechaNueva > fechaActual) {
        acc[empleadoId] = fichaje;
      }

      return acc;
    }, {}),
  ).sort((a, b) => {
    const fechaA = new Date(a.created_at || a.hora_inicio);

    const fechaB = new Date(b.created_at || b.hora_inicio);

    return fechaB - fechaA;
  });

  const fichajesFiltrados = ultimosFichajesPorEmpleado.filter((f) => {
    const textoEmpleado = `${f.empleado_nombre || ""} ${
      f.empleado_apellidos || ""
    }`.toLowerCase();

    const coincideBusqueda = textoEmpleado.includes(busqueda.toLowerCase());

    if (!coincideBusqueda) {
      return false;
    }

    if (!fechaDesde && !fechaHasta) {
      return true;
    }

    const fechaBase = f.created_at || f.hora_inicio;

    if (!fechaBase) {
      return false;
    }

    const fechaFichaje = new Date(fechaBase);

    if (Number.isNaN(fechaFichaje.getTime())) {
      return false;
    }

    if (fechaDesde) {
      const desde = new Date(`${fechaDesde}T00:00:00`);

      if (fechaFichaje < desde) {
        return false;
      }
    }

    if (fechaHasta) {
      const hasta = new Date(`${fechaHasta}T23:59:59`);

      if (fechaFichaje > hasta) {
        return false;
      }
    }

    return true;
  });

  const totalPaginas = Math.ceil(fichajesFiltrados.length / porPagina);

  const paginaActual = totalPaginas === 0 ? 1 : Math.min(pagina, totalPaginas);

  const fichajesPaginados = fichajesFiltrados.slice(
    (paginaActual - 1) * porPagina,
    paginaActual * porPagina,
  );

  const cambiarBusqueda = (valor) => {
    setBusqueda(valor);
    setPagina(1);
  };

  const cambiarFechaDesde = (valor) => {
    setFechaDesde(valor);
    setPagina(1);
  };

  const cambiarFechaHasta = (valor) => {
    setFechaHasta(valor);
    setPagina(1);
  };

  const centrar = (row) => {
    const lat = Number(row.latitud);
    const lng = Number(row.longitud);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      console.warn("Empleado sin coordenadas", row);

      return;
    }

    setEmpleadoActivo({
      lat,
      lng,
    });

    mapaRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const colorEstado = (estado) => {
    if (estado === "verde") {
      return "#22c55e";
    }

    if (estado === "amarillo") {
      return "#facc15";
    }

    return "#ef4444";
  };

  const nombreEstado = (estado) => {
    if (estado === "verde") {
      return "Actividad reciente";
    }

    if (estado === "amarillo") {
      return "Servicio en curso";
    }

    return "Sin actividad reciente";
  };

  const formatearHora = (fecha) => {
    if (!fecha) {
      return "-";
    }

    const date = new Date(fecha);

    if (Number.isNaN(date.getTime())) {
      return fecha;
    }

    return date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatearFecha = (fecha) => {
    if (!fecha) {
      return "-";
    }

    const date = new Date(fecha);

    if (Number.isNaN(date.getTime())) {
      return fecha;
    }

    return date.toLocaleDateString("es-ES");
  };

  return (
    <div className="mapa-page">
      <div className="mapa-map-section">
        <div className="mapa-map-controls">
          <div className="mapa-map-filtros">
            <label className="filtro-group mapa-filtro">
              <span className="estado-dot verde"></span>
              <span>Actividad reciente</span>

              <input
                type="checkbox"
                checked={filtros.verde}
                onChange={() =>
                  setFiltros({
                    ...filtros,
                    verde: !filtros.verde,
                  })
                }
              />
            </label>

            <label className="filtro-group mapa-filtro">
              <span className="estado-dot amarillo"></span>
              <span>Servicio en curso</span>

              <input
                type="checkbox"
                checked={filtros.amarillo}
                onChange={() =>
                  setFiltros({
                    ...filtros,
                    amarillo: !filtros.amarillo,
                  })
                }
              />
            </label>

            <label className="filtro-group mapa-filtro">
              <span className="estado-dot rojo"></span>
              <span>Sin actividad reciente</span>

              <input
                type="checkbox"
                checked={filtros.rojo}
                onChange={() =>
                  setFiltros({
                    ...filtros,
                    rojo: !filtros.rojo,
                  })
                }
              />
            </label>

            <label className="filtro-group mapa-filtro">
              <span className="estado-dot azul"></span>
              <span>Centros</span>

              <input
                type="checkbox"
                checked={filtros.centros}
                onChange={() =>
                  setFiltros({
                    ...filtros,
                    centros: !filtros.centros,
                  })
                }
              />
            </label>
          </div>

          <button
            type="button"
            className="mapa-fullscreen-btn"
            onClick={onPantallaCompleta}
          >
            <RiFullscreenFill />
            Pantalla completa
          </button>
        </div>

        <div className="mapa-container" ref={mapaRef}>
          <MapContainer center={VIGO_CENTER} zoom={13} className="mapa">
            <ResizeMap />

            <MapController target={empleadoActivo} />

            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {empleadosConEstado
              .filter((empleado) => filtros[empleado.estado])
              .filter((empleado) =>
                coordenadasValidas(empleado.latitud, empleado.longitud),
              )
              .map((empleado) => (
                <Marker
                  key={empleado.id}
                  position={[
                    Number(empleado.latitud),
                    Number(empleado.longitud),
                  ]}
                  icon={getIconByEstado(empleado.estado)}
                >
                  <Popup>
                    {empleado.nombre} {empleado.apellidos}
                    <br />
                    {nombreEstado(empleado.estado)}
                  </Popup>
                </Marker>
              ))}

            {filtros.centros &&
              centros
                .filter((centro) =>
                  coordenadasValidas(centro.latitud, centro.longitud),
                )
                .map((centro) => (
                  <Marker
                    key={centro.id}
                    position={[
                      Number(centro.latitud),
                      Number(centro.longitud),
                    ]}
                    icon={iconCentro}
                  >
                    <Popup>{centro.nombre}</Popup>
                  </Marker>
                ))}
          </MapContainer>
        </div>
      </div>

      <div className="mapa-table-toolbar">
        <input
          className="mapa-search"
          placeholder="Buscar empleado..."
          value={busqueda}
          onChange={(e) => cambiarBusqueda(e.target.value)}
        />

        <div className="mapa-date-filter">
          <span>Fecha</span>

          <input
            type="date"
            value={fechaDesde}
            onChange={(e) => cambiarFechaDesde(e.target.value)}
            title="Fecha desde"
          />

          <span>a</span>

          <input
            type="date"
            value={fechaHasta}
            onChange={(e) => cambiarFechaHasta(e.target.value)}
            title="Fecha hasta"
          />
        </div>
      </div>

      <div className="mapa-tabla">
        <table>
          <thead>
            <tr>
              <th>Empleado</th>
              <th>Servicio</th>
              <th>Centro</th>
              <th>Tipo</th>
              <th>Inicio</th>
              <th>Fin</th>
              <th>Fecha</th>

              <th className="button-column">Mapa</th>
            </tr>
          </thead>

          <tbody>
            {fichajesPaginados.length === 0 ? (
              <tr>
                <td colSpan="8" className="mapa-empty">
                  No hay fichajes para mostrar
                </td>
              </tr>
            ) : (
              fichajesPaginados.map((f) => {
                const estado = obtenerEstadoEmpleado(f.empleado_id);

                return (
                  <tr key={f.id}>
                    <td>
                      {f.empleado_nombre} {f.empleado_apellidos}
                    </td>

                    <td>{f.servicio_nombre}</td>

                    <td>{f.centro_nombre}</td>

                    <td>{f.tipo}</td>

                    <td>{formatearHora(f.hora_inicio)}</td>

                    <td>{formatearHora(f.hora_fin)}</td>

                    <td>{formatearFecha(f.created_at)}</td>

                    <td className="button-column">
                      <button
                        type="button"
                        title="Centrar empleado"
                        onClick={() => centrar(f)}
                        style={{
                          backgroundColor: colorEstado(estado),
                        }}
                      >
                        <RiUserSearchFill />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        pagina={paginaActual}
        setPagina={setPagina}
        totalPaginas={totalPaginas}
      />
    </div>
  );
}