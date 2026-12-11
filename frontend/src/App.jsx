import Dashboard from "./Dashboard";
import { useEffect, useState } from "react";
import { login, getTickets, getSummary, sendChat, createTicket } from "./api";

function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = () => getTickets().then(setTickets).catch(() => {});
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      const t = await createTicket(subject, body);
      setMessage(`Ticket #${t.id} created: ${t.category}, ${t.sentiment}, priority ${t.priority}`);
      setSubject("");
      setBody("");
      load();
    } catch (err) {
      setError(`Could not create the ticket (${err.message}). Is the backend running?`);
    }
  }

  return (
    <>
      <form className="card" onSubmit={submit}>
        <h3>New ticket</h3>
        <label>Subject</label>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary" />
        <label>Description</label>
        <textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Describe your problem" />
        <button type="submit" disabled={!subject || !body}>Submit ticket</button>
        {message && <p style={{ color: "#15803d", marginTop: 12 }}>{message}</p>}
        {error && <p className="error">{error}</p>}
      </form>

      <div className="card">
        <h3>All tickets</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th><th>Subject</th><th>Category</th><th>Sentiment</th>
                <th>Priority</th><th>Status</th><th>Agent</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td>#{t.id}</td>
                  <td>{t.subject}</td>
                  <td>{t.category}</td>
                  <td><span className={`badge ${t.sentiment}`}>{t.sentiment}</span></td>
                  <td><span className={`badge ${t.priority}`}>{t.priority}</span></td>
                  <td>{t.status}</td>
                  <td>{t.assigned_agent_id ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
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
    setInput("");
    setBusy(true);
    try {
      const r = await sendChat(text);
      let reply = r.answer;
      if (r.sources.length) reply += `\n\nSource: ${r.sources.join(", ")}`;
      if (r.escalated) reply += `\n\nTicket #${r.ticket_id} created.`;
      setMessages((m) => [...m, { from: "bot", text: reply }]);
    } catch (err) {
      const msg = err.status === 429 ? "Too many messages, please wait a minute." : "Something went wrong.";
      setMessages((m) => [...m, { from: "bot", text: msg }]);
    }
    setBusy(false);
  }

  return (
    <div className="card">
      <h3>Support chat</h3>
      <div className="chat-box">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.from}`}>
            <div className="bubble">{m.text}</div>
          </div>
        ))}
        {busy && <div className="msg bot"><div className="bubble">Typing...</div></div>}
      </div>
      <form className="chat-form" onSubmit={send}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your question..." />
        <button type="submit" disabled={busy}>Send</button>
      </form>
    </div>
  );
}

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="card">
      <h3>{title}</h3>
      {rows.map((r) => (
        <div key={r.name} className="bar-row">
          <span className="bar-name">{r.name}</span>
          <div className="bar" style={{ width: `${(r.count / max) * 240 + 6}px` }} />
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
    getSummary()
      .then(setS)
      .catch((e) => setError(e.status === 403 ? "Analytics is for agents and admins only." : e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!s) return <p>Loading...</p>;

  const stats = [
    [s.total_tickets, "Total tickets"],
    [s.avg_first_response_minutes ?? "n/a", "Avg first response (min)"],
    [s.avg_resolution_minutes ?? "n/a", "Avg resolution (min)"],
    [s.bot_deflection_percent != null ? `${s.bot_deflection_percent}%` : "n/a", `Bot deflection (${s.chat_total} chats)`],
  ];

  return (
    <>
      <div className="stats">
        {stats.map(([value, label]) => (
          <div className="stat" key={label}>
            <div className="value">{value}</div>
            <div className="label">{label}</div>
          </div>
        ))}
      </div>
      <div className="grid-2">
        <Bars title="Tickets by category" rows={s.by_category} />
        <Bars title="Tickets by priority" rows={s.by_priority} />
        <Bars title="Sentiment" rows={s.by_sentiment} />
        <Bars title="Status" rows={s.by_status} />
        <Bars title="Tickets per day" rows={s.tickets_per_day} />
        <Bars title="Open tickets per agent (id)" rows={s.agent_workload} />
      </div>
    </>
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
    try {
      await login(email, password);
      setError("");
      setLoggedIn(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!loggedIn) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={handleLogin}>
          <h2>AI Support Platform</h2>
          <p className="sub">Sign in to manage tickets and chat with support</p>
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
          <button className="btn-full" type="submit">Sign in</button>
          {error && <p className="error">{error}</p>}
        </form>
      </div>
    );
  }

  return (
    <>
      <div className="topbar">
        <div className="brand">AI Support Platform</div>
        <div className="nav">
          {["tickets", "chat", "analytics"].map((t) => (
            <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
        <button className="btn-ghost" onClick={() => { localStorage.removeItem("token"); setLoggedIn(false); }}>
          Logout
        </button>
      </div>
      <div className="container">
        {tab === "tickets" && <Tickets />}
        {tab === "chat" && <Chat />}
        {tab === "analytics" && <Dashboard />}
      </div>
    </>
  );
}

