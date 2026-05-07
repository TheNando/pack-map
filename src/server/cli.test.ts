import { describe, expect, test } from "bun:test";
import { getBrowserOpenCommand, getCliHelpText, parseCliArgs } from "./cli";

describe("parseCliArgs", () => {
  test("parses supported flags", () => {
    expect(parseCliArgs(["--open", "--watch", "--port", "4010"])).toEqual({
      help: false,
      open: true,
      port: 4010,
      watch: true,
    });
  });

  test("parses short flags and equals syntax", () => {
    expect(parseCliArgs(["-o", "-w", "--port=4020"])).toEqual({
      help: false,
      open: true,
      port: 4020,
      watch: true,
    });
  });

  test("supports help", () => {
    expect(parseCliArgs(["--help"])).toEqual({
      help: true,
      open: false,
      watch: false,
    });
  });

  test("throws on invalid port", () => {
    expect(() => parseCliArgs(["--port", "nope"])).toThrow("Invalid port");
  });
});

describe("getCliHelpText", () => {
  test("mentions the new flags", () => {
    const helpText = getCliHelpText();

    expect(helpText).toContain("--open");
    expect(helpText).toContain("--watch");
    expect(helpText).toContain("--port");
  });
});

describe("getBrowserOpenCommand", () => {
  test("uses the right macOS command", () => {
    expect(getBrowserOpenCommand("http://localhost:3000", "darwin")).toEqual([
      "open",
      "http://localhost:3000",
    ]);
  });

  test("uses the right linux command", () => {
    expect(getBrowserOpenCommand("http://localhost:3000", "linux")).toEqual([
      "xdg-open",
      "http://localhost:3000",
    ]);
  });
});
