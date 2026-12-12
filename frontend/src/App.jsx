import { useEffect, useRef, useState } from "react";
import Dashboard from "./Dashboard";
import { login, getMe, getTickets, sendChat, createTicket } from "./api";

const NAV = [
  { id: "analytics", label: "Dashboard", icon: "📊", roles: ["agent", "admin"] },
  { id: "tickets", label: "Tickets", icon: "🎫", roles: ["customer", "agent", "admin"] },
  { id: "chat", label: "Support Chat", icon: "💬", roles: ["customer", "agent", "admin"] },
];

const TITLES = {
  analytics: ["Dashboard", "Live view of tickets, agent workload and chatbot performance"],
  tickets: ["Tickets", "Create tickets and track their status, priority and assigned agent"],
  chat: ["Support Chat", "Ask the AI assistant. It answers from the knowledge base or creates a ticket."],
};

function Login({ onDone }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      await login(email, password);
      onDone();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-left">
        <h1>AI Support Platform</h1>
        <p>Smarter customer support with an AI assistant, automatic ticket triage and live analytics.</p>
        <ul className="feature-list">
          <li><span>🤖</span> Chatbot that answers from your knowledge base</li>
          <li><span>🎯</span> Automatic category, sentiment and priority</li>
          <li><span>👥</span> Smart assignment to the right agent</li>
          <li><span>📈</span> Analytics dashboard with response times</li>
        </ul>
      </div>
      <div className="login-right">
        <form className="login-card" onSubmit={submit}>
          <h2>Welcome back</h2>
          <p className="sub">Sign in to your account</p>
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
          <button className="primary" type="submit">Sign in</button>
          {error && <p className="error">{error}</p>}
        </form>
      </div>
    </div>
  );
}

function Tickets() {
  const [tickets, setTickets] = useState([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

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

  const shown = tickets.filter(
    (t) =>
      (status === "all" || t.status === status) &&
      `${t.subject} ${t.category ?? ""}`.toLowerCase().includes(search.toLowerCase())
  );
  const openCount = tickets.filter((t) => t.status === "open").length;
  const criticalCount = tickets.filter((t) => t.priority === "critical").length;

  return (
    <>
      <div className="mini-stats">
        <div className="mini"><b>{tickets.length}</b><span>Total tickets</span></div>
        <div className="mini"><b style={{ color: "#f97316" }}>{openCount}</b><span>Open</span></div>
        <div className="mini"><b style={{ color: "#ef4444" }}>{criticalCount}</b><span>Critical priority</span></div>
      </div>

      <form className="card" onSubmit={submit}>
        <h3>Create a ticket</h3>
        <label>Subject</label>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary of the problem" />
        <label>Description</label>
        <textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Describe your problem in detail" />
        <button className="primary" type="submit" disabled={!subject || !body}>Submit ticket</button>
        {message && <div className="success">{message}</div>}
        {error && <p className="error">{error}</p>}
      </form>

      <div className="card">
        <h3>All tickets</h3>
        <div className="toolbar">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by subject or category..." />
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Subject</th><th>Category</th><th>Sentiment</th><th>Priority</th><th>Status</th><th>Agent</th></tr>
            </thead>
            <tbody>
              {shown.map((t) => (
                <tr key={t.id}>
                  <td>#{t.id}</td>
                  <td>{t.subject}</td>
                  <td><span className="badge cat">{t.category ?? "-"}</span></td>
                  <td><span className={`badge ${t.sentiment}`}>{t.sentiment ?? "-"}</span></td>
                  <td><span className={`badge ${t.priority}`}>{t.priority}</span></td>
                  <td><span className={`badge ${t.status}`}>{t.status.replace("_", " ")}</span></td>
                  <td>{t.assigned_agent_id ? `Agent ${t.assigned_agent_id}` : "-"}</td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td colSpan="7" className="empty">No tickets found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

const SUGGESTIONS = [
  "How do I get my money back?",
  "I forgot my password",
  "How long does delivery take?",
  "I want to talk to a human",
];

function Chat({ initials }) {
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hi! I'm your support assistant. Ask me anything about refunds, payments, delivery, your account or the app." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  async function send(text) {
    const q = text.trim();
    if (!q || busy) return;
    setMessages((m) => [...m, { from: "me", text: q }]);
    setInput("");
    setBusy(true);
    try {
      const r = await sendChat(q);
      setMessages((m) => [...m, { from: "bot", text: r.answer, sources: r.sources, ticket: r.escalated ? r.ticket_id : null }]);
    } catch (err) {
      const msg = err.status === 429 ? "Too many messages, please wait a minute." : "Something went wrong. Please try again.";
      setMessages((m) => [...m, { from: "bot", text: msg }]);
    }
    setBusy(false);
  }

  return (
    <div className="card chat-card">
      <div className="chat-box">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.from}`}>
            <div className="msg-avatar">{m.from === "bot" ? "🤖" : initials}</div>
            <div>
              <div className="bubble">{m.text}</div>
              {(m.sources?.length > 0 || m.ticket) && (
                <div className="chips">
                  {m.sources?.map((s) => <span key={s} className="chip source">📄 {s}</span>)}
                  {m.ticket && <span className="chip ticket">🎫 Ticket #{m.ticket} created</span>}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="msg bot">
            <div className="msg-avatar">🤖</div>
            <div className="bubble typing"><span></span><span></span><span></span></div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div className="suggest">
        {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)}>{s}</button>)}
      </div>
      <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your question..." />
        <button className="primary" type="submit" disabled={busy}>Send</button>
      </form>
    </div>
  );
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem("token"));
  const [me, setMe] = useState(null);
  const [tab, setTab] = useState("tickets");

  useEffect(() => {
    if (!loggedIn) return;
    getMe()
      .then((u) => {
        setMe(u);
        setTab(u.role === "customer" ? "tickets" : "analytics");
      })
      .catch(() => {});
  }, [loggedIn]);

  function logout() {
    localStorage.removeItem("token");
    setMe(null);
    setLoggedIn(false);
  }

  if (!loggedIn) return <Login onDone={() => setLoggedIn(true)} />;
  if (!me) return <p style={{ padding: 40 }}>Loading...</p>;

  const initials = me.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const [title, subtitle] = TITLES[tab];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo"><div className="logo-mark">🎧</div>Support AI</div>
        <div className="nav-label">Menu</div>
        {NAV.filter((n) => n.roles.includes(me.role)).map((n) => (
          <button key={n.id} className={`nav-item ${tab === n.id ? "active" : ""}`} onClick={() => setTab(n.id)}>
            <span className="nav-icon">{n.icon}</span>{n.label}
          </button>
        ))}
        <div className="sidebar-bottom">
          <div className="user">
            <div className="avatar">{initials}</div>
            <div>
              <div className="user-name">{me.name}</div>
              <div className="user-role">{me.role}</div>
            </div>
          </div>
          <button className="logout" onClick={logout}>Logout</button>
        </div>
      </aside>

      <main className="main">
        <div className="page-head">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <div className="content">
          {tab === "analytics" && <Dashboard />}
          {tab === "tickets" && <Tickets />}
          {tab === "chat" && <Chat initials={initials} />}
        </div>
      </main>
    </div>
  );
}
