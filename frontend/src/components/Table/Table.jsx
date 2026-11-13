import { RiEdit2Fill, RiDeleteBin6Fill } from "react-icons/ri";
import "./Table.css";

export default function Table({
  columns = [],
  data = [],
  actions = [],
  sortConfig = {},
  onSort = null,
}) {
  const formatLabel = (text) => {
    return text
      .replace(/[_-]/g, " ")
      .replace(/^./, (char) => char.toUpperCase());
  };

  const getColumnKey = (col) => {
    return typeof col === "object" ? col.key : col;
  };

  const getColumnLabel = (col) => {
    if (typeof col === "object") {
      return col.label || formatLabel(col.key);
    }

    return formatLabel(col);
  };

  const renderActionContent = (action) => {
    if (action.label === "Editar") {
      return <RiEdit2Fill />;
    }

    if (action.label === "Borrar") {
      return <RiDeleteBin6Fill />;
    }

    return action.label;
  };

  return (
    <div className="table-wrapper">
      <table className="table-component">
        <thead>
          <tr>
            {columns.map((col, index) => {
              const key = getColumnKey(col);
              const label = getColumnLabel(col);

              return (
                <th
                  key={index}
                  onClick={() => onSort && onSort(key)}
                  className={onSort ? "sortable-column" : ""}
                >
                  <span className="table-header-content">
                    {label}

                    {sortConfig?.key === key && (
                      <span className="sort-indicator">
                        {sortConfig.direction === "asc" ? "▲" : "▼"}
                      </span>
                    )}
                  </span>
                </th>
              );
            })}

            {actions.length > 0 && <th className="actions-column">Acciones</th>}
          </tr>
        </thead>

        <tbody>
          {data.length === 0 ? (
            <tr>
              <td
                className="table-empty"
                colSpan={columns.length + (actions.length > 0 ? 1 : 0)}
              >
                No hay datos para mostrar
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr key={row.id || i}>
                {columns.map((col, index) => {
                  const key = getColumnKey(col);

                  return <td key={index}>{row?.[key] ?? "-"}</td>;
                })}

                {actions.length > 0 && (
                  <td className="table-actions">
                    {actions
                      .filter(
                        (action) => !action.visible || action.visible(row),
                      )
                      .map((action, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={action.className || ""}
                          onClick={() => action.onClick(row)}
                          title={action.label}
                          aria-label={action.label}
                        >
                          {renderActionContent(action)}
                        </button>
                      ))}
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
