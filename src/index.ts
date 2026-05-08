#!/usr/bin/env bun

import { watch as watchFileSystem, type FSWatcher } from "node:fs";
import { serve } from "bun";
import client from "./client/index.html";
import { analyze } from "./server/analyze";
import { createAnalysisCoordinator } from "./server/analysisCoordinator";
import {
  getBrowserOpenCommand,
  getCliHelpText,
  parseCliArgs,
} from "./server/cli";
import { getModuleScanCache, getWatchDirectories } from "./server/files";
import { getAppSettings, saveProjectSettings } from "./server/settings";
import type { UpdateAppSettingsRequest } from "./shared/settings";

type LiveClient = {
  close(): void;
  send(message: string): void;
};

type ServerOptions = {
  requestedPort?: number;
};

const cliOptions = parseCliArgs(process.argv.slice(2));

if (cliOptions.help) {
  console.log(getCliHelpText());
  process.exit(0);
}

function isAddressInUse(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "EADDRINUSE"
  );
}

function openBrowser(url: string) {
  Bun.spawn({
    cmd: getBrowserOpenCommand(url),
    stdin: "ignore",
    stdout: "ignore",
    stderr: "ignore",
  });
}

const executionDirectory = process.cwd();
const liveClients = new Set<LiveClient>();
let watchers: FSWatcher[] = [];
let isRefreshing = false;
let refreshQueued = false;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
const analysis = createAnalysisCoordinator(async () => {
  console.log(`🔎 Scanning project from ${executionDirectory}`);

  const result = await analyze(executionDirectory, undefined, {
    watchEnabled: cliOptions.watch,
  });

  console.log(
    `📦 Cached ${result.fileStructure.moduleCount} modules across ${result.fileStructure.folderCount} folders`,
  );
  console.log(`🧭 Indexed ${result.packages.length} import groups`);

  return result;
});

function broadcastRefresh() {
  const analysisResult = analysis.currentResult;

  if (!analysisResult) {
    return;
  }

  const refreshMessage = JSON.stringify({
    type: "analysis-refresh",
    rootDir: analysisResult.meta.rootDir,
    updatedAt: analysisResult.meta.updatedAt,
  });

  for (const client of liveClients) {
    client.send(refreshMessage);
  }
}

function closeLiveClients() {
  for (const client of liveClients) {
    client.close();
  }

  liveClients.clear();
}

function closeWatchers() {
  for (const watcher of watchers) {
    watcher.close();
  }

  watchers = [];
}

async function rebuildWatchers() {
  closeWatchers();

  const cache = await getModuleScanCache(executionDirectory);
  const directories = getWatchDirectories(executionDirectory, cache);

  watchers = directories.map((directory) =>
    watchFileSystem(directory, () => {
      queueRefresh(`filesystem change in ${directory}`);
    }),
  );
}

async function refreshAnalysis(reason: string) {
  if (isRefreshing) {
    refreshQueued = true;
    return;
  }

  isRefreshing = true;

  try {
    console.log(`🔄 Re-scanning project after ${reason}`);
    const analysisResult = await analyze(executionDirectory, undefined, {
      watchEnabled: cliOptions.watch,
    });
    analysis.setCurrentResult(analysisResult);
    console.log(`✅ Analysis refreshed at ${analysisResult.meta.updatedAt}`);
    broadcastRefresh();

    if (cliOptions.watch) {
      await rebuildWatchers();
    }
  } catch (error) {
    console.error("❌ Failed to refresh analysis", error);
  } finally {
    isRefreshing = false;

    if (refreshQueued) {
      refreshQueued = false;
      queueRefresh("queued filesystem changes");
    }
  }
}

function queueRefresh(reason: string) {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
  }

  refreshTimer = setTimeout(() => {
    refreshTimer = undefined;
    void refreshAnalysis(reason);
  }, 200);
}

function hasConfigChanged(
  previous: Awaited<ReturnType<typeof getAppSettings>>,
  next: Awaited<ReturnType<typeof getAppSettings>>,
) {
  return JSON.stringify(previous.config) !== JSON.stringify(next.config);
}

function startServer(options: ServerOptions) {
  const requestedPort =
    options.requestedPort ?? Number(process.env.PORT ?? 3000);
  const allowPortFallback =
    options.requestedPort === undefined && process.env.PORT === undefined;

  for (let offset = 0; offset < 10; offset++) {
    const port = requestedPort + offset;

    try {
      return serve({
        port,
        routes: {
          "/api/analyze": {
            async GET() {
              try {
                return Response.json({ result: await analysis.getResult() });
              } catch (error) {
                console.error("❌ Failed to complete initial analysis", error);
                return new Response("Failed to analyze project", {
                  status: 500,
                });
              }
            },
          },

          "/api/settings": {
            async GET() {
              try {
                return Response.json(await getAppSettings(executionDirectory));
              } catch (error) {
                console.error("❌ Failed to load settings", error);
                return new Response("Failed to load settings", {
                  status: 500,
                });
              }
            },

            async PUT(req) {
              try {
                const body = (await req.json()) as UpdateAppSettingsRequest;

                if (typeof body !== "object" || body === null) {
                  return new Response("Invalid settings payload", {
                    status: 400,
                  });
                }

                const previousSettings =
                  await getAppSettings(executionDirectory);
                const nextSettings = await saveProjectSettings(
                  executionDirectory,
                  body,
                );

                if (hasConfigChanged(previousSettings, nextSettings)) {
                  await refreshAnalysis("settings change");
                }

                return Response.json(nextSettings);
              } catch (error) {
                console.error("❌ Failed to save settings", error);
                return new Response("Failed to save settings", {
                  status: 500,
                });
              }
            },
          },

          // Serve index.html for all unmatched routes.
          "/*": client,
        },

        fetch(req, server) {
          const url = new URL(req.url);

          if (url.pathname === "/api/analyze/events") {
            if (server.upgrade(req)) {
              return;
            }

            return new Response("WebSocket upgrade failed", { status: 400 });
          }

          return new Response("Not found", { status: 404 });
        },

        websocket: {
          open(ws) {
            liveClients.add(ws);

            const analysisResult = analysis.currentResult;

            if (!analysisResult) {
              return;
            }

            ws.send(
              JSON.stringify({
                type: "connected",
                updatedAt: analysisResult.meta.updatedAt,
                watchEnabled: analysisResult.meta.watchEnabled,
              }),
            );
          },
          close(ws) {
            liveClients.delete(ws);
          },
          message() {
            // The client only listens for server-pushed events right now.
          },
        },

        development: process.env.NODE_ENV !== "production" && {
          // Enable browser hot reloading in development
          hmr: true,

          // Echo console logs from the browser to the server
          console: true,
        },
      });
    } catch (error) {
      if (!allowPortFallback || !isAddressInUse(error) || offset === 9) {
        throw error;
      }

      console.warn(`⚠️ Port ${port} is in use, retrying on ${port + 1}`);
    }
  }

  throw new Error("Unable to find an available port.");
}

const server = startServer({ requestedPort: cliOptions.port });

console.log(`🚀 Pack Map running at ${server.url}`);

if (cliOptions.open) {
  openBrowser(server.url.href);
}

try {
  await analysis.start();

  if (cliOptions.watch) {
    await rebuildWatchers();
    console.log("👀 Watch mode enabled");
  }
} catch (error) {
  console.error("❌ Failed initial analysis", error);
  closeLiveClients();
  closeWatchers();
  process.exit(1);
}

process.on("SIGINT", () => {
  closeLiveClients();
  closeWatchers();
  process.exit(0);
});

process.on("SIGTERM", () => {
  closeLiveClients();
  closeWatchers();
  process.exit(0);
});
