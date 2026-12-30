import { useCallback, useEffect, useRef, useState } from "react";
import { userErrorMessage } from "../api/transport";

type State<T> = { symbol: string; data: T | null; receivedAt: number | null; busy: boolean; error: string };
function initial<T>(symbol: string): State<T> {
  return { symbol, data: null, receivedAt: null, busy: true, error: "" };
}

/** Retain the last successful response only for the exact same symbol. */
export function useStockDetail<T>(symbol: string, loader: (symbol: string) => Promise<T>) {
  const [state, setState] = useState<State<T>>(() => initial(symbol));
  const generation = useRef(0);
  const inFlight = useRef(false);
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const id = ++generation.current;
    setState((old) => old.symbol === symbol ? { ...old, busy: true, error: "" } : initial(symbol));
    try {
      const data = await loader(symbol);
      if (id === generation.current) setState({ symbol, data, receivedAt: Date.now(), busy: false, error: "" });
    } catch (err) {
      if (id === generation.current) setState((old) => ({ ...(old.symbol === symbol ? old : initial<T>(symbol)),
        busy: false, error: userErrorMessage(err, "Hisse analiz verileri alınamadı.") }));
    } finally {
      if (id === generation.current) inFlight.current = false;
    }
  }, [symbol, loader]);

  const invalidate = useCallback(() => { ++generation.current; inFlight.current = false; }, []);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) void refresh(); });
    return () => { active = false; invalidate(); };
  }, [refresh, invalidate]);

  return { ...(state.symbol === symbol ? state : initial<T>(symbol)), refresh };
}
