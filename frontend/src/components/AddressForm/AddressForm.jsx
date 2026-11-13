import { useEffect, useRef, useState } from "react";
import api from "../../api/axios";
import "./AddressForm.css";

export default function AddressForm({ form, setForm }) {
  const [sugerencias, setSugerencias] = useState([]);
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [validando, setValidando] = useState(false);
  const [estado, setEstado] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const timeoutRef = useRef(null);
  const cacheRef = useRef(new Map());
  const ultimaBusquedaRef = useRef("");

  const cambiarCampo = (campo, valor) => {
    setForm((prev) => ({
      ...prev,
      [campo]: valor,
    }));

    setEstado(null);

    setMensaje("Dirección pendiente de validar");
  };

  const buscarCalles = (texto) => {
    cambiarCampo("calle", texto);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    const textoLimpio = texto.trim();

    if (textoLimpio.length < 3) {
      setSugerencias([]);

      setMostrarSugerencias(false);

      ultimaBusquedaRef.current = "";

      return;
    }

    const ciudad = form.ciudad?.trim() || "";
    const claveBusqueda = `${textoLimpio.toLowerCase()}|${ciudad.toLowerCase()}`;

    if (cacheRef.current.has(claveBusqueda)) {
      const resultados = cacheRef.current.get(claveBusqueda);

      setSugerencias(resultados);

      setMostrarSugerencias(resultados.length > 0);

      ultimaBusquedaRef.current = claveBusqueda;

      return;
    }

    if (ultimaBusquedaRef.current === claveBusqueda) {
      return;
    }

    timeoutRef.current = setTimeout(async () => {
      try {
        setBuscando(true);

        ultimaBusquedaRef.current = claveBusqueda;

        const res = await api.get("/centros/buscar-direcciones", {
          params: {
            q: textoLimpio,

            ciudad: ciudad || undefined,
          },
        });

        const resultados = res.data || [];

        cacheRef.current.set(claveBusqueda, resultados);

        setSugerencias(resultados);

        setMostrarSugerencias(resultados.length > 0);
      } catch (error) {
        console.error(error);

        ultimaBusquedaRef.current = "";

        setSugerencias([]);

        setMostrarSugerencias(false);
      } finally {
        setBuscando(false);
      }
    }, 750);
  };

  const seleccionarDireccion = (direccion) => {
    setForm((prev) => ({
      ...prev,

      calle: direccion.calle || prev.calle,
      numero: direccion.numero || prev.numero || "",
      barrio: direccion.barrio || "",
      codigo_postal: direccion.codigo_postal || "",
      ciudad: direccion.ciudad || "",
      provincia: direccion.provincia || "",
      direccion: direccion.display_name || "",
    }));

    setSugerencias([]);

    setMostrarSugerencias(false);

    setEstado(null);

    setMensaje("Revisa los datos y valida la dirección.");
  };

  const validar = async () => {
    const { calle, numero, barrio, codigo_postal, ciudad, provincia } = form;

    if (!calle || !ciudad) {
      setEstado("error");

      setMensaje("Completa al menos calle y ciudad.");

      return;
    }

    try {
      setValidando(true);

      setMensaje("Validando dirección...");

      const res = await api.post("/centros/validar-direccion", {
        calle,
        numero,
        barrio,
        codigo_postal,
        ciudad,
        provincia,
      });

      const direccion = res.data;

      setForm((prev) => ({
        ...prev,

        calle: direccion.calle,
        numero: direccion.numero,
        barrio: direccion.barrio,
        codigo_postal: direccion.codigo_postal,
        ciudad: direccion.ciudad,
        provincia: direccion.provincia,
        direccion: direccion.direccion,
      }));

      setEstado("valida");

      setMensaje("Dirección validada correctamente.");
    } catch (error) {
      console.error(error);

      setEstado("error");

      setMensaje(
        error.response?.data?.message ||
          "No se ha podido validar la dirección.",
      );
    } finally {
      setValidando(false);
    }
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="address-form">
      <div className="address-row address-main-row">
        <div className="address-field address-street">
          <label htmlFor="calle">Calle</label>

          <div className="address-autocomplete">
            <input
              id="calle"
              type="text"
              placeholder="Empieza a escribir una calle..."
              value={form.calle || ""}
              autoComplete="off"
              onChange={(e) => buscarCalles(e.target.value)}
              onFocus={() => {
                if (sugerencias.length > 0) {
                  setMostrarSugerencias(true);
                }
              }}
            />

            {buscando && <span className="address-searching">Buscando...</span>}

            {mostrarSugerencias && sugerencias.length > 0 && (
              <div className="address-suggestions">
                {sugerencias.map((sugerencia) => (
                  <button
                    type="button"
                    key={sugerencia.place_id}
                    onClick={() => seleccionarDireccion(sugerencia)}
                  >
                    <strong>{sugerencia.calle}</strong>

                    <span>
                      {[
                        sugerencia.barrio,
                        sugerencia.codigo_postal,
                        sugerencia.ciudad,
                        sugerencia.provincia,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="address-field address-number">
          <label htmlFor="numero">Número</label>

          <input
            id="numero"
            type="text"
            placeholder="Opcional"
            value={form.numero || ""}
            onChange={(e) => cambiarCampo("numero", e.target.value)}
          />
        </div>
      </div>

      <div className="address-row address-location-row">
        <div className="address-field">
          <label htmlFor="barrio">Barrio</label>

          <input
            id="barrio"
            type="text"
            placeholder="Lavadores"
            value={form.barrio || ""}
            onChange={(e) => cambiarCampo("barrio", e.target.value)}
          />
        </div>

        <div className="address-field">
          <label htmlFor="codigo_postal">Código postal</label>

          <input
            id="codigo_postal"
            type="text"
            inputMode="numeric"
            maxLength={5}
            placeholder="36201"
            value={form.codigo_postal || ""}
            onChange={(e) =>
              cambiarCampo(
                "codigo_postal",
                e.target.value.replace(/\D/g, "").slice(0, 5),
              )
            }
          />
        </div>

        <div className="address-field">
          <label htmlFor="ciudad">Ciudad</label>

          <input
            id="ciudad"
            type="text"
            placeholder="Vigo"
            value={form.ciudad || ""}
            onChange={(e) => cambiarCampo("ciudad", e.target.value)}
          />
        </div>

        <div className="address-field">
          <label htmlFor="provincia">Provincia</label>

          <input
            id="provincia"
            type="text"
            placeholder="Pontevedra"
            value={form.provincia || ""}
            onChange={(e) => cambiarCampo("provincia", e.target.value)}
          />
        </div>
      </div>

      <div className="address-validation">
        <button type="button" onClick={validar} disabled={validando}>
          {validando ? "Validando..." : "Validar dirección"}
        </button>

        {mensaje && (
          <span
            className={
              estado === "valida"
                ? "address-status valid"
                : estado === "error"
                  ? "address-status error"
                  : "address-status"
            }
          >
            {mensaje}
          </span>
        )}
      </div>

      <div className="address-attribution">
        Búsqueda y validación de direcciones proporcionada por{" "}
        <a
          href="https://www.geoapify.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Geoapify
        </a>
      </div>
    </div>
  );
}
