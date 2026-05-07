import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { AnalyzeResponse } from "./types";

export type LiveConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "disconnected";

type AnalyzeContextValue = UseQueryResult<AnalyzeResponse, Error> & {
  liveConnectionStatus: LiveConnectionStatus;
};

const AnalyzeContext = createContext<AnalyzeContextValue | null>(null);

async function fetchAnalyzeResult(): Promise<AnalyzeResponse> {
  const response = await fetch("/api/analyze");

  if (!response.ok) {
    throw new Error(`Failed to analyze project: ${response.status}`);
  }

  return response.json();
}

function useAnalyzeResultQuery(): AnalyzeContextValue {
  const queryClient = useQueryClient();
  const [liveConnectionStatus, setLiveConnectionStatus] =
    useState<LiveConnectionStatus>("idle");
  const query = useQuery({
    queryKey: ["analyze"],
    queryFn: fetchAnalyzeResult,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!query.data?.result.meta.watchEnabled) {
      setLiveConnectionStatus("idle");
      return;
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(
      `${protocol}//${window.location.host}/api/analyze/events`,
    );

    setLiveConnectionStatus("connecting");

    const handleOpen = () => {
      setLiveConnectionStatus("connected");
    };
    const handleClose = () => {
      setLiveConnectionStatus("disconnected");
    };
    const handleRefresh = (event: MessageEvent<string>) => {
      try {
        const payload = JSON.parse(event.data) as { type?: string };

        if (payload.type === "analysis-refresh") {
          void queryClient.invalidateQueries({ queryKey: ["analyze"] });
        }
      } catch {
        // Ignore malformed messages.
      }
    };

    socket.addEventListener("open", handleOpen);
    socket.addEventListener("close", handleClose);
    socket.addEventListener("error", handleClose);
    socket.addEventListener("message", handleRefresh);

    return () => {
      socket.removeEventListener("open", handleOpen);
      socket.removeEventListener("close", handleClose);
      socket.removeEventListener("error", handleClose);
      socket.removeEventListener("message", handleRefresh);
      socket.close();
    };
  }, [query.data?.result.meta.watchEnabled, queryClient]);

  return useMemo(
    () => ({
      ...query,
      liveConnectionStatus,
    }),
    [liveConnectionStatus, query],
  );
}

export function AnalyzeProvider({ children }: { children: ReactNode }) {
  const value = useAnalyzeResultQuery();

  return (
    <AnalyzeContext.Provider value={value}>{children}</AnalyzeContext.Provider>
  );
}

export function useAnalyzeResult() {
  const context = useContext(AnalyzeContext);

  if (!context) {
    throw new Error("useAnalyzeResult must be used within AnalyzeProvider");
  }

  return context;
 }
