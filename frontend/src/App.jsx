import { useEffect, useState } from "react";
import { login, getTickets, getSummary, sendChat, createTicket } from "./api";

const badge = (color) => ({
  background: color, color: "white", padding: "2px 8px", borderRadius: 10, fontSize: 12,
});
const PRIORITY_COLORS = { critical: "#b91c1c", high: "#ea580c", medium: "#ca8a04", low: "#16a34a" };

function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const load = () => getTickets().then(setTickets).catch(() => {});
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    await createTicket(subject, body);
    setSubject(""); setBody(""); load();
  }

  return (
    <div>
      <form onSubmit={submit} style={{ marginBottom: 20 }}>
        <h3>New ticket</h3>
        <input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} style={{ width: 300 }} />
        <br /><br />
        <textarea placeholder="Describe your problem" value={body} onChange={(e) => setBody(e.target.value)} rows={3} style={{ width: 300 }} />
        <br />
        <button type="submit" disabled={!subject || !body}>Submit</button>
      </form>
      <table border="1" cellPadding="6">
        <thead><tr><th>ID</th><th>Subject</th><th>Category</th><th>Sentiment</th><th>Priority</th><th>Status</th><th>Agent</th></tr></thead>
        <tbody>
          {tickets.map((t) => (
            <tr key={t.id}>
              <td>{t.id}</td><td>{t.subject}</td><td>{t.category}</td><td>{t.sentiment}</td>
              <td><span style={badge(PRIORITY_COLORS[t.priority] || "#666")}>{t.priority}</span></td>
              <td>{t.status}</td><td>{t.assigned_agent_id ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Chat() {
  const [messages, setMessages] = useState([{ from: "bot", text: "Hi! How can I help you today?" }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setMessages((m) => [...m, { from: "me", text }]);
    setInput(""); setBusy(true);
    try {
      const r = await sendChat(text);
      let reply = r.answer;
      if (r.sources.length) reply += `\n\nSource: ${r.sources.join(", ")}`;
      if (r.escalated) reply += `\n\nTicket #${r.ticket_id} created.`;
      setMessages((m) => [...m, { from: "bot", text: reply }]);
    } catch (err) {
      setMessages((m) => [...m, { from: "bot", text: err.status === 429 ? "Too many messages, wait a minute." : "Something went wrong." }]);
    }
    setBusy(false);
  }

  return (
    <div style={{ maxWidth: 500 }}>
      <div style={{ border: "1px solid #ccc", height: 350, overflowY: "auto", padding: 10 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ textAlign: m.from === "me" ? "right" : "left", margin: "8px 0" }}>
            <span style={{ display: "inline-block", whiteSpace: "pre-wrap", padding: "8px 12px", borderRadius: 12, background: m.from === "me" ? "#2563eb" : "#e5e7eb", color: m.from === "me" ? "white" : "black" }}>
              {m.text}
            </span>
          </div>
        ))}
        {busy && <div>Typing...</div>}
      </div>
      <form onSubmit={send} style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your question" style={{ flex: 1 }} />
        <button type="submit" disabled={busy}>Send</button>
      </form>
    </div>
  );
}

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div style={{ marginBottom: 24 }}>
      <h3>{title}</h3>
      {rows.map((r) => (
        <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 8, margin: "4px 0" }}>
          <span style={{ width: 110 }}>{r.name}</span>
          <div style={{ background: "#2563eb", height: 16, width: `${(r.count / max) * 250}px` }} />
          <span>{r.count}</span>
        </div>
      ))}
    </div>
  );
}

function Analytics() {
  const [s, setS] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getSummary().then(setS).catch((e) => setError(e.status === 403 ? "Analytics is for agents and admins only." : e.message));
  }, []);
  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!s) return <p>Loading...</p>;
  return (
    <div>
      <p><b>Total tickets:</b> {s.total_tickets} | <b>Avg first response:</b> {s.avg_first_response_minutes ?? "n/a"} min | <b>Avg resolution:</b> {s.avg_resolution_minutes ?? "n/a"} min | <b>Bot deflection:</b> {s.bot_deflection_percent ?? "n/a"}% ({s.chat_total} chats)</p>
      <Bars title="Tickets by category" rows={s.by_category} />
      <Bars title="Tickets by priority" rows={s.by_priority} />
      <Bars title="Sentiment" rows={s.by_sentiment} />
      <Bars title="Status" rows={s.by_status} />
      <Bars title="Tickets per day" rows={s.tickets_per_day} />
      <Bars title="Open tickets per agent (id)" rows={s.agent_workload} />
    </div>
  );
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem("token"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState("tickets");

  async function handleLogin(e) {
    e.preventDefault();
    try { await login(email, password); setError(""); setLoggedIn(true); }
    catch (err) { setError(err.message); }
  }

  if (!loggedIn) {
    return (
      <form onSubmit={handleLogin} style={{ padding: 40 }}>
        <h2>AI Support Platform - Login</h2>
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} /><br /><br />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} /><br /><br />
        <button type="submit">Login</button>
        {error && <p style={{ color: "red" }}>{error}</p>}
      </form>
    );
  }

  return (
    <div style={{ padding: 30, fontFamily: "sans-serif" }}>
      <h1>AI Support Platform</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {["tickets", "chat", "analytics"].map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ fontWeight: tab === t ? "bold" : "normal" }}>{t}</button>
        ))}
        <button onClick={() => { localStorage.removeItem("token"); setLoggedIn(false); }}>Logout</button>
      </div>
      {tab === "tickets" && <Tickets />}
      {tab === "chat" && <Chat />}
      {tab === "analytics" && <Analytics />}
    </div>
  );
}