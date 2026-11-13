
const { cerrarMesAutomatico } = require("../controllers/informesController");

const INTERVALO_COMPROBACION = 24 * 60 * 60 * 1000;

let schedulerIniciado = false;

function iniciarInformesScheduler() {
  if (schedulerIniciado) {
    return;
  }

  schedulerIniciado = true;

  // Comprobar al arrancar el backend
  cerrarMesAutomatico();

  // Volver a comprobar cada 24 horas
  setInterval(() => {
    cerrarMesAutomatico();
  }, INTERVALO_COMPROBACION);
}

module.exports = {
  iniciarInformesScheduler,
};
