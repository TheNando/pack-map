import type { AnalyzeResult } from "../shared/analyze";

export interface AnalysisRefreshEvent {
  rootDir: string;
  updatedAt: string;
}

type EventListener = (message: string) => void;

export function formatServerSentEvent(eventName: string, payload: unknown) {
  return `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
}

export class AnalysisEventHub {
  private listeners = new Set<EventListener>();

  subscribe(listener: EventListener) {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  publishAnalysisRefresh(result: AnalyzeResult) {
    const message = formatServerSentEvent("analysis-refresh", {
      rootDir: result.meta.rootDir,
      updatedAt: result.meta.updatedAt,
    } satisfies AnalysisRefreshEvent);

    for (const listener of this.listeners) {
      listener(message);
    }
  }

  get size() {
    return this.listeners.size;
  }
}