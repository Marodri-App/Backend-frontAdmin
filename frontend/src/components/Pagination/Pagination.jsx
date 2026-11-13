import "./Pagination.css";

export default function Pagination({ pagina, setPagina, totalPaginas }) {
  if (totalPaginas <= 1) return null;

  const generarPaginas = () => {
    const paginas = [];

    if (totalPaginas <= 7) {
      for (let i = 1; i <= totalPaginas; i++) {
        paginas.push(i);
      }

      return paginas;
    }

    paginas.push(1);

    if (pagina > 4) {
      paginas.push("inicio-ellipsis");
    }

    const inicio = Math.max(2, pagina - 1);
    const fin = Math.min(totalPaginas - 1, pagina + 1);

    for (let i = inicio; i <= fin; i++) {
      paginas.push(i);
    }

    if (pagina < totalPaginas - 3) {
      paginas.push("fin-ellipsis");
    }

    paginas.push(totalPaginas);

    return paginas;
  };

  const paginas = generarPaginas();

  return (
    <div className="pagination">
      <button
        className="pagination-arrow"
        disabled={pagina === 1}
        onClick={() => setPagina(pagina - 1)}
      >
        ‹
      </button>

      {paginas.map((item) => {
        if (item === "inicio-ellipsis" || item === "fin-ellipsis") {
          return (
            <span key={item} className="pagination-ellipsis">
              ...
            </span>
          );
        }

        return (
          <button
            key={item}
            className={pagina === item ? "active-page" : ""}
            onClick={() => setPagina(item)}
          >
            {item}
          </button>
        );
      })}

      <button
        className="pagination-arrow"
        disabled={pagina === totalPaginas}
        onClick={() => setPagina(pagina + 1)}
      >
        ›
      </button>
    </div>
  );
}
