const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
require("dotenv").config();
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");

const {
  iniciarInformesScheduler,
} = require("./services/informesScheduler.service");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 15, // máximo 15 intentos
  message: "Demasiados intentos de login, prueba más tarde",
});

const app = express();

// Confiar en el proxy local cuando se ejecute en producción
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", "loopback");
}

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  }),
);

// Middlewares
app.use(express.json());
app.use(cookieParser());

// Ruta de Login
const authRoutes = require("./routes/auth.routes");

app.post("/auth/login", loginLimiter);
app.post("/auth/login-empleado", loginLimiter);

app.use("/auth", authRoutes);

// Ruta empleados
const empleadosRoutes = require("./routes/empleados.routes");
app.use("/empleados", empleadosRoutes);

// Ruta centros
const centrosRoutes = require("./routes/centros.routes");
app.use("/centros", centrosRoutes);

// Ruta servicios
const serviciosRoutes = require("./routes/servicios.routes");
app.use("/servicios", serviciosRoutes);

// Ruta informes
const informesRoutes = require("./routes/informes.routes");
app.use("/informes", informesRoutes);

// Ruta avisos
const avisosRoutes = require("./routes/avisos.routes");
app.use("/avisos", avisosRoutes);

// Ruta fichajes
const fichajesRoutes = require("./routes/fichajes.routes");
app.use("/fichajes", fichajesRoutes);

// Ruta descargas
const downloadsRoutes = require("./routes/downloads.routes");
app.use("/downloads", downloadsRoutes);

// Ruta documentos
const documentosRoutes = require("./routes/documentos.routes");
app.use("/documentos", documentosRoutes);

// Ruta test
if (process.env.NODE_ENV !== "production") {
  const testRoutes = require("./routes/test.routes");
  app.use("/test", testRoutes);
}

// Puerto
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  iniciarInformesScheduler();
});
