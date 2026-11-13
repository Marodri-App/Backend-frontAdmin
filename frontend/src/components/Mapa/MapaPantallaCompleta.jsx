import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import api from "../../api/axios";
import "leaflet/dist/leaflet.css";
import "./MapaPantallaCompleta.css";

const VIGO_CENTER = [42.2333, -8.7167];

const getIconByEstado = (estado) => {
  const claseEstado =
    estado === "verde" ? "verde" : estado === "amarillo" ? "amarillo" : "rojo";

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

function ResizeMap() {
  const map = useMap();

  useEffect(() => {
    const actualizarMapa = () => {
      map.invalidateSize();
    };

    const timeout = setTimeout(actualizarMapa, 150);

    window.addEventListener("resize", actualizarMapa);

    return () => {
      clearTimeout(timeout);

      window.removeEventListener("resize", actualizarMapa);
    };
  }, [map]);

  return null;
}

export default function MapaPantallaCompleta({ onVolver }) {
  const [empleados, setEmpleados] = useState([]);
  const [ultimosEstados, setUltimosEstados] = useState([]);
  const [centros, setCentros] = useState([]);

  const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

  const [filtros, setFiltros] = useState({
    verde: true,
    amarillo: true,
    rojo: true,
    centros: true,
  });

  useEffect(() => {
    const fetchMapa = async () => {
      try {
        const [empleadosRes, estadosRes, centrosRes] = await Promise.all([
          api.get("/empleados"),
          api.get("/fichajes/ultimos-estados"),
          api.get("/centros"),
        ]);

        setEmpleados(empleadosRes.data || []);

        setUltimosEstados(estadosRes.data || []);

        setCentros(centrosRes.data || []);

        setUltimaActualizacion(new Date());
      } catch (error) {
        console.error("Error actualizando mapa de supervisión:", error);
      }
    };

    fetchMapa();

    const interval = setInterval(fetchMapa, 120000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const coordenadasValidas = (latitud, longitud) => {
    const lat = Number(latitud);
    const lng = Number(longitud);

    return Number.isFinite(lat) && Number.isFinite(lng);
  };

  const empleadosConEstado = empleados
    .filter((empleado) => Number(empleado.activo) === 1)
    .map((empleado) => {
      const estado = ultimosEstados.find(
        (item) => Number(item.empleado_id) === Number(empleado.id),
      );

      return {
        ...empleado,
        estado: estado?.estado || "rojo",
      };
    });

  const nombreEstado = (estado) => {
    if (estado === "verde") {
      return "Actividad reciente";
    }

    if (estado === "amarillo") {
      return "Servicio en curso";
    }

    return "Sin actividad reciente";
  };

  const formatearActualizacion = () => {
    if (!ultimaActualizacion) {
      return "Actualizando...";
    }

    return ultimaActualizacion.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="mapa-fullscreen-page">
      <div className="mapa-fullscreen-header">
        <div className="mapa-fullscreen-title">
          <span>Última actualización: {formatearActualizacion()}</span>
        </div>

        <div className="mapa-fullscreen-controls">
          <div className="mapa-fullscreen-filtros">
            <label>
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

            <label>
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

            <label>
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

            <label>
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
            className="mapa-fullscreen-volver"
            onClick={onVolver}
          >
            Volver
          </button>
        </div>
      </div>

      <div className="mapa-fullscreen-map">
        <MapContainer
          center={VIGO_CENTER}
          zoom={13}
          className="mapa-fullscreen-leaflet"
        >
          <ResizeMap />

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
                position={[Number(empleado.latitud), Number(empleado.longitud)]}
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
                  position={[Number(centro.latitud), Number(centro.longitud)]}
                  icon={iconCentro}
                >
                  <Popup>{centro.nombre}</Popup>
                </Marker>
              ))}
        </MapContainer>
      </div>
    </div>
  );
}
