import { useEffect, useState } from "react";
import api from "../../api/axios";
import "./EntityPage.css";
import Table from "../Table/Table";
import Pagination from "../Pagination/Pagination";
import Modal from "../Modal/Modal";
import AddressForm from "../AddressForm/AddressForm";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

export default function EntityPage({
  config,
  onVerGraficos = null,
  ocultarContenido = false,
}) {
  const {
    title = "",
    endpoint = "",
    columns = [],
    formFields = [],
    mapData = null,
    features = {},
    actions: configActions = [],
    filters = [],
    afterCreateAction = null,
  } = config;

  const [data, setData] = useState([]);
  const [form, setForm] = useState({});
  const [editando, setEditando] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);

  const calcularFilasPorPagina = () => {
    const alturaDisponible = window.innerHeight - 360;
    const alturaFila = 42;

    const filas = Math.floor(alturaDisponible / alturaFila);

    return Math.min(15, Math.max(5, filas));
  };

  const [porPagina, setPorPagina] = useState(calcularFilasPorPagina());

  const [modal, setModal] = useState(false);

  const [sortConfig, setSortConfig] = useState({
    key: null,
    direction: "asc",
  });

  const [passwordModal, setPasswordModal] = useState(false);
  const [password, setPassword] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [idAEliminar, setIdAEliminar] = useState(null);
  const [actionModal, setActionModal] = useState(false);
  const [actionPendiente, setActionPendiente] = useState(null);
  const [actionRow, setActionRow] = useState(null);
  const [actionDespuesDeEditar, setActionDespuesDeEditar] = useState(null);
  const [selectData, setSelectData] = useState({});
  const [resetPassword, setResetPassword] = useState(false);
  const [filterValues, setFilterValues] = useState({});
  const [ejecutarAccionAlCrear, setEjecutarAccionAlCrear] = useState(false);
  const [afterCreateData, setAfterCreateData] = useState(null);
  const [afterCreateWriteModal, setAfterCreateWriteModal] = useState(false);
  const [createInfoModal, setCreateInfoModal] = useState(false);
  const [createInfoTitle, setCreateInfoTitle] = useState("");
  const [createInfoMessage, setCreateInfoMessage] = useState("");
  const isEmpleados = endpoint === "empleados";

  const fetchData = async () => {
    try {
      const res = await api.get(`/${endpoint}`);

      setData(res.data || []);
    } catch (error) {
      console.error(error);

      setData([]);
    }
  };

  useEffect(() => {
    const actualizarFilas = () => {
      setPorPagina(calcularFilasPorPagina());

      setPagina(1);
    };

    window.addEventListener("resize", actualizarFilas);

    return () => {
      window.removeEventListener("resize", actualizarFilas);
    };
  }, []);

  useEffect(() => {
    if (!endpoint) {
      return;
    }

    let cancelado = false;

    const cargarDatos = async () => {
      try {
        const res = await api.get(`/${endpoint}`);

        if (!cancelado) {
          setData(res.data || []);
        }
      } catch (error) {
        if (!cancelado) {
          console.error(error);
          setData([]);
        }
      }
    };

    cargarDatos();

    return () => {
      cancelado = true;
    };
  }, [endpoint]);

  useEffect(() => {
    const cargarSelects = async () => {
      const selects = formFields.filter(
        (f) => f.type === "select" && f.endpoint,
      );

      const resultados = {};

      for (const select of selects) {
        try {
          const res = await api.get(`/${select.endpoint}`);

          resultados[select.endpoint] = res.data || [];
        } catch (error) {
          console.error(error);

          resultados[select.endpoint] = [];
        }
      }
      setSelectData(resultados);
    };

    cargarSelects();
  }, [formFields]);

  useEffect(() => {
    if (!afterCreateWriteModal || !afterCreateData || !afterCreateAction) {
      return;
    }

    let cancelado = false;

    const ejecutarAfterCreate = async () => {
      try {
        const resultado = await afterCreateAction.onClick(afterCreateData, api);

        if (cancelado) {
          return;
        }

        setAfterCreateWriteModal(false);
        setAfterCreateData(null);

        if (resultado) {
          setCreateInfoTitle(resultado.title || "Información");
          setCreateInfoMessage(resultado.message || "");
          setCreateInfoModal(true);
        }

        fetchData();
      } catch (error) {
        if (cancelado) {
          return;
        }

        console.error(error);

        setAfterCreateWriteModal(false);
        setAfterCreateData(null);
        setCreateInfoTitle("Error");
        setCreateInfoMessage(
          "El registro se ha creado, pero no se pudo completar la escritura NFC.",
        );

        setCreateInfoModal(true);

        fetchData();
      }
    };

    ejecutarAfterCreate();

    return () => {
      cancelado = true;
    };
  }, [afterCreateWriteModal, afterCreateData, afterCreateAction, fetchData]);

  const cerrarAfterCreateWrite = () => {
    setAfterCreateWriteModal(false);
    setAfterCreateData(null);
  };

  const resetForm = () => {
    setForm({});
    setEditando(null);
    setResetPassword(false);
    setEjecutarAccionAlCrear(false);
    setActionDespuesDeEditar(null);
  };

  const evitarSubmitEnter = (e) => {
    if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") {
      e.preventDefault();
    }
  };

  const aplicarFiltro = (item, filter) => {
    const value = filterValues[filter.name];

    if (typeof filter.filterFn === "function") {
      return filter.filterFn(item, value, filterValues);
    }

    if (filter.type === "dateRange") {
      const from = value?.from || "";

      const to = value?.to || "";

      if (!from && !to) {
        return true;
      }

      const rawValue = item[filter.field];

      if (!rawValue) {
        return false;
      }

      const fecha = new Date(rawValue);

      if (Number.isNaN(fecha.getTime())) {
        return false;
      }

      if (from) {
        const desde = new Date(`${from}T00:00:00`);

        if (fecha < desde) {
          return false;
        }
      }

      if (to) {
        const hasta = new Date(`${to}T23:59:59`);

        if (fecha > hasta) {
          return false;
        }
      }

      return true;
    }

    if (value === undefined || value === null || value === "") {
      return true;
    }

    if (filter.type === "checkbox") {
      return true;
    }

    const field = filter.field || filter.name;

    return String(item[field]) === String(value);
  };

  const filtrado = data.filter((item) => {
    if (!item) {
      return false;
    }

    if (features.search !== false && busqueda) {
      const coincideBusqueda = JSON.stringify(item)
        .toLowerCase()
        .includes(busqueda.toLowerCase());

      if (!coincideBusqueda) {
        return false;
      }
    }

    return filters.every((filter) => aplicarFiltro(item, filter));
  });

  const dataMapeada = filtrado.map((item) => (mapData ? mapData(item) : item));

  const ordenar = (key) => {
    let direction = "asc";

    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }

    setSortConfig({
      key,
      direction,
    });
  };

  const ordenado = [...dataMapeada].sort((a, b) => {
    if (!sortConfig.key) {
      return 0;
    }

    const valorA = a[sortConfig.key];
    const valorB = b[sortConfig.key];
    const numA = parseFloat(valorA);
    const numB = parseFloat(valorB);

    let resultado = 0;

    if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
      resultado = numA - numB;
    } else {
      resultado = String(valorA ?? "").localeCompare(
        String(valorB ?? ""),
        "es",
        {
          sensitivity: "base",
        },
      );
    }

    return sortConfig.direction === "asc" ? resultado : -resultado;
  });

  const totalPaginas = Math.ceil(ordenado.length / porPagina);

  const paginaActual = totalPaginas === 0 ? 1 : Math.min(pagina, totalPaginas);

  const paginado = ordenado.slice(
    (paginaActual - 1) * porPagina,
    paginaActual * porPagina,
  );

  const exportarExcel = async () => {
    const workbook = new ExcelJS.Workbook();

    const worksheet = workbook.addWorksheet(title || "Datos");

    worksheet.columns = columns.map((col) =>
      typeof col === "string"
        ? {
            header: col,
            key: col,
          }
        : {
            header: col.label,
            key: col.key,
          },
    );

    ordenado.forEach((row) => {
      worksheet.addRow(row);
    });

    const buffer = await workbook.xlsx.writeBuffer();

    saveAs(new Blob([buffer]), `${endpoint.replaceAll("/", "-")}.xlsx`);
  };

  const generarPassword = async () => {
    if (!editando) {
      return;
    }

    try {
      const res = await api.put(`/${endpoint}/${editando.id}`, {
        resetPassword: true,
      });

      const pass = res.data.password;

      if (!pass) {
        return;
      }

      setForm((prev) => ({
        ...prev,
        password: pass,
      }));

      setPassword(pass);

      setPasswordModal(true);

      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const copiarPassword = async () => {
    await navigator.clipboard.writeText(password);

    setCopiado(true);

    setTimeout(() => {
      setCopiado(false);
    }, 1500);
  };

  const guardar = async (e) => {
    e.preventDefault();

    const payload = {
      ...form,
    };

    try {
      if (editando) {
        if (
          actionDespuesDeEditar?.requiredFields &&
          actionDespuesDeEditar.requiredFields.some(
            (field) => !String(payload[field] || "").trim(),
          )
        ) {
          return;
        }

        if (!payload.password) {
          delete payload.password;
        }

        payload.resetPassword = isEmpleados && resetPassword;

        await api.put(`/${endpoint}/${editando.id}`, payload);

        if (actionDespuesDeEditar) {
          await actionDespuesDeEditar.onClick(editando, api, fetchData);
        }

        setModal(false);

        resetForm();

        fetchData();
      } else {
        const res = await api.post(`/${endpoint}`, payload);

        if (res?.data?.password) {
          setPassword(res.data.password);

          setPasswordModal(true);
        }

        const ejecutarNfc = afterCreateAction && ejecutarAccionAlCrear;

        setModal(false);

        resetForm();

        fetchData();

        if (ejecutarNfc) {
          setAfterCreateData({
            response: res.data,
            payload,
          });

          setAfterCreateWriteModal(true);
        }
      }
    } catch (error) {
      console.error(error);
    }

    setResetPassword(false);
  };

  const eliminarConfirmado = async () => {
    try {
      await api.delete(`/${endpoint}/${idAEliminar}`);

      setDeleteModal(false);

      setIdAEliminar(null);

      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const ejecutarAction = async (action, row = null) => {
    try {
      await action.onClick(row, api, fetchData);

      if (action.refresh !== false) {
        await fetchData();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const ejecutarActionConfirmada = async () => {
    if (!actionPendiente) {
      return;
    }

    await ejecutarAction(actionPendiente, actionRow);

    setActionModal(false);
    setActionPendiente(null);
    setActionRow(null);
  };

  const obtenerOpcionesFiltro = (filter) => {
    if (!filter.dynamicOptions) {
      return filter.options || [];
    }

    const field = filter.field || filter.name;

    const valores = [
      ...new Set(
        data
          .map((item) => item[field])
          .filter(
            (value) => value !== null && value !== undefined && value !== "",
          ),
      ),
    ];

    valores.sort((a, b) => {
      const numA = Number(a);

      const numB = Number(b);

      if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
        return numA - numB;
      }

      return String(a).localeCompare(String(b), "es", {
        sensitivity: "base",
      });
    });

    return valores.map((value) => ({
      value: String(value),
      label: String(value),
    }));
  };

  const actions = [];

  if (features.edit !== false) {
    actions.push({
      label: "Editar",

      onClick: (row) => {
        const clean = {
          ...row,
        };

        delete clean.password;

        setForm(clean);
        setEditando(row);
        setResetPassword(false);
        setModal(true);
      },
    });
  }

  if (features.delete !== false) {
    actions.push({
      label: "Borrar",

      onClick: (row) => {
        setIdAEliminar(row.id);
        setDeleteModal(true);
      },
    });
  }

  configActions
    .filter((action) => !action.global)
    .forEach((action) => {
      actions.push({
        label: action.label,

        visible: action.visible,

        onClick: (row) => {
          const editarAntes =
            typeof action.editBeforeAction === "function"
              ? action.editBeforeAction(row)
              : action.editBeforeAction;

          if (editarAntes) {
            const clean = {
              ...row,
            };

            delete clean.password;

            setForm(clean);
            setEditando(row);
            setResetPassword(false);
            setActionDespuesDeEditar(action);
            setModal(true);

            return;
          }

          const necesitaConfirmacion =
            typeof action.confirm === "function"
              ? action.confirm(row)
              : action.confirm;

          if (necesitaConfirmacion) {
            setActionPendiente(action);
            setActionRow(row);
            setActionModal(true);
            return;
          }

          ejecutarAction(action, row);
        },
      });
    });

  const globalActions = configActions.filter((action) => action.global);

  const cambiarFiltro = (name, value) => {
    setFilterValues((prev) => ({
      ...prev,
      [name]: value,
    }));

    setPagina(1);
  };

  return (
    <div className="entity-page">
      <div className="entity-top">
        <h2>{title}</h2>

        <div className="entity-toolbar">
          <div className="entity-toolbar-left">
            {features.search !== false && (
              <input
                className="search-input"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value);

                  setPagina(1);
                }}
                placeholder="Buscar..."
              />
            )}

            {filters.length > 0 && (
              <div className="entity-filters">
                {filters.map((filter) => {
                  if (filter.type === "dateRange") {
                    const value = filterValues[filter.name] || {};

                    return (
                      <div className="entity-filter-date" key={filter.name}>
                        <span>{filter.label}</span>

                        <input
                          type="date"
                          value={value.from || ""}
                          onChange={(e) =>
                            cambiarFiltro(filter.name, {
                              ...value,
                              from: e.target.value,
                            })
                          }
                        />

                        <span>a</span>

                        <input
                          type="date"
                          value={value.to || ""}
                          onChange={(e) =>
                            cambiarFiltro(filter.name, {
                              ...value,
                              to: e.target.value,
                            })
                          }
                        />
                      </div>
                    );
                  }

                  if (filter.type === "select") {
                    const options = obtenerOpcionesFiltro(filter);

                    return (
                      <select
                        key={filter.name}
                        value={filterValues[filter.name] || ""}
                        onChange={(e) =>
                          cambiarFiltro(filter.name, e.target.value)
                        }
                      >
                        <option value="">
                          {filter.placeholder || filter.label}
                        </option>

                        {options.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    );
                  }

                  if (filter.type === "checkbox") {
                    return (
                      <label
                        className="entity-filter-checkbox"
                        key={filter.name}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(filterValues[filter.name])}
                          onChange={(e) =>
                            cambiarFiltro(filter.name, e.target.checked)
                          }
                        />

                        <span>{filter.label}</span>
                      </label>
                    );
                  }

                  return null;
                })}
              </div>
            )}
          </div>

          <div className="entity-actions">
            {features.create !== false && (
              <button
                onClick={() => {
                  resetForm();

                  setModal(true);
                }}
              >
                Crear
              </button>
            )}

            {globalActions.map((action) => (
              <button
                key={action.label}
                onClick={() => {
                  if (action.confirm) {
                    setActionPendiente(action);

                    setActionRow(null);

                    setActionModal(true);

                    return;
                  }

                  ejecutarAction(action);
                }}
              >
                {action.label}
              </button>
            ))}
            {onVerGraficos && (
              <button type="button" onClick={onVerGraficos}>
                Ver gráficos
              </button>
            )}
            {features.exportExcel !== false && (
              <button onClick={exportarExcel}>Exportar Excel</button>
            )}
          </div>
        </div>
      </div>

      {!ocultarContenido && (
        <>
          <Table
            columns={columns}
            data={paginado}
            sortConfig={sortConfig}
            onSort={ordenar}
            actions={actions}
          />

          {features.pagination !== false && (
            <Pagination
              pagina={paginaActual}
              setPagina={setPagina}
              totalPaginas={totalPaginas}
            />
          )}
        </>
      )}

      <Modal
        isOpen={modal}
        title={editando ? `Editar ${title}` : `Crear ${title}`}
        onClose={() => {
          setModal(false);

          resetForm();
        }}
      >
        <form
          className="entity-form"
          onSubmit={guardar}
          onKeyDown={evitarSubmitEnter}
        >
          <div className="entity-form-grid">
            {formFields.map((f) => (
              <div
                className={`entity-form-field ${
                  f.fullWidth ? "full-width" : ""
                }`}
                key={f.name}
              >
                <label htmlFor={f.name}>{f.label}</label>

                {f.type === "select" ? (
                  <select
                    id={f.name}
                    value={form[f.name] || ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [f.name]: e.target.value,
                      })
                    }
                  >
                    <option value="">Seleccionar {f.label}</option>

                    {(selectData[f.endpoint] || f.options || []).map((opt) => {
                      const value = f.endpoint ? opt[f.optionValue] : opt.value;

                      const label = f.endpoint ? opt[f.optionLabel] : opt.label;

                      return (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                ) : f.type === "addressGroup" ? (
                  <AddressForm form={form} setForm={setForm} />
                ) : f.type === "textarea" ? (
                  <textarea
                    id={f.name}
                    rows={4}
                    placeholder={f.label}
                    value={form[f.name] || ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [f.name]: e.target.value,
                      })
                    }
                  />
                ) : (
                  <input
                    id={f.name}
                    type={f.type || "text"}
                    placeholder={f.label}
                    value={form[f.name] || ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [f.name]: e.target.value,
                      })
                    }
                  />
                )}
              </div>
            ))}
          </div>

          {afterCreateAction && !editando && (
            <label
              style={{
                marginTop: "15px",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: "8px",
                width: "100%",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={ejecutarAccionAlCrear}
                onChange={(e) => setEjecutarAccionAlCrear(e.target.checked)}
                style={{
                  width: "auto",
                  margin: 0,
                  flex: "0 0 auto",
                }}
              />

              <span
                style={{
                  display: "inline",
                  width: "auto",
                  textAlign: "left",
                }}
              >
                {afterCreateAction.label ||
                  "Grabar tarjeta NFC después de crear el centro"}
              </span>
            </label>
          )}

          {isEmpleados &&
            editando &&
            features.passwordEditOptional !== false && (
              <button type="button" onClick={generarPassword}>
                Generar contraseña
              </button>
            )}

          <div className="entity-form-actions">
            <button type="submit">{editando ? "Actualizar" : "Crear"}</button>

            <button
              type="button"
              onClick={() => {
                setModal(false);

                resetForm();
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={afterCreateWriteModal}
        title="Esperando tarjeta NFC"
        onClose={cerrarAfterCreateWrite}
      >
        <p>Acerca la tarjeta NFC al lector para grabar el centro.</p>

        <p>
          La escritura comenzará automáticamente cuando se detecte la tarjeta.
        </p>

        <div className="entity-form-actions">
          <button type="button" onClick={cerrarAfterCreateWrite}>
            Cancelar
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={deleteModal}
        title="Confirmar eliminación"
        onClose={() => setDeleteModal(false)}
      >
        <p>¿Seguro que quieres eliminar este registro?</p>

        <div className="entity-form-actions">
          <button onClick={eliminarConfirmado}>Sí</button>

          <button onClick={() => setDeleteModal(false)}>No</button>
        </div>
      </Modal>

      <Modal
        isOpen={actionModal}
        title={actionPendiente?.confirmTitle || "Confirmar acción"}
        onClose={() => {
          setActionModal(false);

          setActionPendiente(null);

          setActionRow(null);
        }}
      >
        <p>
          {typeof actionPendiente?.confirmMessage === "function"
            ? actionPendiente.confirmMessage(actionRow)
            : actionPendiente?.confirmMessage ||
              "¿Seguro que quieres realizar esta acción?"}
        </p>

        <div className="entity-form-actions">
          <button type="button" onClick={ejecutarActionConfirmada}>
            Sí
          </button>

          <button
            type="button"
            onClick={() => {
              setActionModal(false);

              setActionPendiente(null);

              setActionRow(null);
            }}
          >
            No
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={passwordModal}
        title="Contraseña generada"
        onClose={() => setPasswordModal(false)}
      >
        <input value={password} readOnly />

        <div className="entity-form-actions">
          <button onClick={copiarPassword}>
            {copiado ? "Copiado" : "Copiar"}
          </button>

          <button onClick={() => setPasswordModal(false)}>Cerrar</button>
        </div>
      </Modal>

      <Modal
        isOpen={createInfoModal}
        title={createInfoTitle}
        onClose={() => setCreateInfoModal(false)}
      >
        <p>{createInfoMessage}</p>

        <div className="entity-form-actions">
          <button type="button" onClick={() => setCreateInfoModal(false)}>
            Aceptar
          </button>
        </div>
      </Modal>
    </div>
  );
}
