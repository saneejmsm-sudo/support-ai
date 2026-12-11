import { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, ResponsiveContainer,
} from "recharts";
import { getSummary, getTickets } from "./api";

const COLORS = ["#2563eb", "#7c3aed", "#f97316", "#16a34a", "#eab308", "#ec4899"];
const STATUS_COLORS = { open: "#f97316", in_progress: "#7c3aed", resolved: "#16a34a", closed: "#94a3b8" };

function Kpi({ value, label, color }) {
  return (
    <div className="kpi">
      <div className="kpi-value" style={{ color }}>{value}</div>
      <div className="kpi-label">{label}</div>
    </div>
  );
}

function Donut({ title, rows }) {
  const total = rows.reduce((a, r) => a + r.count, 0);
  return (
    <div className="card">
      <h3>{title}</h3>
      <div style={{ position: "relative", height: 270 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={rows} dataKey="count" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={2}>
              {rows.map((r, i) => <Cell key={r.name} fill={COLORS[i % COLORS.length]} />)}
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
      <div className="kpis">
        <Kpi value={s.total_tickets} label="Total tickets" color="#2563eb" />
        <Kpi value={count(s.by_status, "open")} label="Open tickets" color="#f97316" />
        <Kpi value={count(s.by_status, "resolved") + count(s.by_status, "closed")} label="Resolved tickets" color="#16a34a" />
        <Kpi value={s.avg_first_response_minutes ?? "n/a"} label="Avg first response (min)" color="#7c3aed" />
        <Kpi value={s.bot_deflection_percent != null ? `${s.bot_deflection_percent}%` : "n/a"} label={`Bot deflection (${s.chat_total} chats)`} color="#ec4899" />
      </div>

      <div className="grid-2">
        <Donut title="Tickets by category" rows={s.by_category} />
        <Donut title="Tickets by priority" rows={s.by_priority} />
      </div>

      <div className="grid-2">
        <div className="card">
          <h3>Tickets per day by status</h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={s.per_day_status}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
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
          <div style={{ height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={workload}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <Donut title="Sentiment" rows={s.by_sentiment} />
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
