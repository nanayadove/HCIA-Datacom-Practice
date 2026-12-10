import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function loadBrowserScript(relPath, sandbox) {
  const fullPath = path.join(rootDir, relPath);
  const code = fs.readFileSync(fullPath, "utf-8");
  vm.runInContext(code, sandbox, { filename: fullPath });
}

const sandbox = vm.createContext({ window: {} });
loadBrowserScript("data/credibility.js", sandbox);
loadBrowserScript("data/knowledge.js", sandbox);
loadBrowserScript("data/questions_part1.js", sandbox);
loadBrowserScript("data/questions_part2.js", sandbox);
loadBrowserScript("data/questions_official_mock.js", sandbox);

const {
  HCIA_CREDIBILITY,
  HCIA_MODULES,
  HCIA_CHEATSHEETS,
  HCIA_QUESTIONS_PART1,
  HCIA_QUESTIONS_PART2,
  HCIA_QUESTIONS_OFFICIAL_MOCK
} = sandbox.window;

const errors = [];
const allQuestions = [...HCIA_QUESTIONS_PART1, ...HCIA_QUESTIONS_PART2, ...HCIA_QUESTIONS_OFFICIAL_MOCK];

// 1. Validate modules weight sum
const totalWeight = HCIA_MODULES.reduce((acc, m) => acc + m.weight, 0);
if (totalWeight !== 100) {
  errors.push(`Module weight sum is ${totalWeight}, expected 100`);
}
const validModuleIds = new Set(HCIA_MODULES.map(m => m.id));

// 2. Validate every question schema
const seenIds = new Set();
const seenStems = new Set();
const byType = { single: 0, multiple: 0, boolean: 0, fill: 0, drag: 0 };
const byModule = {};

for (const q of allQuestions) {
  if (!q.id || seenIds.has(q.id)) errors.push(`Duplicate or missing id: ${q.id}`);
  seenIds.add(q.id);

  if (!validModuleIds.has(q.module)) errors.push(`${q.id}: invalid module ${q.module}`);
  byModule[q.module] = (byModule[q.module] || 0) + 1;

  if (!q.stem || typeof q.stem !== "string" || q.stem.trim().length < 8) {
    errors.push(`${q.id}: invalid stem`);
  }
  if (/如下图所示|如图所示|如下表所示/.test(q.stem) && !q.codeBlock) {
    errors.push(`${q.id}: references figure without codeBlock`);
  }
  const stemKey = q.stem.replace(/\s+/g, "").slice(0, 60);
  if (seenStems.has(stemKey)) {
    errors.push(`${q.id}: potential duplicate stem`);
  }
  seenStems.add(stemKey);

  if (!q.explanation || q.explanation.trim().length < 10) {
    errors.push(`${q.id}: missing or too short explanation`);
  }

  if (!(q.type in byType)) {
    errors.push(`${q.id}: unknown type ${q.type}`);
    continue;
  }
  byType[q.type]++;

  if (q.type === "single") {
    if (!Array.isArray(q.options) || q.options.length < 4) errors.push(`${q.id}: single needs >=4 options`);
    const keys = new Set(q.options.map(o => o.key));
    if (!keys.has(q.answer)) errors.push(`${q.id}: single answer ${q.answer} not in options`);
  } else if (q.type === "multiple") {
    if (!Array.isArray(q.options) || q.options.length < 4) errors.push(`${q.id}: multiple needs >=4 options`);
    if (!Array.isArray(q.answer) || q.answer.length < 2) errors.push(`${q.id}: multiple answer must have >=2 keys`);
    const keys = new Set(q.options.map(o => o.key));
    for (const a of q.answer) {
      if (!keys.has(a)) errors.push(`${q.id}: multiple answer ${a} not in options`);
    }
  } else if (q.type === "boolean") {
    if (typeof q.answer !== "boolean") errors.push(`${q.id}: boolean answer must be true/false`);
  } else if (q.type === "fill") {
    if (!Array.isArray(q.acceptedAnswers) || q.acceptedAnswers.length === 0) {
      errors.push(`${q.id}: fill missing acceptedAnswers`);
    }
    if (!q.displayAnswer) errors.push(`${q.id}: fill missing displayAnswer`);
  } else if (q.type === "drag") {
    if (q.dragMode === "order") {
      const ids = new Set(q.items.map(i => i.id));
      if (q.correctOrder.length !== q.items.length || q.correctOrder.some(id => !ids.has(id))) {
        errors.push(`${q.id}: drag order mismatch`);
      }
    } else if (q.dragMode === "match") {
      const slotIds = new Set(q.slots.map(s => s.id));
      const cardIds = new Set(q.cards.map(c => c.id));
      for (const s of slotIds) {
        if (!cardIds.has(q.correctMap[s])) errors.push(`${q.id}: drag match invalid mapping for ${s}`);
      }
    } else {
      errors.push(`${q.id}: invalid dragMode ${q.dragMode}`);
    }
  }
}

// 3. Check official 60-question mock exam pool sufficiency & exact official paper integrity
const mockSpec = { single: 22, multiple: 19, boolean: 10, fill: 6, drag: 3 };
for (const [t, needed] of Object.entries(mockSpec)) {
  if (byType[t] < needed) {
    errors.push(`Mock exam needs ${needed} ${t} questions, but only ${byType[t]} exist`);
  }
}

if (HCIA_QUESTIONS_OFFICIAL_MOCK.length !== 60) {
  errors.push(`Official mock paper has ${HCIA_QUESTIONS_OFFICIAL_MOCK.length} questions, expected 60`);
}
const officialTotalScore = HCIA_QUESTIONS_OFFICIAL_MOCK.reduce((acc, q) => acc + (q.type === "boolean" ? 10 : 20), 0);
if (officialTotalScore !== 1000) {
  errors.push(`Official mock paper score sums to ${officialTotalScore}, expected 1000`);
}

console.log("=== HCIA-Datacom V2.0 Bank Validation ===");
console.log(`Total Questions : ${allQuestions.length} (Official Mock: ${HCIA_QUESTIONS_OFFICIAL_MOCK.length})`);
console.log("By Type         :", byType);
console.log("By Module       :", byModule);
console.log("Sources Audited :", HCIA_CREDIBILITY.sourcesEvaluated.length);
console.log("Errata Cases    :", HCIA_CREDIBILITY.errataCases.length);
console.log("Cheat Sheets    :", Object.keys(HCIA_CHEATSHEETS).join(", "));

if (errors.length > 0) {
  console.error("\nVALIDATION FAILED:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}
console.log("\nALL CHECKS PASSED!");
