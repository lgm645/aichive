import { readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

function discover(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? discover(file) : file.endsWith(".test.ts") ? [file] : [];
  });
}

const tests = discover("tests").sort();
if (!tests.length) throw new Error("No test files discovered");
console.log(`Discovered ${tests.length} test files`);
const result = spawnSync(process.execPath, ["--import", "tsx", "--test", ...tests], { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
