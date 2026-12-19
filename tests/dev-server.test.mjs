import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { spawn } from "node:child_process";
import { isExpectedVinextDevCommand, startDev } from "../scripts/dev-server.mjs";

test("same-runtime replacement exits old server and serves HTTP from new PID", async (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "garden-dev-replace-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const executable = path.join(cwd, "vinext.mjs");
  fs.writeFileSync(executable, `import fs from 'node:fs'; import http from 'node:http';
const p='.vinext/dev/lock.json';fs.mkdirSync('.vinext/dev',{recursive:true});
const s=http.createServer((q,r)=>r.end(String(process.pid)+':'+process.env.CONTENT_INCLUDE_DRAFTS));
s.listen(0,'127.0.0.1',()=>fs.writeFileSync(p,JSON.stringify({pid:process.pid,cwd:process.cwd(),startedAt:Date.now(),port:s.address().port})));
process.on('SIGTERM',()=>s.close(()=>{if(JSON.parse(fs.readFileSync(p)).pid===process.pid)fs.unlinkSync(p);process.exit(0)}));`);
  const env = { ...process.env, CONTENT_INCLUDE_DRAFTS: "1" };
  const first = await startDev({ cwd, executable, env, stdio: "ignore" });
  t.after(() => first.child.kill());
  const oldPid = first.child.pid;
  const second = await startDev({ cwd, executable, env, stdio: "ignore" });
  t.after(() => second.child.kill());
  await first.finished;
  assert.notEqual(second.child.pid, oldPid);
  const lock = JSON.parse(fs.readFileSync(path.join(cwd, ".vinext/dev/lock.json")));
  assert.equal(await (await fetch(`http://127.0.0.1:${lock.port}`)).text(), `${second.child.pid}:1`);
  const lockFile = path.join(cwd, ".vinext/dev/lock.json");
  fs.writeFileSync(lockFile, JSON.stringify({ ...lock, startedAt: 1 }));
  await assert.rejects(startDev({ cwd, executable, env, stdio: "ignore" }), /ownership is unproven/);
  assert.equal(second.child.exitCode, null);
  fs.writeFileSync(lockFile, JSON.stringify({ ...lock, cwd: os.tmpdir() }));
  await assert.rejects(startDev({ cwd, executable, env, stdio: "ignore" }), /ownership is unproven/);
  assert.equal(second.child.exitCode, null);
  fs.writeFileSync(lockFile, JSON.stringify(lock));
  second.child.kill("SIGTERM");
  await second.finished;
  // Dead PID lock is safe: Vinext's own stale-lock takeover handles it.
  fs.writeFileSync(path.join(cwd, ".vinext/dev/lock.json"), JSON.stringify({ ...lock, pid: oldPid }));
  const third = await startDev({ cwd, executable, env, stdio: "ignore" });
  third.child.kill("SIGTERM");
  await third.finished;
  const [fourth, fifth] = await Promise.all([
    startDev({ cwd, executable, env, stdio: "ignore" }),
    startDev({ cwd, executable, env, stdio: "ignore" }),
  ]);
  await fourth.finished;
  assert.equal(fifth.child.exitCode, null);
  fifth.child.kill("SIGTERM");
  await fifth.finished;
});

const serverScript = (onTerm) => `import fs from 'node:fs'; import http from 'node:http';
const p='.vinext/dev/lock.json';fs.mkdirSync('.vinext/dev',{recursive:true});
const s=http.createServer((q,r)=>r.end('ok'));
s.listen(0,'127.0.0.1',()=>fs.writeFileSync(p,JSON.stringify({pid:process.pid,cwd:process.cwd(),startedAt:Date.now(),port:s.address().port})));
${onTerm}`;

test("a leftover startup guard whose process is gone does not block the next dev start", async (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "garden-dev-stale-guard-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const executable = path.join(cwd, "vinext.mjs");
  fs.writeFileSync(executable, serverScript("process.on('SIGTERM',()=>s.close(()=>process.exit(0)));"));
  const dead = spawn(process.execPath, ["-e", "process.exit(0)"], { stdio: "ignore" });
  const deadPid = await new Promise((resolve) => dead.once("exit", () => resolve(dead.pid)));
  const guard = path.join(cwd, ".garden-dev-start");
  fs.mkdirSync(guard);
  fs.writeFileSync(path.join(guard, "owner.json"), JSON.stringify({ pid: deadPid }));
  const started = await startDev({ cwd, executable, stdio: "ignore" });
  t.after(() => started.child.kill("SIGTERM"));
  assert.equal(started.child.exitCode, null);
  assert.equal(fs.existsSync(guard), false);
  started.child.kill("SIGTERM");
  await started.finished;
});

test("a local dev server that ignores SIGTERM is killed and replaced", async (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "garden-dev-force-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const executable = path.join(cwd, "vinext.mjs");
  fs.writeFileSync(executable, serverScript("process.on('SIGTERM',()=>{});"));
  const first = await startDev({ cwd, executable, stdio: "ignore" });
  const oldPid = first.child.pid;
  const second = await startDev({ cwd, executable, stdio: "ignore", timeoutMs: 8000 });
  t.after(() => second.child.kill("SIGKILL"));
  await first.finished;
  assert.notEqual(second.child.pid, oldPid);
  assert.equal(first.child.signalCode, "SIGKILL");
  second.child.kill("SIGKILL");
  await second.finished;
});

test("unrelated live PID cannot be killed through a fabricated dev lock", async (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "garden-dev-unrelated-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  fs.mkdirSync(path.join(cwd, ".vinext/dev"), { recursive: true });
  fs.writeFileSync(path.join(cwd, ".vinext/dev/lock.json"), JSON.stringify({ pid: process.pid, cwd, startedAt: Date.now(), port: 1 }));
  await assert.rejects(startDev({ cwd, executable: process.execPath, stdio: "ignore" }), /Refusing to replace this process/);
  const unrelated = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { cwd, stdio: "ignore" });
  t.after(() => unrelated.kill("SIGTERM"));
  fs.writeFileSync(path.join(cwd, ".vinext/dev/lock.json"), JSON.stringify({ pid: unrelated.pid, cwd, startedAt: Date.now(), port: 1 }));
  await assert.rejects(startDev({ cwd, executable: process.execPath, stdio: "ignore" }), /not the expected Vinext dev process/);
  assert.equal(unrelated.exitCode, null);
});

test("isExpectedVinextDevCommand accepts upgraded or sibling-linked Vinext CLI paths and rejects arbitrary scripts", () => {
  const newExe = "/Users/dev/blog/node_modules/vinext/dist/cli.js";
  const oldExe = "/Users/dev/garden/node_modules/vinext/dist/cli.js";
  const spaceExe = "/Users/dev/My Code/garden/node_modules/vinext/dist/cli.js";
  const comm = "/opt/homebrew/bin/node";

  // macOS ps command matching
  assert.equal(isExpectedVinextDevCommand({ command: `${comm} ${oldExe} dev --port 5173`, comm, executable: newExe }), true);
  assert.equal(isExpectedVinextDevCommand({ command: `${comm} ${spaceExe} dev`, comm, executable: newExe }), true);
  assert.equal(isExpectedVinextDevCommand({ command: `${comm} ${oldExe} build`, comm, executable: newExe }), false);
  assert.equal(isExpectedVinextDevCommand({ command: `${comm} -e "${oldExe} dev"`, comm, executable: newExe }), false);
  assert.equal(isExpectedVinextDevCommand({ command: `${comm} /tmp/evil.js ${oldExe} dev`, comm, executable: newExe }), false);
  assert.equal(isExpectedVinextDevCommand({ command: `${comm} /tmp/other.js dev`, comm, executable: newExe }), false);

  // Linux /proc/pid/cmdline matching
  assert.equal(isExpectedVinextDevCommand({ args: [comm, oldExe, "dev", "--port", "5173"], executable: newExe }), true);
  assert.equal(isExpectedVinextDevCommand({ args: [comm, oldExe, "build"], executable: newExe }), false);
  assert.equal(isExpectedVinextDevCommand({ args: [comm, "-e", `${oldExe} dev`], executable: newExe }), false);
});

test("same-site replacement succeeds after engine upgrade moves vinext from a sibling repo to site node_modules", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "garden-dev-upgrade-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, "site-runtime");
  const oldExe = path.join(root, "local-garden/node_modules/vinext/dist/cli.js");
  const newExe = path.join(root, "site/node_modules/vinext/dist/cli.js");
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(path.dirname(oldExe), { recursive: true });
  fs.mkdirSync(path.dirname(newExe), { recursive: true });
  const body = serverScript("process.on('SIGTERM',()=>s.close(()=>process.exit(0)));");
  fs.writeFileSync(oldExe, body);
  fs.writeFileSync(newExe, body);

  const first = await startDev({ cwd, executable: oldExe, stdio: "ignore" });
  t.after(() => first.child.kill("SIGKILL"));
  const oldPid = first.child.pid;

  const second = await startDev({ cwd, executable: newExe, stdio: "ignore" });
  t.after(() => second.child.kill("SIGKILL"));
  await first.finished;
  assert.notEqual(second.child.pid, oldPid);
  assert.equal(second.child.exitCode, null);
  second.child.kill("SIGTERM");
  await second.finished;
});
