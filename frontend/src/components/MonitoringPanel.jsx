import { useState, useEffect } from "react";
import "../styles/MonitoringPanel.css";

const CONTROL = import.meta.env.VITE_CONTROL_URL;
const PROM = import.meta.env.VITE_PROMETHEUS_URL;
const GRAFANA_URL = import.meta.env.VITE_GRAFANA_IFRAME;

async function promQuery(expr) {
  const res = await fetch(
    `${PROM}/api/v1/query?query=${encodeURIComponent(expr)}`
  );
  const json = await res.json();
  const val = json?.data?.result?.[0]?.value?.[1];
  return val === undefined ? null : Number(val);
}

export default function MonitoringPanel() {
  const [stats, setStats] = useState({
    api: null,
    db: null,
    workers: null,
    queue: null,
    dlq: null,
  });
  const [last, setLast] = useState("");
  const [busy, setBusy] = useState("");

  async function refresh() {
    try {
      const [api, pgUp, pgTarget, workers, queue, dlq] = await Promise.all([
        promQuery('up{job="api"}'),
        promQuery("pg_up"),
        promQuery('up{job="postgres"}'),
        promQuery('count(up{job="worker"} == 1)'),
        promQuery('rabbitmq_queue_messages_ready{queue="asteroid_jobs"}'),
        promQuery('rabbitmq_queue_messages_ready{queue="asteroid_failed"}'),
      ]);

      let db = null;
      if (pgTarget === 0 || pgUp === 0) db = 0;
      else if (pgUp === 1) db = 1;

      setStats({ api, db, workers, queue, dlq });
    } catch {
      // transient error during DB stop
    }
  }

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (active) await refresh();
    };

    const t = setTimeout(load, 0);       // ESLint warning fix
    const id = setInterval(load, 1000);

    return () => {
      active = false;
      clearTimeout(t);
      clearInterval(id);
    };
  }, []);

  async function call(path) {
    setBusy(path);
    try {
      const res = await fetch(`${CONTROL}${path}`, { method: "POST" });
      const data = await res.json();
      setLast(`${path.split("/").pop().toUpperCase()} → ${data.action || "ok"}`);

      setTimeout(refresh, 400);
      setTimeout(refresh, 2500);
    } catch (e) {
      setLast(`failed: ${e.message}`);
    } finally {
      setBusy("");
    }
  }


  const apiOk = stats.api === 1;
  const dbOk = stats.db === 1;
  const wOk = stats.workers !== null && stats.workers > 0;
  const qHigh = stats.queue !== null && stats.queue > 50;
  const qOk = stats.queue !== null && !qHigh;          // null par ok nahi
  const dlqOk = stats.dlq !== null && stats.dlq === 0; // null par ok nahi

  return (
    <div className="monitoring-wrap">
      <div className="demo-bar">
        <span className="demo-title">Controls</span>

        <div className="btn-group">
          <span className="group-label">W1</span>
          <button disabled={!!busy} onClick={() => call("/demo/worker/1/crash")}>Crash</button>
          <button disabled={!!busy} onClick={() => call("/demo/worker/1/pause")}>Pause</button>
          <button disabled={!!busy} onClick={() => call("/demo/worker/1/stop")}>Stop</button>
          <button disabled={!!busy} onClick={() => call("/demo/worker/1/start")}>Start</button>
        </div>

        <div className="btn-group">
          <span className="group-label">W2</span>
          <button disabled={!!busy} onClick={() => call("/demo/worker/2/crash")}>Crash</button>
          <button disabled={!!busy} onClick={() => call("/demo/worker/2/pause")}>Pause</button>
          <button disabled={!!busy} onClick={() => call("/demo/worker/2/stop")}>Stop</button>
          <button disabled={!!busy} onClick={() => call("/demo/worker/2/start")}>Start</button>
        </div>

        <div className="btn-group">
          <span className="group-label">DB</span>
          <button className="danger" disabled={!!busy} onClick={() => call("/demo/db/stop")}>Stop</button>
          <button className="ok" disabled={!!busy} onClick={() => call("/demo/db/start")}>Start</button>
        </div>

        <div className="btn-group">
          <span className="group-label">FLOW</span>
          <button disabled={!!busy} onClick={() => call("/demo/burst")}>Burst 8</button>
          <button className="danger" disabled={!!busy} onClick={() => call("/demo/bad")}>Send Bad</button>
        </div>

        {last && <span className="demo-last">{last}</span>}
      </div>

      <div className="stat-row">
        <StatCard
          label="API"
          value={stats.api === null ? "—" : stats.api === 1 ? "UP" : "DOWN"}
          ok={apiOk}
        />
        <StatCard
          label="Database"
          value={stats.db === null ? "—" : stats.db === 1 ? "UP" : "DOWN"}
          ok={dbOk}
        />
        <StatCard
          label="Active Workers"
          value={stats.workers ?? "—"}
          ok={wOk}
        />
        <StatCard 
          label="Queue Depth" 
          value={stats.queue ?? "—"} 
          danger={qHigh} 
          ok={qOk} 
        />
        <StatCard 
          label="Dead-letter" 
          value={stats.dlq ?? "—"} 
          ok={dlqOk} 
        />
      </div>

      <div className="grafana-shell">
        <iframe
          className="monitoring-frame"
          src={GRAFANA_URL}
          title="Grafana Monitoring"
        />
      </div>
    </div>
  );
}

function StatCard({ label, value, ok, danger }) {
  const cls = danger ? "danger" : ok ? "ok" : "bad";
  return (
    <div className={`stat-card ${cls}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-dot" />
    </div>
  );
}