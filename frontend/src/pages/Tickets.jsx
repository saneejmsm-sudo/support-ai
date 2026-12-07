import { useEffect, useState } from "react";
import api from "../api";

export default function Tickets() {
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    api.get("/tickets").then((res) => setTickets(res.data));
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <h2>Tickets</h2>
      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>ID</th><th>Subject</th><th>Category</th>
            <th>Sentiment</th><th>Priority</th><th>Status</th><th>Agent</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => (
            <tr key={t.id}>
              <td>{t.id}</td><td>{t.subject}</td><td>{t.category}</td>
              <td>{t.sentiment}</td><td>{t.priority}</td>
              <td>{t.status}</td><td>{t.assigned_agent_id}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}