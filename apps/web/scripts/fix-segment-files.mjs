// Workaround for a Next.js 16.5 static-export bug on Windows: segment prefetch files are written as
// nested folders (__next.learn/$d$subject/__PAGE__.txt) because backslash paths are not converted to
// dots, while the client requests the flat name (__next.learn.$d$subject.__PAGE__.txt).
// This moves every such file to its flat name. No-op when the output is already flat (Linux/macOS).
import { readdirSync, statSync, renameSync, rmSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

const out = process.argv[2] ?? "out";
let moved = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (!statSync(p).isDirectory()) continue;
    if (name.startsWith("__next.")) flatten(dir, p);
    else walk(p);
  }
}

function flatten(routeDir, segDir) {
  const files = [];
  const collect = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) collect(p);
      else files.push(p);
    }
  };
  collect(segDir);
  for (const f of files) {
    const flat = relative(routeDir, f).split(sep).join(".");
    renameSync(f, join(routeDir, flat));
    moved++;
  }
  rmSync(segDir, { recursive: true, force: true });
}

if (existsSync(out)) walk(out);
console.log(`fix-segment-files: flattened ${moved} file(s)`);
