import { useEffect, useState } from "react";
import api from "../../api/axios";
import Table from "../Table/Table";
import Pagination from "../Pagination/Pagination";
import Modal from "../Modal/Modal";
import { saveAs } from "file-saver";
import "../EntityPage/EntityPage.css";

export default function CentrosNfc() {
  const [centros, setCentros] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);

  const [confirmModal, setConfirmModal] = useState(false);
  const [centroSeleccionado, setCentroSeleccionado] = useState(null);

  const [writeModal, setWriteModal] = useState(false);
  const [centroEscritura, setCentroEscritura] = useState(null);

  const [infoModal, setInfoModal] = useState(false);
  const [infoTitle, setInfoTitle] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const porPagina = 15;

  const mostrarInfo = (title, message) => {
    setInfoTitle(title);
    setInfoMessage(message);
    setInfoModal(true);
  };

  const descargarNfc = async () => {
    try {
      const res = await api.get("/downloads/nfc/download", {
        responseType: "blob",
      });

      saveAs(res.data, "Marodri-NFC-Setup.exe");
    } catch (error) {
      console.error(error);

      mostrarInfo(
        "Error",
        "No se pudo descargar el instalador de Marodri NFC.",
      );
    }
  };

  const cerrarConfirmacion = () => {
    setConfirmModal(false);
    setCentroSeleccionado(null);
  };

  const solicitarGenerarNfc = (centro) => {
    setCentroSeleccionado(centro);
    setConfirmModal(true);
  };

  const cerrarEscritura = () => {
    setWriteModal(false);
    setCentroEscritura(null);
  };

  const solicitarEscrituraNfc = (centro) => {
    if (!centro.uid_nfc) {
      mostrarInfo(
        "UUID necesario",
        "Primero debes generar el UUID NFC de este centro.",
      );

      return;
    }

    setCentroEscritura(centro);
    setWriteModal(true);
  };

  // Generar UUID NFC
  const handleGenerarNfc = async () => {
    if (!centroSeleccionado) {
      return;
    }

    try {
      const res = await api.post(
        `/centros/${centroSeleccionado.id}/regenerar-nfc`,
      );

      const uid = res.data.uid_nfc;

      setCentros((prev) =>
        prev.map((c) =>
          c.id === centroSeleccionado.id ? { ...c, uid_nfc: uid } : c,
        ),
      );

      cerrarConfirmacion();

      mostrarInfo(
        "UUID generado",
        "El nuevo UUID NFC se ha generado correctamente.",
      );
    } catch (error) {
      console.error(error);

      cerrarConfirmacion();

      mostrarInfo("Error", "No se pudo generar el UUID NFC.");
    }
  };

  // Escribir NFC automáticamente al abrir el modal
  useEffect(() => {
    if (!writeModal || !centroEscritura) {
      return;
    }

    let cancelado = false;

    const escribirNfc = async () => {
      try {
        const statusRes = await fetch("http://127.0.0.1:3210/status");

        if (!statusRes.ok) {
          throw new Error("Servicio NFC local no disponible");
        }

        const status = await statusRes.json();

        if (cancelado) {
          return;
        }

        if (!status.readerConnected) {
          setWriteModal(false);
          setCentroEscritura(null);

          mostrarInfo(
            "Lector NFC no encontrado",
            "No se ha detectado ningún lector NFC conectado.",
          );

          return;
        }

        const res = await fetch("http://127.0.0.1:3210/write", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: centroEscritura.uid_nfc,
          }),
        });

        const data = await res.json();

        if (cancelado) {
          return;
        }

        setWriteModal(false);
        setCentroEscritura(null);

        if (res.ok && data.ok) {
          mostrarInfo(
            "NFC guardado",
            "La tarjeta NFC se ha escrito correctamente.",
          );

          return;
        }

        if (data.message === "No hay lector NFC conectado") {
          mostrarInfo(
            "Lector NFC no encontrado",
            "No se ha detectado ningún lector NFC conectado.",
          );

          return;
        }

        if (data.message === "Ya hay una escritura NFC en curso") {
          mostrarInfo(
            "Escritura NFC en curso",
            "Ya hay una escritura NFC en curso.",
          );

          return;
        }

        mostrarInfo("Error", "No se pudo escribir la tarjeta NFC.");
      } catch (error) {
        if (cancelado) {
          return;
        }

        console.error(error);

        setWriteModal(false);
        setCentroEscritura(null);

        mostrarInfo(
          "Marodri NFC no disponible",
          "El servicio Marodri NFC no está instalado o no se está ejecutando.",
        );
      }
    };

    escribirNfc();

    return () => {
      cancelado = true;
    };
  }, [writeModal, centroEscritura]);

  useEffect(() => {
    let cancelado = false;

    const fetchTabla = async () => {
      try {
        const centrosRes = await api.get("/centros");

        if (!cancelado) {
          setCentros(centrosRes.data || []);
        }
      } catch (error) {
        if (!cancelado) {
          console.error(error);
        }
      }
    };

    fetchTabla();

    return () => {
      cancelado = true;
    };
  }, []);

  const columns = [
    {
      key: "codigo",
      label: "Código",
    },
    {
      key: "nombre",
      label: "Centro",
    },
    {
      key: "direccion",
      label: "Dirección",
    },
  ];

  const actions = [
    {
      label: "Generar UUID",
      onClick: solicitarGenerarNfc,
    },
    {
      label: "Escribir NFC",
      onClick: solicitarEscrituraNfc,
    },
  ];

  const filtrado = centros.filter((item) => {
    if (!item) {
      return false;
    }

    return JSON.stringify(item).toLowerCase().includes(busqueda.toLowerCase());
  });

  const totalPaginas = Math.ceil(filtrado.length / porPagina);

  const paginaActual = totalPaginas === 0 ? 1 : Math.min(pagina, totalPaginas);

  const paginado = filtrado.slice(
    (paginaActual - 1) * porPagina,
    paginaActual * porPagina,
  );

  return (
    <div className="entity-page">
      <div className="entity-top">
        <h2>Guardar NFCs</h2>

        <div className="entity-toolbar">
          <div className="entity-toolbar-left">
            <input
              className="search-input"
              type="text"
              placeholder="Buscar centro..."
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagina(1);
              }}
            />
          </div>

          <div className="entity-actions">
            <button type="button" onClick={descargarNfc}>
              Descargar Marodri NFC
            </button>
          </div>
        </div>
      </div>

      <Table columns={columns} data={paginado} actions={actions} />

      <Pagination
        pagina={paginaActual}
        setPagina={setPagina}
        totalPaginas={totalPaginas}
      />

      <Modal
        isOpen={confirmModal}
        title="Regenerar UUID NFC"
        onClose={cerrarConfirmacion}
      >
        <p>¿Seguro que quieres generar un nuevo UUID NFC para este centro?</p>

        <p>
          Si ya existe una tarjeta NFC escrita para este centro, tendrás que
          volver a grabarla con el nuevo UUID.
        </p>

        <div className="entity-form-actions">
          <button type="button" onClick={handleGenerarNfc}>
            Sí, generar
          </button>

          <button type="button" onClick={cerrarConfirmacion}>
            Cancelar
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={writeModal}
        title="Esperando tarjeta NFC"
        onClose={cerrarEscritura}
      >
        <p>Acerca la tarjeta NFC al lector para grabar este centro.</p>

        <p>
          La escritura comenzará automáticamente cuando se detecte la tarjeta.
        </p>

        <div className="entity-form-actions">
          <button type="button" onClick={cerrarEscritura}>
            Cancelar
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={infoModal}
        title={infoTitle}
        onClose={() => setInfoModal(false)}
      >
        <p>{infoMessage}</p>

        <div className="entity-form-actions">
          <button type="button" onClick={() => setInfoModal(false)}>
            Aceptar
          </button>
        </div>
      </Modal>
    </div>
  );
}
