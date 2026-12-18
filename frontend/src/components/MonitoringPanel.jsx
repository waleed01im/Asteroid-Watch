import { useState, useEffect, useRef } from "react";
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

function grafanaHealthUrl() {
  try {
    return `${new URL(GRAFANA_URL).origin}/api/health`;
  } catch {
    return null;
  }
}

async function isGrafanaUp() {
  const url = grafanaHealthUrl();
  if (!url) return false;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 1500);
  try {
    await fetch(url, { mode: "no-cors", cache: "no-store", signal: ctrl.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

export default function MonitoringPanel() {
  const [stats, setStats] = useState({
    api: null, db: null, workers: null, queue: null, dlq: null,
  });
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState("");
  const [grafanaUp, setGrafanaUp] = useState(null); // null=checking, true=up, false=down
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  function showToast(text, type = "ok") {
    setToast({ text, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }

  async function refresh() {
    try {
      const [api, pgUp, pgTarget, workers, queue, dlq] = await Promise.all([
        promQuery('up{job="api"}'),
        promQuery("pg_up"),
        promQuery('up{job="postgres"}'),
        promQuery('count(up{job="worker"} == 1) or vector(0)'),
        promQuery('rabbitmq_queue_messages_ready{queue="asteroid_jobs"}'),
        promQuery('rabbitmq_queue_messages_ready{queue="asteroid_failed"}'),
      ]);

      let db = null;
      if (pgTarget === 0 || pgUp === 0) db = 0;
      else if (pgUp === 1) db = 1;

      setStats({ api, db, workers, queue, dlq });
    } catch {
      // Prometheus temporarily unreachable
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    let active = true;
    const load = async () => { if (active) await refresh(); };
    const t = setTimeout(load, 0);
    const id = setInterval(load, 1000);
    return () => {
      active = false;
      clearTimeout(t);
      clearInterval(id);
    };
  }, []);

  // Grafana readiness polling
  useEffect(() => {
    let cancelled = false;
    let failCount = 0;
    let timer;

    async function check(first = false) {
      const ok = await isGrafanaUp();
      if (cancelled) return;
      if (ok) {
        failCount = 0;
        setGrafanaUp(true);
      } else {
        failCount += 1;
        if (first || failCount >= 2) setGrafanaUp(false);
      }
      timer = setTimeout(check, 3000);
    }

    check(true);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  async function retryGrafana() {
    setGrafanaUp(null);
    const ok = await isGrafanaUp();
    setGrafanaUp(ok);
  }

  async function call(path) {
    setBusy(path);
    try {
      const res = await fetch(`${CONTROL}${path}`, { method: "POST" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      showToast(`${path.split("/").pop().toUpperCase()} → ${data.action || "ok"}`, "ok");
      setTimeout(refresh, 400);
      setTimeout(refresh, 2500);
    } catch (e) {
      showToast(`Action failed: ${e.message}`, "bad");
    } finally {
      setBusy("");
    }
  }

  const apiStatus = !loaded || stats.api === null ? "idle" : stats.api === 1 ? "ok" : "bad";
  const dbStatus = !loaded || stats.db === null ? "idle" : stats.db === 1 ? "ok" : "bad";
  const wStatus = !loaded || stats.workers === null ? "idle" : stats.workers > 0 ? "ok" : "bad";
  const qStatus = !loaded || stats.queue === null ? "idle" : stats.queue > 50 ? "warn" : "ok";
  const dStatus = !loaded || stats.dlq === null ? "idle" : stats.dlq > 0 ? "warn" : "ok";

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
      </div>

      <div className="stat-row">
        <StatCard
          label="API"
          value={loaded ? (stats.api === null ? "—" : stats.api === 1 ? "UP" : "DOWN") : "…"}
          status={apiStatus}
        />
        <StatCard
          label="Database"
          value={loaded ? (stats.db === null ? "—" : stats.db === 1 ? "UP" : "DOWN") : "…"}
          status={dbStatus}
        />
        <StatCard
          label="Active Workers"
          value={loaded ? (stats.workers ?? "—") : "…"}
          status={wStatus}
        />
        <StatCard
          label="Queue Depth"
          value={loaded ? (stats.queue ?? "—") : "…"}
          status={qStatus}
        />
        <StatCard
          label="Dead-letter"
          value={loaded ? (stats.dlq ?? "—") : "…"}
          status={dStatus}
        />
      </div>

      <div className="grafana-shell">
        {grafanaUp === true ? (
          <iframe
            className="monitoring-frame"
            src={GRAFANA_URL}
            title="Grafana Monitoring"
          />
        ) : (
          <div className="grafana-placeholder">
            <div className="spinner" />
            <div className="placeholder-title">
              {grafanaUp === null ? "Connecting to Grafana…" : "Grafana is starting up"}
            </div>
            <div className="placeholder-sub">
              First start can take 30–40 seconds. Retrying automatically…
            </div>
            <button className="retry-btn" onClick={retryGrafana}>
              Retry now
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          <span className="toast-dot" />
          {toast.text}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, status }) {
  return (
    <div className={`stat-card ${status}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-dot" />
    </div>
  );
}