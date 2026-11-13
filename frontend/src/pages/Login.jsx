import { useState } from "react";
import api from "../api/axios";
import "./Login.css";
import logo from "../assets/hero.png";

export default function Login({ setToken }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await api.post("/auth/login", { email, password });

      setToken(true);
    } catch (err) {
      console.error("ERROR LOGIN:", err);

      // Errores de Rate Limit
      if (err.response?.status === 429) {
        setError(
          "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
        );
        return;
      }
      // Errores del back
      setError(err.response?.data?.message || "Error en el login");
    }
  };

  return (
    <div className="login-container">
      <div className="login-content">
        <form className="login-box" onSubmit={handleSubmit}>
          <h2>Login Admin</h2>

          {error && <p className="login-error">{error}</p>}

          <input
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button type="submit">Entrar</button>
        </form>
      </div>

      <div className="login-footer">
        <img src={logo} alt="logo" />
        <span>Marodri</span>
      </div>
    </div>
  );
}
