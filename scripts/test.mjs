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
// A local Docker stack and multiple PGlite WASM workers can exhaust a small
// host. Limit workers explicitly without omitting any discovered test.
const concurrency = process.env.TEST_CONCURRENCY;
if (concurrency !== undefined && !/^(?:[1-9]|[12][0-9]|3[0-2])$/.test(concurrency)) throw new Error("TEST_CONCURRENCY must be 1-32");
console.log(`Discovered ${tests.length} test files`);
const result = spawnSync(process.execPath, ["--import", "tsx", "--test", ...(concurrency ? [`--test-concurrency=${concurrency}`] : []), ...tests], { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
