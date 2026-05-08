export interface CliOptions {
  help: boolean;
  open: boolean;
  port?: number;
  watch: boolean;
}

function parsePort(rawPort: string) {
  const port = Number(rawPort);

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`Invalid port: ${rawPort}`);
  }

  return port;
}

export function parseCliArgs(args: string[]): CliOptions {
  const options: CliOptions = {
    help: false,
    open: false,
    watch: false,
  };

  for (let index = 0; index < args.length; index++) {
    const arg = args[index];

    if (!arg) {
      continue;
    }

    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }

    if (arg === "--open" || arg === "-o") {
      options.open = true;
      continue;
    }

    if (arg === "--watch" || arg === "-w") {
      options.watch = true;
      continue;
    }

    if (arg.startsWith("--port=")) {
      options.port = parsePort(arg.slice("--port=".length));
      continue;
    }

    if (arg === "--port" || arg === "-p") {
      const nextArg = args[index + 1];

      if (!nextArg) {
        throw new Error("Missing value for --port");
      }

      options.port = parsePort(nextArg);
      index += 1;
      continue;
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  return options;
}

export function getCliHelpText() {
  return [
    "Pack Map CLI",
    "",
    "Usage:",
    "  pack-map [--port <number>] [--open] [--watch]",
    "",
    "Options:",
    "  -p, --port <number>  Start the server on a specific port",
    "  -o, --open           Open the app in your default browser",
    "  -w, --watch          Re-scan the project when files change",
    "  -h, --help           Show this help text",
  ].join("\n");
}

export function getBrowserOpenCommand(
  url: string,
  platform: NodeJS.Platform = process.platform,
) {
  if (platform === "darwin") {
    return ["open", url];
  }

  if (platform === "win32") {
    return ["cmd", "/c", "start", "", url];
  }

  return ["xdg-open", url];
}
