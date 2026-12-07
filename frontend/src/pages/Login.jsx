import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const form = new URLSearchParams();
      form.append("username", email);
      form.append("password", password);

      const res = await api.post("/auth/login", form, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });

      localStorage.setItem("token", res.data.access_token);
      navigate("/tickets");
    } catch (err) {
      console.log("LOGIN ERROR:", err.response?.status, err.response?.data, err.message);
      setError(
        err.response
          ? `Login failed (${err.response.status}): ${JSON.stringify(err.response.data?.detail)}`
          : `Cannot reach server: ${err.message}`
      );
    }
  };

  return (
    <form
      onSubmit={submit}
      style={{ maxWidth: 320, margin: "80px auto", display: "grid", gap: 8 }}
    >
      <h2>Support Login</h2>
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
      <button type="submit">Log in</button>
      {error && <p style={{ color: "red" }}>{error}</p>}
    </form>
  );
}