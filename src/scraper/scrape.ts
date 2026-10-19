import "dotenv/config";
import { executeScrape } from "./cli";

// --all | --source <registered-id>, optionally --dry (still makes network requests).
executeScrape(process.argv.slice(2)).then(code => { process.exitCode = code; });
