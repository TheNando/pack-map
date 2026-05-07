#!/usr/bin/env bun

import plugin from "bun-plugin-tailwind";

console.log("\n🚀 Building standalone Pack Map CLI...\n");

const result = await Bun.build({
  entrypoints: ["./src/index.ts"],
  plugins: [plugin],
  target: "bun",
  sourcemap: "linked",
  minify: true,
  compile: {
    outfile: "./dist/pack-map",
  },
});

if (!result.success) {
  console.error("❌ Failed to build standalone CLI.");

  for (const log of result.logs) {
    console.error(log);
  }

  process.exit(1);
}

console.log("✅ Standalone CLI built at dist/pack-map\n");