"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getExchangeRate } from "@/lib/api";
import { DEFAULT_USD_CDF_RATE } from "@/lib/format";

type Ctx = {
  rate: number;
  loading: boolean;
  refresh: () => Promise<void>;
};

const ExchangeRateContext = createContext<Ctx>({
  rate: DEFAULT_USD_CDF_RATE,
  loading: true,
  refresh: async () => {},
});

export function ExchangeRateProvider({ children }: { children: ReactNode }) {
  const [rate, setRate] = useState(DEFAULT_USD_CDF_RATE);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await getExchangeRate();
      const r = Number(data?.rate);
      if (r > 0) setRate(r);
    } catch {
      /* keep fallback */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(() => ({ rate, loading, refresh }), [rate, loading, refresh]);
  return (
    <ExchangeRateContext.Provider value={value}>{children}</ExchangeRateContext.Provider>
  );
}

export function useExchangeRate() {
  return useContext(ExchangeRateContext);
}
