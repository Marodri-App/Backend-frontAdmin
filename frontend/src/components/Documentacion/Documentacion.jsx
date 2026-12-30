import { useEffect, useState } from "react";
import api from "../../api/axios";
import Table from "../Table/Table";
import Pagination from "../Pagination/Pagination";
import Modal from "../Modal/Modal";
import { saveAs } from "file-saver";
import "./Documentacion.css";

const TIPOS = {
  empleados: {
    label: "Empleados",
    singular: "empleado",
    endpoint: "/empleados",
  },
  centros: {
    label: "Centros",
    singular: "centro",
    endpoint: "/centros",
  },
  servicios: {
    label: "Servicios",
    singular: "servicio",
    endpoint: "/servicios",
  },
};

const EXTENSIONES = [".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png", ".webp"];

const FORMATOS_VISUALIZABLES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

const TAMANO_MAXIMO = 25 * 1024 * 1024;

const POR_PAGINA = 15;

function formatearFecha(fecha) {
  if (!fecha) return "—";

  const date = new Date(fecha);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatearTamano(tamano) {
  const bytes = Number(tamano);

  if (!Number.isFinite(bytes)) return "—";

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function obtenerNombreEntidad(entidad, tipo) {
  if (tipo === "empleados") {
    return [
      entidad.codigo,
      [entidad.nombre, entidad.apellidos].filter(Boolean).join(" "),
    ]
      .filter(Boolean)
      .join(" - ");
  }

  if (tipo === "servicios") {
    return [entidad.codigo_servicio, entidad.nombre]
      .filter(Boolean)
      .join(" - ");
  }

  return [entidad.codigo, entidad.nombre].filter(Boolean).join(" - ");
}

function normalizarTexto(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

async function obtenerMensajeError(error, mensaje) {
  const data = error.response?.data;

  if (data instanceof Blob) {
    try {
      const contenido = JSON.parse(await data.text());

      return contenido.message || mensaje;
    } catch {
      return mensaje;
    }
  }

  return data?.message || mensaje;
}

export default function Documentacion() {
  const [tipo, setTipo] = useState("empleados");

  const [entidades, setEntidades] = useState([]);
  const [entidadId, setEntidadId] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [mostrarInactivos, setMostrarInactivos] = useState(false);
  const [paginaEntidades, setPaginaEntidades] = useState(1);

  const [documentos, setDocumentos] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [recarga, setRecarga] = useState(0);

  const [cargandoEntidades, setCargandoEntidades] = useState(true);

  const [cargandoDocumentos, setCargandoDocumentos] = useState(false);

  const [errorEntidades, setErrorEntidades] = useState("");
  const [errorDocumentos, setErrorDocumentos] = useState("");

  const [procesando, setProcesando] = useState(false);

  const [subidaModal, setSubidaModal] = useState(false);
  const [edicionModal, setEdicionModal] = useState(false);
  const [borradoModal, setBorradoModal] = useState(false);

  const [documentoSeleccionado, setDocumentoSeleccionado] = useState(null);

  const [archivo, setArchivo] = useState(null);
  const [descripcion, setDescripcion] = useState("");
  const [errorFormulario, setErrorFormulario] = useState("");

  const [visualizacionModal, setVisualizacionModal] = useState(false);

  const [visualizacionBlob, setVisualizacionBlob] = useState(null);

  const [visualizacionUrl, setVisualizacionUrl] = useState("");

  const [visualizacionTipo, setVisualizacionTipo] = useState("");

  const [visualizacionNombre, setVisualizacionNombre] = useState("");

  const [infoModal, setInfoModal] = useState(false);
  const [infoTitle, setInfoTitle] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const mostrarInfo = (title, message) => {
    setInfoTitle(title);
    setInfoMessage(message);
    setInfoModal(true);
  };

  // CARGAR ENTIDADES
  useEffect(() => {
    let cancelado = false;

    const controller = new AbortController();

    const cargarEntidades = async () => {
      setCargandoEntidades(true);
      setErrorEntidades("");
      setEntidades([]);

      try {
        const res = await api.get(TIPOS[tipo].endpoint, {
          signal: controller.signal,
        });

        if (!cancelado) {
          const datos = Array.isArray(res.data) ? res.data : [];

          setEntidades(
            [...datos].sort((a, b) =>
              obtenerNombreEntidad(a, tipo).localeCompare(
                obtenerNombreEntidad(b, tipo),
                "es",
                { numeric: true },
              ),
            ),
          );
        }
      } catch (error) {
        if (!cancelado) {
          console.error(error);

          setErrorEntidades("No se pudieron cargar las entidades.");
        }
      } finally {
        if (!cancelado) {
          setCargandoEntidades(false);
        }
      }
    };

    cargarEntidades();

    return () => {
      cancelado = true;
      controller.abort();
    };
  }, [tipo]);

  // CARGAR DOCUMENTOS
  useEffect(() => {
    let cancelado = false;

    const controller = new AbortController();

    setDocumentos([]);
    setErrorDocumentos("");

    if (!entidadId) {
      setCargandoDocumentos(false);

      return () => {
        controller.abort();
      };
    }

    const cargarDocumentos = async () => {
      setCargandoDocumentos(true);

      try {
        const res = await api.get(`/documentos/${tipo}/${entidadId}`, {
          signal: controller.signal,
        });

        if (!cancelado) {
          setDocumentos(Array.isArray(res.data) ? res.data : []);
        }
      } catch (error) {
        if (!cancelado) {
          console.error(error);

          setErrorDocumentos("No se pudieron cargar los documentos.");
        }
      } finally {
        if (!cancelado) {
          setCargandoDocumentos(false);
        }
      }
    };

    cargarDocumentos();

    return () => {
      cancelado = true;
      controller.abort();
    };
  }, [tipo, entidadId, recarga]);

  // CREAR Y LIBERAR URL DE VISUALIZACIÓN
  useEffect(() => {
    if (!visualizacionBlob) {
      setVisualizacionUrl("");
      return;
    }

    const url = URL.createObjectURL(visualizacionBlob);

    setVisualizacionUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [visualizacionBlob]);

  // CAMBIAR PESTAÑA
  const cambiarTipo = (nuevoTipo) => {
    if (nuevoTipo === tipo || procesando) return;

    setEntidades([]);
    setEntidadId("");
    setBusqueda("");
    setMostrarInactivos(false);
    setDocumentos([]);
    setPagina(1);
    setPaginaEntidades(1);
    setErrorEntidades("");
    setErrorDocumentos("");
    setCargandoEntidades(true);

    setTipo(nuevoTipo);
  };

  // SELECCIONAR ENTIDAD
  const seleccionarEntidad = (id) => {
    if (procesando) return;

    setEntidadId(id ? String(id) : "");
    setDocumentos([]);
    setPagina(1);
    setErrorDocumentos("");
    setCargandoDocumentos(Boolean(id));
  };

  // ACTUALIZAR LISTADO
  const actualizarDocumentos = () => {
    setRecarga((prev) => prev + 1);
  };

  // VALIDAR ARCHIVO
  const validarArchivo = (nuevoArchivo) => {
    if (!nuevoArchivo) {
      return "Selecciona un archivo.";
    }

    const nombre = nuevoArchivo.name.toLowerCase();

    if (!EXTENSIONES.some((extension) => nombre.endsWith(extension))) {
      return "Formato de archivo no permitido.";
    }

    if (nuevoArchivo.size > TAMANO_MAXIMO) {
      return "El archivo supera el tamaño máximo de 25 MB.";
    }

    if (nuevoArchivo.size === 0) {
      return "El archivo está vacío.";
    }

    if (nuevoArchivo.name.length > 255) {
      return "El nombre del archivo es demasiado largo.";
    }

    return "";
  };

  // SELECCIONAR ARCHIVO
  const seleccionarArchivo = (e) => {
    const nuevoArchivo = e.target.files?.[0] || null;

    setErrorFormulario("");

    if (!nuevoArchivo) {
      setArchivo(null);
      return;
    }

    const error = validarArchivo(nuevoArchivo);

    if (error) {
      setErrorFormulario(error);
      setArchivo(null);

      e.target.value = "";

      return;
    }

    setArchivo(nuevoArchivo);
  };

  // ABRIR MODAL DE SUBIDA
  const abrirSubida = () => {
    if (!entidadId || procesando) return;

    setArchivo(null);
    setDescripcion("");
    setErrorFormulario("");
    setSubidaModal(true);
  };

  // CERRAR MODAL DE SUBIDA
  const cerrarSubida = () => {
    if (procesando) return;

    setSubidaModal(false);
    setArchivo(null);
    setDescripcion("");
    setErrorFormulario("");
  };

  // SUBIR DOCUMENTO
  const handleSubirDocumento = async (e) => {
    e.preventDefault();

    if (procesando || !entidadId) return;

    const error = validarArchivo(archivo);

    if (error) {
      setErrorFormulario(error);
      return;
    }

    setProcesando(true);
    setErrorFormulario("");

    try {
      const formData = new FormData();

      formData.append("archivo", archivo);
      formData.append("descripcion", descripcion.trim());

      await api.post(`/documentos/${tipo}/${entidadId}`, formData);

      setSubidaModal(false);
      setArchivo(null);
      setDescripcion("");
      setPagina(1);

      actualizarDocumentos();

      mostrarInfo(
        "Documento subido",
        "El documento se ha subido correctamente.",
      );
    } catch (error) {
      console.error(error);

      setErrorFormulario(
        await obtenerMensajeError(error, "No se pudo subir el documento."),
      );
    } finally {
      setProcesando(false);
    }
  };

  // ABRIR MODAL DE EDICIÓN
  const abrirEdicion = (documento) => {
    if (procesando) return;

    setDocumentoSeleccionado(documento);
    setDescripcion(documento.descripcion || "");
    setArchivo(null);
    setErrorFormulario("");
    setEdicionModal(true);
  };

  // CERRAR MODAL DE EDICIÓN
  const cerrarEdicion = () => {
    if (procesando) return;

    setEdicionModal(false);
    setDocumentoSeleccionado(null);
    setArchivo(null);
    setDescripcion("");
    setErrorFormulario("");
  };

  // EDITAR O REEMPLAZAR DOCUMENTO
  const handleEditarDocumento = async (e) => {
    e.preventDefault();

    if (procesando || !documentoSeleccionado) return;

    if (archivo) {
      const error = validarArchivo(archivo);

      if (error) {
        setErrorFormulario(error);
        return;
      }
    }

    setProcesando(true);
    setErrorFormulario("");

    try {
      const formData = new FormData();

      formData.append("descripcion", descripcion.trim());

      if (archivo) {
        formData.append("archivo", archivo);
      }

      const res = await api.put(
        `/documentos/${documentoSeleccionado.id}`,
        formData,
      );

      setEdicionModal(false);
      setDocumentoSeleccionado(null);
      setArchivo(null);
      setDescripcion("");

      actualizarDocumentos();

      mostrarInfo(
        "Documento actualizado",
        res.data.message || "El documento se ha actualizado correctamente.",
      );
    } catch (error) {
      console.error(error);

      setErrorFormulario(
        await obtenerMensajeError(error, "No se pudo actualizar el documento."),
      );
    } finally {
      setProcesando(false);
    }
  };

  // DESCARGAR DOCUMENTO
  const descargarDocumento = async (documento) => {
    if (procesando) return;

    setProcesando(true);

    try {
      const res = await api.get(`/documentos/${documento.id}/download`, {
        responseType: "blob",
      });

      saveAs(res.data, documento.nombre_original);
    } catch (error) {
      console.error(error);

      mostrarInfo(
        "Error",
        await obtenerMensajeError(error, "No se pudo descargar el documento."),
      );
    } finally {
      setProcesando(false);
    }
  };

  // VISUALIZAR DOCUMENTO
  const visualizarDocumento = async (documento) => {
    if (procesando) return;

    if (!FORMATOS_VISUALIZABLES.includes(documento.tipo_mime)) {
      return;
    }

    setProcesando(true);

    try {
      const res = await api.get(`/documentos/${documento.id}/view`, {
        responseType: "blob",
      });

      setVisualizacionBlob(res.data);
      setVisualizacionTipo(documento.tipo_mime);
      setVisualizacionNombre(documento.nombre_original);
      setVisualizacionModal(true);
    } catch (error) {
      console.error(error);

      mostrarInfo(
        "Error",
        await obtenerMensajeError(error, "No se pudo visualizar el documento."),
      );
    } finally {
      setProcesando(false);
    }
  };

  // CERRAR VISUALIZACIÓN
  const cerrarVisualizacion = () => {
    setVisualizacionModal(false);
    setVisualizacionBlob(null);
    setVisualizacionUrl("");
    setVisualizacionTipo("");
    setVisualizacionNombre("");
  };

  // SOLICITAR BORRADO
  const solicitarBorrado = (documento) => {
    if (procesando) return;

    setDocumentoSeleccionado(documento);
    setBorradoModal(true);
  };

  // CERRAR CONFIRMACIÓN DE BORRADO
  const cerrarBorrado = () => {
    if (procesando) return;

    setBorradoModal(false);
    setDocumentoSeleccionado(null);
  };

  // ELIMINAR DOCUMENTO
  const handleBorrarDocumento = async () => {
    if (procesando || !documentoSeleccionado) return;

    setProcesando(true);

    try {
      await api.delete(`/documentos/${documentoSeleccionado.id}`);

      setBorradoModal(false);
      setDocumentoSeleccionado(null);

      actualizarDocumentos();

      mostrarInfo(
        "Documento eliminado",
        "El documento se ha eliminado correctamente.",
      );
    } catch (error) {
      console.error(error);

      setBorradoModal(false);
      setDocumentoSeleccionado(null);

      mostrarInfo(
        "Error",
        await obtenerMensajeError(error, "No se pudo eliminar el documento."),
      );
    } finally {
      setProcesando(false);
    }
  };

  // FILTRAR ENTIDADES
  const entidadesFiltradas = entidades.filter((entidad) => {
    if (
      tipo === "empleados" &&
      !mostrarInactivos &&
      Number(entidad.activo) !== 1
    ) {
      return false;
    }

    const textoBusqueda = [
      obtenerNombreEntidad(entidad, tipo),
      tipo === "centros" ? entidad.direccion : "",
      tipo === "servicios" ? entidad.nombre_centro : "",
    ].join(" ");

    return normalizarTexto(textoBusqueda).includes(normalizarTexto(busqueda));
  });

  const entidadSeleccionada = entidades.find(
    (entidad) => String(entidad.id) === entidadId,
  );

  // COLUMNAS DE ENTIDADES
  const columnasEntidades =
    tipo === "empleados"
      ? [
          { key: "codigo", label: "Código" },
          { key: "nombre", label: "Nombre" },
          { key: "apellidos", label: "Apellidos" },
          { key: "estado_activo", label: "Estado" },
        ]
      : tipo === "centros"
        ? [
            { key: "codigo", label: "Código" },
            { key: "nombre", label: "Nombre" },
            { key: "direccion", label: "Dirección" },
          ]
        : [
            { key: "codigo_servicio", label: "Código" },
            { key: "nombre", label: "Nombre" },
            { key: "nombre_centro", label: "Centro" },
          ];

  // ACCIONES DE ENTIDADES
  const accionesEntidades = [
    {
      label: "Ver documentos",
      onClick: (entidad) => seleccionarEntidad(entidad.id),
    },
  ];

  // FORMATEAR ENTIDADES
  const entidadesFormateadas = entidadesFiltradas.map((entidad) => ({
    ...entidad,
    estado_activo: Number(entidad.activo) === 1 ? "Activo" : "Inactivo",
  }));

  // PAGINACIÓN DE ENTIDADES
  const totalPaginasEntidades = Math.ceil(
    entidadesFormateadas.length / POR_PAGINA,
  );

  const paginaActualEntidades =
    totalPaginasEntidades === 0
      ? 1
      : Math.min(paginaEntidades, totalPaginasEntidades);

  const entidadesPaginadas = entidadesFormateadas.slice(
    (paginaActualEntidades - 1) * POR_PAGINA,
    paginaActualEntidades * POR_PAGINA,
  );

  // COLUMNAS
  const columns = [
    {
      key: "nombre_original",
      label: "Documento",
    },
    {
      key: "descripcion",
      label: "Descripción",
    },
    {
      key: "tamano_formateado",
      label: "Tamaño",
    },
    {
      key: "fecha_subida_formateada",
      label: "Fecha de subida",
    },
    {
      key: "nombre_subido_por",
      label: "Subido por",
    },
    {
      key: "ultima_edicion_formateada",
      label: "Última edición",
    },
    {
      key: "nombre_editado_por",
      label: "Editado por",
    },
  ];

  // ACCIONES
  const actions = [
    {
      label: "Ver",
      onClick: visualizarDocumento,
      visible: (documento) =>
        FORMATOS_VISUALIZABLES.includes(documento.tipo_mime),
    },
    {
      label: "Descargar",
      onClick: descargarDocumento,
    },
    {
      label: "Editar",
      onClick: abrirEdicion,
    },
    {
      label: "Borrar",
      onClick: solicitarBorrado,
    },
  ];

  // FORMATEAR DATOS PARA LA TABLA
  const documentosFormateados = documentos.map((documento) => ({
    ...documento,

    descripcion: documento.descripcion || "—",

    tamano_formateado: formatearTamano(documento.tamano),

    fecha_subida_formateada: formatearFecha(documento.fecha_subida),

    ultima_edicion_formateada: formatearFecha(documento.ultima_edicion),

    nombre_subido_por: documento.nombre_subido_por || "—",

    nombre_editado_por: documento.nombre_editado_por || "—",
  }));

  const totalPaginas = Math.ceil(documentosFormateados.length / POR_PAGINA);

  const paginaActual = totalPaginas === 0 ? 1 : Math.min(pagina, totalPaginas);

  const paginado = documentosFormateados.slice(
    (paginaActual - 1) * POR_PAGINA,
    paginaActual * POR_PAGINA,
  );

  return (
    <div className="documentacion-page">
      <div className="documentacion-top">
        <h2>Documentación</h2>

        {/* PESTAÑAS */}
        <div className="documentacion-tabs">
          {Object.entries(TIPOS).map(([key, config]) => (
            <button
              key={key}
              type="button"
              className={tipo === key ? "active" : ""}
              aria-pressed={tipo === key}
              disabled={procesando}
              onClick={() => cambiarTipo(key)}
            >
              {config.label}
            </button>
          ))}
        </div>

        {/* BUSCADOR Y ACCIONES */}
        <div className="documentacion-toolbar">
          {!entidadId ? (
            <div className="documentacion-filtros">
              <input
                type="text"
                placeholder={`Buscar ${TIPOS[tipo].singular}...`}
                value={busqueda}
                disabled={cargandoEntidades || procesando}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                  setPaginaEntidades(1);
                }}
              />

              {tipo === "empleados" && (
                <label className="documentacion-filter-checkbox">
                  <input
                    type="checkbox"
                    checked={mostrarInactivos}
                    disabled={cargandoEntidades || procesando}
                    onChange={(e) => {
                      setMostrarInactivos(e.target.checked);
                      setPaginaEntidades(1);
                    }}
                  />

                  <span>Mostrar inactivos</span>
                </label>
              )}
            </div>
          ) : (
            <>
              <div className="documentacion-actions">
                <button
                  type="button"
                  className="documentacion-volver"
                  disabled={procesando}
                  onClick={() => seleccionarEntidad("")}
                >
                  Volver al listado
                </button>
              </div>

              <div className="documentacion-actions">
                <button
                  type="button"
                  disabled={procesando || cargandoDocumentos}
                  onClick={abrirSubida}
                >
                  Subir documento
                </button>
              </div>
            </>
          )}
        </div>

        {entidadSeleccionada && (
          <div className="documentacion-entidad">
            <strong>{obtenerNombreEntidad(entidadSeleccionada, tipo)}</strong>

            <span>
              {cargandoDocumentos
                ? "Cargando documentos..."
                : errorDocumentos
                  ? "Documentos no disponibles"
                  : `${documentos.length} ${
                      documentos.length === 1 ? "documento" : "documentos"
                    }`}
            </span>
          </div>
        )}
      </div>

      {/* CONTENIDO */}
      {errorEntidades ? (
        <div className="documentacion-empty documentacion-error">
          {errorEntidades}
        </div>
      ) : cargandoEntidades ? (
        <div className="documentacion-empty">
          Cargando {TIPOS[tipo].label.toLowerCase()}...
        </div>
      ) : !entidadId ? (
        <>
          <div className="documentacion-tabla-entidades">
            <Table
              columns={columnasEntidades}
              data={entidadesPaginadas}
              actions={accionesEntidades}
            />
          </div>

          <Pagination
            pagina={paginaActualEntidades}
            setPagina={setPaginaEntidades}
            totalPaginas={totalPaginasEntidades}
          />
        </>
      ) : cargandoDocumentos ? (
        <div className="documentacion-empty">Cargando documentos...</div>
      ) : errorDocumentos ? (
        <div className="documentacion-empty documentacion-error">
          {errorDocumentos}

          <div className="documentacion-actions">
            <button type="button" onClick={actualizarDocumentos}>
              Reintentar
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            className={`documentacion-tabla ${procesando ? "procesando" : ""}`}
          >
            <Table
              columns={columns}
              data={paginado.map((documento) => ({
                ...documento,
                descripcion_original: documentos.find(
                  (item) => item.id === documento.id,
                )?.descripcion,
              }))}
              actions={actions.map((action) => ({
                ...action,
                onClick: (documento) =>
                  action.onClick({
                    ...documento,
                    descripcion: documento.descripcion_original,
                  }),
              }))}
            />
          </div>

          <Pagination
            pagina={paginaActual}
            setPagina={setPagina}
            totalPaginas={totalPaginas}
          />
        </>
      )}

      {/* MODAL SUBIDA */}
      <Modal
        isOpen={subidaModal}
        title="Subir documento"
        onClose={cerrarSubida}
      >
        <form className="documentacion-form" onSubmit={handleSubirDocumento}>
          <div className="documentacion-form-field">
            <label>Asociado a</label>

            <div className="documentacion-archivo-actual">
              {entidadSeleccionada &&
                obtenerNombreEntidad(entidadSeleccionada, tipo)}
            </div>
          </div>

          <div className="documentacion-form-field">
            <label htmlFor="documentacion-archivo">Archivo</label>

            <input
              id="documentacion-archivo"
              type="file"
              accept={EXTENSIONES.join(",")}
              disabled={procesando}
              onChange={seleccionarArchivo}
              required
            />

            <small>PDF, DOC, DOCX, JPG, JPEG, PNG y WebP. Máximo 25 MB.</small>
          </div>

          <div className="documentacion-form-field">
            <label htmlFor="documentacion-descripcion">Descripción</label>

            <textarea
              id="documentacion-descripcion"
              placeholder="Descripción del documento..."
              value={descripcion}
              maxLength={10000}
              disabled={procesando}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </div>

          {errorFormulario && (
            <p className="documentacion-error">{errorFormulario}</p>
          )}

          <div className="documentacion-form-actions">
            <button type="submit" disabled={procesando || !archivo}>
              {procesando ? "Subiendo..." : "Subir"}
            </button>

            <button type="button" disabled={procesando} onClick={cerrarSubida}>
              Cancelar
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL EDICIÓN */}
      <Modal
        isOpen={edicionModal}
        title="Editar documento"
        onClose={cerrarEdicion}
      >
        <form className="documentacion-form" onSubmit={handleEditarDocumento}>
          <div className="documentacion-form-field">
            <label>Archivo actual</label>

            <div className="documentacion-archivo-actual">
              {documentoSeleccionado?.nombre_original}
            </div>
          </div>

          <div className="documentacion-form-field">
            <label htmlFor="documentacion-reemplazo">
              Reemplazar archivo (opcional)
            </label>

            <input
              id="documentacion-reemplazo"
              type="file"
              accept={EXTENSIONES.join(",")}
              disabled={procesando}
              onChange={seleccionarArchivo}
            />

            <small>
              Si no seleccionas ningún archivo, se conservará el documento
              actual.
            </small>

            {archivo && (
              <p className="documentacion-aviso">
                El archivo anterior será sustituido por el nuevo. Se conservará
                la fecha de subida original.
              </p>
            )}
          </div>

          <div className="documentacion-form-field">
            <label htmlFor="documentacion-editar-descripcion">
              Descripción
            </label>

            <textarea
              id="documentacion-editar-descripcion"
              value={descripcion}
              maxLength={10000}
              disabled={procesando}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </div>

          {errorFormulario && (
            <p className="documentacion-error">{errorFormulario}</p>
          )}

          <div className="documentacion-form-actions">
            <button type="submit" disabled={procesando}>
              {procesando ? "Guardando..." : "Guardar"}
            </button>

            <button type="button" disabled={procesando} onClick={cerrarEdicion}>
              Cancelar
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL VISUALIZACIÓN */}
      <Modal
        isOpen={visualizacionModal}
        title={visualizacionNombre}
        onClose={cerrarVisualizacion}
      >
        <div className="documentacion-preview">
          {visualizacionUrl &&
            (visualizacionTipo === "application/pdf" ? (
              <iframe src={visualizacionUrl} title={visualizacionNombre} />
            ) : (
              <img src={visualizacionUrl} alt={visualizacionNombre} />
            ))}

          <div className="documentacion-form-actions">
            <button
              type="button"
              onClick={() => saveAs(visualizacionBlob, visualizacionNombre)}
              disabled={!visualizacionBlob}
            >
              Descargar
            </button>

            <button type="button" onClick={cerrarVisualizacion}>
              Cerrar
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL BORRADO */}
      <Modal
        isOpen={borradoModal}
        title="Eliminar documento"
        onClose={cerrarBorrado}
      >
        <p>¿Seguro que quieres eliminar este documento?</p>

        <div className="documentacion-archivo-actual">
          {documentoSeleccionado?.nombre_original}
        </div>

        <p>Esta acción no se puede deshacer.</p>

        <div className="documentacion-form-actions">
          <button
            type="button"
            disabled={procesando}
            onClick={handleBorrarDocumento}
          >
            {procesando ? "Eliminando..." : "Sí, eliminar"}
          </button>

          <button type="button" disabled={procesando} onClick={cerrarBorrado}>
            Cancelar
          </button>
        </div>
      </Modal>

      {/* MODAL INFORMACIÓN */}
      <Modal
        isOpen={infoModal}
        title={infoTitle}
        onClose={() => setInfoModal(false)}
      >
        <p>{infoMessage}</p>

        <div className="documentacion-form-actions">
          <button type="button" onClick={() => setInfoModal(false)}>
            Aceptar
          </button>
        </div>
      </Modal>
    </div>
  );
}
