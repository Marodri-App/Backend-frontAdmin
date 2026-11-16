import { useState } from "react";
import EntityPage from "../components/EntityPage/EntityPage";
import InformesGraficos from "../components/InformesGraficos/InformesGraficos";
import { informesConfig } from "../config/informesConfig";

export default function Informes() {
  const [mostrarGraficos, setMostrarGraficos] = useState(false);

  return (
    <>
      <div style={{ display: mostrarGraficos ? "none" : "block" }}>
        <EntityPage
          config={informesConfig}
          onVerGraficos={() => setMostrarGraficos(true)}
        />
      </div>

      {mostrarGraficos && (
        <div className="entity-page">
          <div className="entity-top">
            <h2>{informesConfig.title}</h2>

            <div className="entity-toolbar">
              <div className="entity-toolbar-left" />

              <div className="entity-actions">
                <button type="button" onClick={() => setMostrarGraficos(false)}>
                  Ver tabla
                </button>
              </div>
            </div>
          </div>

          <InformesGraficos />
        </div>
      )}
    </>
  );
}
