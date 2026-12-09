import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/lib/api";

/**
 * Runs an async loader and tracks { data, loading, error }.
 * The loader re-runs whenever a value in `deps` changes, or when reload() is called.
 */
export default function useAsync(loader, deps = [], fallbackError) {
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState({ key: null, data: undefined, error: "" });
  const key = JSON.stringify([...deps, nonce]);

  useEffect(() => {
    let active = true;
    loader().then(
      (data) => active && setResult({ key, data, error: "" }),
      (error) => active && setResult({ key, data: undefined, error: errorMessage(error, fallbackError) }),
    );
    return () => {
      active = false;
    };
    // The loader closes over `deps`, which `key` already tracks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const setData = useCallback(
    (update) => setResult((r) => ({ ...r, data: typeof update === "function" ? update(r.data) : update })),
    [],
  );

  return {
    data: result.data,
    error: result.key === key ? result.error : "",
    loading: result.key !== key,
    reload: () => setNonce((n) => n + 1),
    setData,
  };
}
