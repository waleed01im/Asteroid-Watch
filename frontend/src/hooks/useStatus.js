import { useEffect, useState } from "react";
import { fetchStatus } from "../api";

export function useStatus() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    function load() {
      fetchStatus()
        .then((data) => {
          setStatus(data);
          setError(null);
        })
        .catch((err) => setError(err.message));
    }
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, []);

  return { status, error };
}