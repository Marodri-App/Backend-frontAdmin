import { useState, useEffect } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import api from "./api/axios";
import "leaflet/dist/leaflet.css";
import "./utils/fixLeafletIcons";

function App() {
  const [isAuth, setIsAuth] = useState(null); // null = cargando

  useEffect(() => {
    api
      .get("/auth/me")
      .then(() => setIsAuth(true))
      .catch(() => setIsAuth(false));
  }, []);

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout"); //borra cookie en backend
      setIsAuth(false); //actualiza UI
    } catch (err) {
      console.error("Error logout:", err);
    }
  };

  if (isAuth === null) return <p>Cargando...</p>;

  if (!isAuth) {
    return <Login setToken={setIsAuth} />;
  }

  return <Dashboard logout={handleLogout} />;
}

export default App;
