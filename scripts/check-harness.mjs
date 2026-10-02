import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

// Read-only v1 guard: structure, contracts, local links, tracked filenames,
// and a few direct-import boundaries. No application execution or network.
const root = process.cwd();
const errors = [];
const required = [
  "AGENTS.md", ".node-version", ".agent/PLANS.md", "docs/PROJECT_STATE.md",
  "docs/product/SPEC.md", "docs/architecture/OVERVIEW.md", "docs/database/RULES.md",
  "docs/security/RULES.md", "docs/development/WORKFLOW.md",
  "docs/decisions/0001-project-harness.md", "harness/tasks/TEMPLATE.md",
  "scripts/check-harness.mjs", ".github/ISSUE_TEMPLATE/task.yml",
  ".github/pull_request_template.md", ".github/workflows/ci.yml",
];
const read = (file) => readFileSync(path.join(root, file), "utf8");
const slash = (file) => file.split(path.sep).join("/");
const fail = (file, message) => errors.push(`${file}: ${message}`);

function files(directory) {
  const absolute = path.join(root, directory);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) => {
    const relative = path.join(directory, entry.name);
    return entry.isDirectory() ? files(relative) : entry.isFile() ? [slash(relative)] : [];
  });
}

for (const file of required) {
  if (!existsSync(path.join(root, file))) fail(file, "required file missing");
  else if (!read(file).trim()) fail(file, "required file empty");
}

const tasks = files("harness/tasks").filter((file) => file.endsWith(".md") && path.basename(file) !== "TEMPLATE.md");
if (!tasks.length) fail("harness/tasks", "at least one Issue-linked task contract is required");
const contractFields = [
  "Issue", "Product requirement/decision", "Outcome", "Base commit", "Dependencies",
  "Allowed modification areas", "Forbidden modification areas", "Non-goals",
  "Required verification", "Approval boundaries", "ExecPlan", "Evidence",
];
const checkpointFields = [
  "State", "Branch", "Last remote checkpoint SHA", "Last verified commit SHA",
  "Last completed milestone", "Next exact action", "Blockers", "Checks still required",
];
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const field = (section, name) => new RegExp(`^- ${escape(name)}: *(\\S.*)$`, "m").exec(section)?.[1];

for (const file of tasks) {
  const match = /^(\d+)-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.exec(path.basename(file));
  if (!match) { fail(file, "use <issue>-<slug>.md"); continue; }
  const issue = match[1];
  const text = read(file);
  const contract = /## Contract\r?\n([\s\S]*?)(?=\r?\n## |$)/.exec(text)?.[1] ?? "";
  const checkpoint = /## Checkpoint\r?\n([\s\S]*?)(?=\r?\n## |$)/.exec(text)?.[1] ?? "";
  if (!/^## Implementation discoveries\r?$/m.test(text)) fail(file, "missing Implementation discoveries section");
  for (const name of contractFields) if (!field(contract, name)) fail(file, `missing Contract field: ${name}`);
  for (const name of checkpointFields) if (!field(checkpoint, name)) fail(file, `missing Checkpoint field: ${name}`);
  if (!/^- Acceptance criteria:\s*\r?\n(?:[\s\S]*?)^  - AC-\d+: *\S/m.test(contract)) fail(file, "missing numbered acceptance criteria");
  if (!new RegExp(`^https://github\\.com/[^/]+/[^/]+/issues/${issue}(?:$|[?#])`).test(field(contract, "Issue") ?? "")) fail(file, "Issue URL must match task filename");
  if (!/^[a-f0-9]{40}$/.test(field(contract, "Base commit") ?? "")) fail(file, "Base commit must be a full SHA");
  for (const name of ["Last remote checkpoint SHA", "Last verified commit SHA"]) {
    if (!/^(?:[a-f0-9]{40}\b|none\b)/.test(field(checkpoint, name) ?? "")) fail(file, `${name} must be a full SHA or none`);
  }
  if (!/^(implementing|blocked|ready-for-review|complete)$/.test(field(checkpoint, "State") ?? "")) fail(file, "invalid checkpoint State");
  const branch = field(checkpoint, "Branch") ?? "";
  if (!(issue === "2" && branch === "chore/project-harness") && !new RegExp(`^(feat|fix|chore)/${issue}-[a-z0-9]+(?:-[a-z0-9]+)*$`).test(branch)) fail(file, "branch must use approved prefix and Issue number");
  if (/^- (?:Device|Device identity|PC|Machine):/im.test(checkpoint)) fail(file, "checkpoint must not record device identity");
  const evidence = field(contract, "Evidence");
  if (evidence) {
    const resolved = slash(path.relative(root, path.resolve(root, path.dirname(file), evidence)));
    if (resolved !== `harness/evidence/${path.basename(file)}` || !existsSync(path.join(root, resolved))) fail(file, "Evidence must point to matching harness/evidence/<issue>-<slug>.md");
  }
}

const documents = new Set([
  ...required.filter((file) => file.endsWith(".md")), ...tasks,
  ...files("harness/evidence"), ...files("docs/decisions"), ...files("docs/exec-plans"),
]);
for (const file of documents) {
  if (!file.endsWith(".md") || !existsSync(path.join(root, file))) continue;
  const text = read(file).replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm, "");
  for (const match of text.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)) {
    const target = match[1];
    if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target)) continue;
    let local;
    try { local = decodeURIComponent(target.split("#")[0]); }
    catch { fail(file, `invalid local link: ${target}`); continue; }
    const resolved = path.resolve(root, path.dirname(file), local);
    const relative = path.relative(root, resolved);
    if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) || !existsSync(resolved)) fail(file, `broken/outside local link: ${target}`);
  }
}

try {
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).split("\0").filter(Boolean);
  for (const file of tracked) {
    const name = path.posix.basename(file);
    if ((/^\.env(?:\..*)?$/.test(name) && name !== ".env.example") || /\.(pem|key|p12|pfx)$/i.test(name) || /(?:^|\/)(?:\.aws\/credentials|\.codex\/auth\.json|secrets\.json)$/.test(file) || /(?:^|\/)\.pgdata(?:\/|$)/.test(file)) fail(file, "potentially sensitive file is tracked; inspect/remove it before checkpointing");
  }
} catch {
  fail("git", "cannot inspect tracked filenames; run from the repository root");
}

for (const file of files("src").filter((file) => /\.tsx?$/.test(file))) {
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  const client = source.statements.some((statement) => ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression) && statement.expression.text === "use client");
  function inspect(node) {
    let specifier;
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) specifier = node.moduleSpecifier.text;
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text === "require"))) {
      const argument = node.arguments[0];
      if (argument && (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument))) specifier = argument.text;
    }
    if (specifier) {
      const target = specifier.startsWith(".") ? slash(path.relative(root, path.resolve(root, path.dirname(file), specifier))) : specifier;
      let forbidden = false;
      if (file.startsWith("src/lib/")) forbidden ||= /^src\/(app|sources|scraper)\//.test(target);
      if (file.startsWith("src/sources/")) forbidden ||= /^src\/(app|scraper)\//.test(target);
      if (file.startsWith("src/sources/adapters/")) forbidden ||= /^src\/lib\/(db|queries|loadFeed)(?:\.|\/|$)/.test(target);
      if (client) forbidden ||= /^src\/(lib|sources|scraper)\//.test(target) || /^(postgres|@electric-sql\/pglite)(?:\/|$)/.test(target);
      if (forbidden) fail(file, `forbidden direct dependency: ${specifier}`);
    }
    ts.forEachChild(node, inspect);
  }
  inspect(source);
}

if (errors.length) {
  for (const error of errors) console.error(`FAIL ${error}`);
  process.exitCode = 1;
} else {
  console.log(`PASS harness: required structure, ${tasks.length} task contract(s), local links, tracked filenames, and simple direct-import boundaries`);
}
