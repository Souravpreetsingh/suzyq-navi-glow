import { spawnSync } from "node:child_process";

// Static export for Cloudflare Pages (see next.config.ts).
const result = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, NEXT_OUTPUT: "export" },
});

process.exit(result.status ?? 1);
