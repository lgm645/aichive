import "dotenv/config";
import { executeDbCheck } from "./cli";

executeDbCheck().then(code => { process.exitCode = code; });
