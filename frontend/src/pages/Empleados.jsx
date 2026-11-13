import EntityPage from "../components/EntityPage/EntityPage";
import { empleadosConfig } from "../config/empleadosConfig.js";

export default function Empleados() {
  return <EntityPage config={empleadosConfig} />;
}