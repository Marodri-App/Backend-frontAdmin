import { useEffect, useState } from "react";
import api from "../api/axios";

import Modal from "../components/Modal/Modal";
import Pagination from "../components/Pagination/Pagination";

import {
  RiAddLine,
  RiDeleteBin6Fill,
  RiGroupFill,
  RiUserFill,
} from "react-icons/ri";

import "./Avisos.css";

export default function Avisos() {
  const [avisos, setAvisos] = useState([]);
  const [empleados, setEmpleados] = useState([]);

  const [titulo, setTitulo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [destinatario, setDestinatario] = useState("todos");

  const [createModal, setCreateModal] = useState(false);

  const [viewModal, setViewModal] = useState(false);
  const [avisoSeleccionado, setAvisoSeleccionado] = useState(null);

  const [deleteModal, setDeleteModal] = useState(false);
  const [avisoAEliminar, setAvisoAEliminar] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroDestinatario, setFiltroDestinatario] = useState("");

  const [pagina, setPagina] = useState(1);

  const porPagina = 9;

  useEffect(() => {
    let cancelado = false;

    const cargarDatos = async () => {
      try {
        const [avisosRes, empleadosRes] = await Promise.all([
          api.get("/avisos"),
          api.get("/empleados"),
        ]);

        if (cancelado) {
          return;
        }

        setAvisos(avisosRes.data || []);
        setEmpleados(empleadosRes.data || []);
      } catch (error) {
        if (!cancelado) {
          console.error(error);
        }
      }
    };

    cargarDatos();

    return () => {
      cancelado = true;
    };
  }, []);

  const recargarAvisos = async () => {
    try {
      const res = await api.get("/avisos");

      setAvisos(res.data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const empleadosActivos = empleados.filter((emp) => Number(emp.activo) === 1);

  const crearAviso = async (e) => {
    e.preventDefault();

    try {
      await api.post("/avisos", {
        titulo,
        mensaje,
        destinatario_id: destinatario === "todos" ? null : Number(destinatario),
      });

      setTitulo("");
      setMensaje("");
      setDestinatario("todos");

      setCreateModal(false);

      await recargarAvisos();

      setPagina(1);
    } catch (error) {
      console.error(error);
    }
  };

  const eliminarAviso = async () => {
    if (!avisoAEliminar) {
      return;
    }

    try {
      await api.delete(`/avisos/${avisoAEliminar}`);

      setDeleteModal(false);
      setAvisoAEliminar(null);

      await recargarAvisos();
    } catch (error) {
      console.error(error);
    }
  };

  const abrirAviso = (aviso) => {
    setAvisoSeleccionado(aviso);
    setViewModal(true);
  };

  const cerrarAviso = () => {
    setViewModal(false);
    setAvisoSeleccionado(null);
  };

  const abrirEliminar = (e, aviso) => {
    e.stopPropagation();

    setAvisoAEliminar(aviso.id);
    setDeleteModal(true);
  };

  const cerrarEliminar = () => {
    setDeleteModal(false);
    setAvisoAEliminar(null);
  };

  const avisosFiltrados = avisos.filter((aviso) => {
    const textoBusqueda = busqueda.trim().toLowerCase();

    const coincideBusqueda =
      !textoBusqueda ||
      String(aviso.titulo || "")
        .toLowerCase()
        .includes(textoBusqueda) ||
      String(aviso.mensaje || "")
        .toLowerCase()
        .includes(textoBusqueda);

    if (!coincideBusqueda) {
      return false;
    }

    if (!filtroDestinatario) {
      return true;
    }

    if (filtroDestinatario === "todos") {
      return !aviso.destinatario_nombre;
    }

    const nombreCompleto = `${aviso.destinatario_nombre || ""} ${
      aviso.destinatario_apellidos || ""
    }`.trim();

    return nombreCompleto.toLowerCase() === filtroDestinatario.toLowerCase();
  });

  const destinatariosHistoricos = Array.from(
    new Set(
      avisos
        .filter((aviso) => aviso.destinatario_nombre)
        .map((aviso) =>
          `${aviso.destinatario_nombre || ""} ${
            aviso.destinatario_apellidos || ""
          }`.trim(),
        )
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, "es"));

  const totalPaginas = Math.ceil(avisosFiltrados.length / porPagina);

  const paginaActual = totalPaginas === 0 ? 1 : Math.min(pagina, totalPaginas);

  const avisosPaginados = avisosFiltrados.slice(
    (paginaActual - 1) * porPagina,
    paginaActual * porPagina,
  );

  const cambiarBusqueda = (valor) => {
    setBusqueda(valor);
    setPagina(1);
  };

  const cambiarDestinatario = (valor) => {
    setFiltroDestinatario(valor);
    setPagina(1);
  };

  const formatearFecha = (fecha) => {
    if (!fecha) {
      return "-";
    }

    const date = new Date(fecha);

    if (Number.isNaN(date.getTime())) {
      return fecha;
    }

    return date.toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const nombreDestinatario = (aviso) => {
    if (!aviso?.destinatario_nombre) {
      return "Todos los empleados";
    }

    return `${aviso.destinatario_nombre} ${
      aviso.destinatario_apellidos || ""
    }`.trim();
  };

  return (
    <div className="avisos-page">
      <div className="avisos-toolbar">
        <div className="avisos-toolbar-left">
          <input
            type="text"
            placeholder="Buscar aviso..."
            value={busqueda}
            onChange={(e) => cambiarBusqueda(e.target.value)}
          />

          <select
            value={filtroDestinatario}
            onChange={(e) => cambiarDestinatario(e.target.value)}
          >
            <option value="">Todos los destinatarios</option>

            <option value="todos">Todos los empleados</option>

            {destinatariosHistoricos.map((nombre) => (
              <option key={nombre} value={nombre}>
                {nombre}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="new-aviso-btn"
          onClick={() => setCreateModal(true)}
        >
          <RiAddLine />

          <span>Nuevo aviso</span>
        </button>
      </div>

      <div className="avisos-list">
        {avisosPaginados.length === 0 ? (
          <div className="avisos-empty">No hay avisos para mostrar</div>
        ) : (
          avisosPaginados.map((aviso) => (
            <div
              key={aviso.id}
              className="aviso-card"
              onClick={() => abrirAviso(aviso)}
            >
              <div className="aviso-card-top">
                <h3>{aviso.titulo}</h3>

                <button
                  type="button"
                  className="aviso-delete-btn"
                  title="Eliminar aviso"
                  aria-label="Eliminar aviso"
                  onClick={(e) => abrirEliminar(e, aviso)}
                >
                  <RiDeleteBin6Fill />
                </button>
              </div>

              <div className="aviso-destinatario">
                {aviso.destinatario_nombre ? <RiUserFill /> : <RiGroupFill />}

                <span>{nombreDestinatario(aviso)}</span>
              </div>

              <p className="aviso-preview">{aviso.mensaje}</p>

              <div className="aviso-card-footer">
                <span>{formatearFecha(aviso.created_at)}</span>

                <span className="aviso-ver">Ver aviso</span>
              </div>
            </div>
          ))
        )}
      </div>

      <Pagination
        pagina={paginaActual}
        setPagina={setPagina}
        totalPaginas={totalPaginas}
      />

      {/* CREAR AVISO */}
      <Modal
        isOpen={createModal}
        title="Nuevo aviso"
        onClose={() => setCreateModal(false)}
      >
        <form className="aviso-create-form" onSubmit={crearAviso}>
          <div className="aviso-form-field">
            <label htmlFor="titulo-aviso">Título</label>

            <input
              id="titulo-aviso"
              type="text"
              placeholder="Título del aviso"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              required
            />
          </div>

          <div className="aviso-form-field">
            <label htmlFor="destinatario-aviso">Destinatario</label>

            <select
              id="destinatario-aviso"
              value={destinatario}
              onChange={(e) => setDestinatario(e.target.value)}
            >
              <option value="todos">Todos los empleados</option>

              {empleadosActivos.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.nombre} {emp.apellidos}
                </option>
              ))}
            </select>
          </div>

          <div className="aviso-form-field">
            <label htmlFor="mensaje-aviso">Mensaje</label>

            <textarea
              id="mensaje-aviso"
              placeholder="Escribe el aviso..."
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              required
            />
          </div>

          <div className="aviso-modal-actions">
            <button
              type="button"
              className="aviso-cancel-btn"
              onClick={() => setCreateModal(false)}
            >
              Cancelar
            </button>

            <button type="submit" className="aviso-send-btn">
              Enviar aviso
            </button>
          </div>
        </form>
      </Modal>

      {/* VISUALIZAR AVISO */}
      <Modal
        isOpen={viewModal}
        title={avisoSeleccionado?.titulo || "Aviso"}
        onClose={cerrarAviso}
      >
        {avisoSeleccionado && (
          <div className="aviso-detail">
            <div className="aviso-detail-info">
              <div>
                {avisoSeleccionado.destinatario_nombre ? (
                  <RiUserFill />
                ) : (
                  <RiGroupFill />
                )}

                <span>{nombreDestinatario(avisoSeleccionado)}</span>
              </div>

              <span className="aviso-detail-fecha">
                {formatearFecha(avisoSeleccionado.created_at)}
              </span>
            </div>

            <div className="aviso-detail-message">
              {avisoSeleccionado.mensaje}
            </div>

            <div className="aviso-modal-actions">
              <button
                type="button"
                className="aviso-close-btn"
                onClick={cerrarAviso}
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* ELIMINAR AVISO */}
      <Modal
        isOpen={deleteModal}
        title="Eliminar aviso"
        onClose={cerrarEliminar}
      >
        <p>¿Seguro que quieres eliminar este aviso?</p>

        <div className="aviso-modal-actions">
          <button
            type="button"
            className="aviso-cancel-btn"
            onClick={cerrarEliminar}
          >
            Cancelar
          </button>

          <button
            type="button"
            className="aviso-confirm-delete-btn"
            onClick={eliminarAviso}
          >
            Sí, eliminar
          </button>
        </div>
      </Modal>
    </div>
  );
}
