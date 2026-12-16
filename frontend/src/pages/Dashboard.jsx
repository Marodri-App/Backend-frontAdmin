import { useState } from "react";
import Empleados from "./Empleados";
import Admins from "./Admins";
import Centros from "./Centros";
import "./Dashboard.css";
import Servicios from "./Servicios";
import Informes from "./Informes";
import Avisos from "./Avisos";
import Mapa from "./Mapa";
import Fichajes from "./fichajes";
import Nfc from "./Nfc";
import MapaPantallaCompleta from "../components/Mapa/MapaPantallaCompleta";
import Documentacion from "../components/Documentacion/Documentacion";

import logo from "../assets/Marodri-Principal.svg";

import {
  RiMenuLine,
  RiMapPin2Fill,
  RiUser3Fill,
  RiBuilding2Fill,
  RiToolsFill,
  RiTimeFill,
  RiFileList3Fill,
  RiFolderOpenFill,
  RiMessage2Fill,
  RiAdminFill,
  RiRfidFill,
  RiLogoutBoxRLine,
} from "react-icons/ri";

export default function Dashboard({ logout }) {
  const [page, setPage] = useState("mapa"); //Cambiar la pagina inicial al entrar
  const [collapsed, setCollapsed] = useState(false);

  const [mapaPantallaCompleta, setMapaPantallaCompleta] = useState(false);

  if (mapaPantallaCompleta) {
    return (
      <MapaPantallaCompleta onVolver={() => setMapaPantallaCompleta(false)} />
    );
  }

  return (
    <div className="dashboard">
      <div className={`dashboard-sidebar ${collapsed ? "collapsed" : ""}`}>
        <div className="dashboard-top">
          {!collapsed && <img src={logo} alt="Logo" />}

          <button
            className="dashboard-toggle"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expandir menú" : "Minimizar menú"}
          >
            <RiMenuLine />
          </button>
        </div>

        <div className="dasboard-work">
          <button
            onClick={() => setPage("mapa")}
            title={collapsed ? "Mapa" : undefined}
          >
            <RiMapPin2Fill />

            {!collapsed && <span>Mapa</span>}
          </button>

          <button
            onClick={() => setPage("empleados")}
            title={collapsed ? "Empleados" : undefined}
          >
            <RiUser3Fill />

            {!collapsed && <span>Empleados</span>}
          </button>

          <button
            onClick={() => setPage("centros")}
            title={collapsed ? "Centros de Trabajo" : undefined}
          >
            <RiBuilding2Fill />

            {!collapsed && <span>Centros de Trabajo</span>}
          </button>

          <button
            onClick={() => setPage("servicios")}
            title={collapsed ? "Servicios" : undefined}
          >
            <RiToolsFill />

            {!collapsed && <span>Servicios</span>}
          </button>
        </div>

        <div className="dashboard-info">
          <button
            onClick={() => setPage("fichajes")}
            title={collapsed ? "Fichajes" : undefined}
          >
            <RiTimeFill />

            {!collapsed && <span>Fichajes</span>}
          </button>

          <button
            onClick={() => setPage("informes")}
            title={collapsed ? "Informes" : undefined}
          >
            <RiFileList3Fill />

            {!collapsed && <span>Informes</span>}
          </button>

          <button
            onClick={() => setPage("documentacion")}
            title={collapsed ? "Documentación" : undefined}
          >
            <RiFolderOpenFill />

            {!collapsed && <span>Documentación</span>}
          </button>

          <button
            onClick={() => setPage("avisos")}
            title={collapsed ? "Mensajes" : undefined}
          >
            <RiMessage2Fill />

            {!collapsed && <span>Mensajes</span>}
          </button>
        </div>

        <div className="dashboard-admin">
          <button
            onClick={() => setPage("admins")}
            title={collapsed ? "Administradores" : undefined}
          >
            <RiAdminFill />

            {!collapsed && <span>Administradores</span>}
          </button>

          <button
            onClick={() => setPage("nfc")}
            title={collapsed ? "Guardar NFCs" : undefined}
          >
            <RiRfidFill />

            {!collapsed && <span>Guardar NFCs</span>}
          </button>
        </div>

        <button
          className="logout-btn"
          onClick={logout}
          title={collapsed ? "Cerrar sesión" : undefined}
        >
          <RiLogoutBoxRLine />

          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>

      <div className="dashboard-content">
        <div className="dashboard-page">
          {page === "empleados" && <Empleados />}
          {page === "admins" && <Admins />}
          {page === "centros" && <Centros />}
          {page === "servicios" && <Servicios />}
          {page === "informes" && <Informes />}
          {page === "avisos" && <Avisos />}
          {page === "documentacion" && <Documentacion />}

          {page === "mapa" && (
            <Mapa onPantallaCompleta={() => setMapaPantallaCompleta(true)} />
          )}

          {page === "fichajes" && <Fichajes />}
          {page === "nfc" && <Nfc />}
        </div>
      </div>
    </div>
  );
}
