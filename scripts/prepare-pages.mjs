import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const candidates = ["dist/client", "dist", ".output/public"];
const root = candidates.find((dir) => existsSync(join(dir, "index.html")));
if (!root) {
  console.error("[pages] no index.html in dist/client, dist, or .output/public");
  process.exit(1);
}

copyFileSync(join(root, "index.html"), join(root, "404.html"));
writeFileSync(join(root, ".nojekyll"), "");
console.log(`[pages] static site ready in ${root}`);
