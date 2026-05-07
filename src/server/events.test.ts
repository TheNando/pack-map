import { describe, expect, test } from "bun:test";
import { AnalysisEventHub, formatServerSentEvent } from "./events";

describe("formatServerSentEvent", () => {
  test("formats event stream payloads", () => {
    expect(formatServerSentEvent("ping", { ok: true })).toBe(
      'event: ping\ndata: {"ok":true}\n\n',
    );
  });
});

describe("AnalysisEventHub", () => {
  test("publishes refreshes to active listeners", () => {
    const hub = new AnalysisEventHub();
    const messages: string[] = [];

    const unsubscribe = hub.subscribe((message) => {
      messages.push(message);
    });

    hub.publishAnalysisRefresh({
      meta: {
        rootDir: "/repo",
        updatedAt: "2026-05-07T00:00:00.000Z",
        watchEnabled: true,
      },
      fileStructure: {
        include: ["*.ts"],
        moduleCount: 1,
        folderCount: 1,
      },
      imports: {
        external: {},
        internal: {},
      },
      packages: [],
    });

    expect(hub.size).toBe(1);
    expect(messages).toEqual([
      'event: analysis-refresh\ndata: {"rootDir":"/repo","updatedAt":"2026-05-07T00:00:00.000Z"}\n\n',
    ]);

    unsubscribe();
    expect(hub.size).toBe(0);
  });
});