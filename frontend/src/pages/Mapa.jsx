import MapaEmpleados from "../components/Mapa/MapaEmpleados";

export default function Mapa({ onPantallaCompleta }) {
  return (
    <div>
      <h2>Mapa de empleados</h2>

      <MapaEmpleados onPantallaCompleta={onPantallaCompleta} />
    </div>
  );
}
