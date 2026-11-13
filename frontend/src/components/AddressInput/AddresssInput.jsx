import { useEffect, useRef, useState } from "react";
import api from "../../api/axios";
import "./AddressInput.css";

export default function AddressInput({
  value = "",
  onChange,
  endpoint,
  placeholder = "Dirección",
}) {
  const [sugerencias, setSugerencias] = useState([]);
  const [abierto, setAbierto] = useState(false);
  const [buscando, setBuscando] = useState(false);

  const timeoutRef = useRef(null);

  const buscar = (texto) => {
    onChange(texto);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (!texto || texto.trim().length < 3) {
      setSugerencias([]);
      setAbierto(false);

      return;
    }

    timeoutRef.current = setTimeout(async () => {
      try {
        setBuscando(true);

        const res = await api.get(`/${endpoint}`, {
          params: {
            q: texto,
          },
        });

        setSugerencias(res.data || []);
        setAbierto(true);
      } catch (error) {
        console.error("Error buscando dirección:", error);

        setSugerencias([]);
        setAbierto(false);
      } finally {
        setBuscando(false);
      }
    }, 450);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const seleccionarDireccion = (direccion) => {
    onChange(direccion.direccion);

    setSugerencias([]);
    setAbierto(false);
  };

  return (
    <div className="address-input-wrapper">
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => buscar(e.target.value)}
        onFocus={() => {
          if (sugerencias.length > 0) {
            setAbierto(true);
          }
        }}
      />

      {buscando && <span className="address-loading">Buscando...</span>}

      {abierto && sugerencias.length > 0 && (
        <div className="address-suggestions">
          {sugerencias.map((item) => (
            <button
              type="button"
              key={item.place_id}
              className="address-suggestion"
              onClick={() => seleccionarDireccion(item)}
            >
              {item.direccion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
