import { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, ResponsiveContainer,
} from "recharts";
import { getSummary, getTickets } from "./api";

const PALETTE = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#06b6d4", "#8b5cf6"];
const PRIORITY_COLORS = { critical: "#ef4444", high: "#f97316", medium: "#facc15", low: "#22c55e" };
const SENTIMENT_COLORS = { negative: "#ef4444", neutral: "#94a3b8", positive: "#22c55e" };
const STATUS_COLORS = { open: "#f97316", in_progress: "#8b5cf6", resolved: "#22c55e", closed: "#94a3b8" };

function Kpi({ icon, value, label, color }) {
  return (
    <div className="kpi" style={{ "--c": color }}>
      <div className="kpi-icon">{icon}</div>
      <div>
        <div className="kpi-value" style={{ color }}>{value}</div>
        <div className="kpi-label">{label}</div>
      </div>
    </div>
  );
}

function Donut({ title, rows, colors = {} }) {
  const total = rows.reduce((a, r) => a + r.count, 0);
  return (
    <div className="card">
      <h3>{title}</h3>
      <div style={{ position: "relative", height: 290 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={rows} dataKey="count" nameKey="name" innerRadius={66} outerRadius={98} paddingAngle={3} cornerRadius={6} stroke="none">
              {rows.map((r, i) => <Cell key={r.name} fill={colors[r.name] || PALETTE[i % PALETTE.length]} />)}
            </Pie>
            <Tooltip />
            <Legend verticalAlign="bottom" />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <div className="donut-total">{total}</div>
          <div className="donut-sub">Total tickets</div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getSummary()
      .then(setS)
      .catch((e) => setError(e.status === 403 ? "Analytics is for agents and admins only." : e.message));
    getTickets().then((t) => setRecent(t.slice(0, 6))).catch(() => {});
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!s) return <p>Loading...</p>;

  const count = (rows, name) => rows.find((r) => r.name === name)?.count ?? 0;
  const workload = s.agent_workload.map((r) => ({ name: `Agent ${r.name}`, count: r.count }));

  return (
    <>
      <div className="hero">
        <h2>Support Overview</h2>
        <p>Live view of tickets, agent workload and chatbot performance</p>
      </div>

      <div className="kpis">
        <Kpi icon="🎫" value={s.total_tickets} label="Total tickets" color="#6366f1" />
        <Kpi icon="📂" value={count(s.by_status, "open")} label="Open tickets" color="#f97316" />
        <Kpi icon="✅" value={count(s.by_status, "resolved") + count(s.by_status, "closed")} label="Resolved tickets" color="#10b981" />
        <Kpi icon="⏱️" value={s.avg_first_response_minutes ?? "n/a"} label="Avg first response (min)" color="#8b5cf6" />
        <Kpi icon="🤖" value={s.bot_deflection_percent != null ? `${s.bot_deflection_percent}%` : "n/a"} label={`Bot deflection (${s.chat_total} chats)`} color="#ec4899" />
      </div>

      <div className="grid-2">
        <Donut title="Tickets by category" rows={s.by_category} />
        <Donut title="Tickets by priority" rows={s.by_priority} colors={PRIORITY_COLORS} />
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Tickets per day by status</h3>
          <div style={{ height: 290 }}>
            <ResponsiveContainer>
              <BarChart data={s.per_day_status}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" tickFormatter={(d) => d.slice(5)} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                {["open", "in_progress", "resolved", "closed"].map((st) => (
                  <Bar key={st} dataKey={st} stackId="a" fill={STATUS_COLORS[st]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3>Open tickets per agent</h3>
          <div style={{ height: 290 }}>
            <ResponsiveContainer>
              <BarChart data={workload}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {workload.map((w, i) => <Cell key={w.name} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <Donut title="Sentiment" rows={s.by_sentiment} colors={SENTIMENT_COLORS} />
        <div className="card">
          <h3>Recent tickets</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Subject</th><th>Priority</th><th>Status</th></tr></thead>
              <tbody>
                {recent.map((t) => (
                  <tr key={t.id}>
                    <td>#{t.id}</td>
                    <td>{t.subject}</td>
                    <td><span className={`badge ${t.priority}`}>{t.priority}</span></td>
                    <td>{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
