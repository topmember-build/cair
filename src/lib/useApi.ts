"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Small polling hook. Every screen reads from the same API, so what a worker
 * sees and what the employer sees can never drift into two different stories.
 */
export function useApi<T>(url: string, intervalMs = 4000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const mounted = useRef(true);
  const currentUrl = useRef(url);
  currentUrl.current = url;

  const refetch = useCallback(async () => {
    const requested = url;
    try {
      const res = await fetch(requested, { cache: "no-store" });
      const json = (await res.json()) as T & { error?: { message?: string } };
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memuat data");
      // A slow answer for a worker the user already switched away from is dropped.
      if (!mounted.current || currentUrl.current !== requested) return;
      setData(json);
      setError(null);
      setLoading(false);
    } catch (err) {
      if (!mounted.current || currentUrl.current !== requested) return;
      setError((err as Error).message);
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    mounted.current = true;
    void refetch();
    const timer = setInterval(() => void refetch(), intervalMs);
    return () => {
      mounted.current = false;
      clearInterval(timer);
    };
  }, [refetch, intervalMs]);

  return { data, error, loading, refetch, setData };
}
