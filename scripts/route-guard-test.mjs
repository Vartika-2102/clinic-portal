// Automatic permission test for every API route in src/app/api.
// Run with the dev server on:   node scripts/route-guard-test.mjs
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const PASSWORD = "Demo@1234";
const API_DIR = path.join("src", "app", "api");

// Routes that are meant to work without logging in
const PUBLIC = ["auth/login", "auth/logout", "auth/register", "auth/forgot-password", "auth/reset-password", "services", "slots"];

// Which parts of the API each role must NOT be able to use
const FORBIDDEN = {
  "patient1@demo.clinic": ["admin", "staff", "clinician"],
  "reception@demo.clinic": ["admin", "clinician"],
  "dr.mehta@demo.clinic": ["admin", "staff"],
};

function findRoutes(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) findRoutes(full, out);
    else if (name === "route.ts") out.push(full);
  }
  return out;
}

const routes = findRoutes(API_DIR).map((file) => {
  const rel = path.relative(API_DIR, path.dirname(file)).split(path.sep).join("/");
  const code = fs.readFileSync(file, "utf8");
  const methods = [...code.matchAll(/export\s+(?:async\s+function|const)\s+(GET|POST|PUT|PATCH|DELETE)\b/g)].map((m) => m[1]);
  return { rel, url: "/api/" + rel.replace(/\[[^\]]+\]/g, "test-id"), methods };
});

async function login(email) {
  const res = await fetch(BASE + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`Could not log in as ${email} (status ${res.status}). Is the server running and the demo data loaded?`);
  return res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}

async function call(method, url, cookie) {
  const options = { method, redirect: "manual", headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) } };
  if (method !== "GET") options.body = "{}";
  const res = await fetch(BASE + url, options);
  return res.status;
}

const blocked = (s) => s === 401 || s === 403 || s === 405;
let checks = 0;
const problems = [];

// 1) Nobody logged in: every non-public route must refuse
for (const r of routes) {
  if (PUBLIC.some((p) => r.rel === p || r.rel.startsWith(p + "/"))) continue;
  for (const m of r.methods) {
    checks++;
    const s = await call(m, r.url, "");
    if (!blocked(s)) problems.push(`NOT LOGGED IN can use  ${m} ${r.url}  (status ${s})`);
  }
}

// 2) Logged-in users must not reach other roles' areas
for (const [email, areas] of Object.entries(FORBIDDEN)) {
  const cookie = await login(email);
  for (const r of routes) {
    if (!areas.some((a) => r.rel === a || r.rel.startsWith(a + "/"))) continue;
    for (const m of r.methods) {
      checks++;
      const s = await call(m, r.url, cookie);
      if (!blocked(s)) problems.push(`${email} can use  ${m} ${r.url}  (status ${s})`);
    }
  }
}

console.log(`Routes found: ${routes.length}   Checks run: ${checks}`);
if (problems.length === 0) {
  console.log("PASS: every protected route refused the wrong user.");
} else {
  console.log(`FAIL: ${problems.length} problem(s):`);
  for (const p of problems) console.log("  - " + p);
  process.exitCode = 1;
}
