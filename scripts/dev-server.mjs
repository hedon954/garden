import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import net from "node:net";
import { setTimeout as delay } from "node:timers/promises";

const alive = (pid) => {
  if (!Number.isInteger(pid) || pid <= 1) return false;
  try { process.kill(pid, 0); return true; } catch (error) { return error.code !== "ESRCH"; }
};
const read = (file) => {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (error) { if (error.code === "ENOENT") return null; throw error; }
};
const ps = (pid, field) => execFileSync("ps", ["-p", String(pid), "-o", `${field}=`], { encoding: "utf8", env: { ...process.env, LC_ALL: "C" } }).trim();
function childPids(pid) {
  try {
    const out = execFileSync("pgrep", ["-P", String(pid)], {
      encoding: "utf8",
      env: { ...process.env, LC_ALL: "C" },
    }).trim();
    return out ? out.split("\n").map(Number).filter((child) => Number.isInteger(child) && child > 1) : [];
  } catch {
    return [];
  }
}

function descendants(pid) {
  return childPids(pid).flatMap((child) => [child, ...descendants(child)]);
}

function signalTree(pid, signal) {
  for (const id of [pid, ...descendants(pid)]) {
    try {
      if (alive(id)) process.kill(id, signal);
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  }
}

function stopProven(pid) {
  signalTree(pid, "SIGTERM");
}

const VINEXT_CLI_PATH = /(?:^|\/)node_modules\/(?:vinext\/dist\/cli\.m?js|\.bin\/vinext)$/u;

export function isVinextCliPath(filePath) {
  if (typeof filePath !== "string" || !filePath || !path.isAbsolute(filePath)) return false;
  return VINEXT_CLI_PATH.test(filePath.replaceAll("\\", "/"));
}

/**
 * Verify a live PID is a Vinext `dev` server rather than an unrelated Node process.
 * Accepts exact `executable` match, or another absolute `node_modules/vinext/dist/cli.(m)js`
 * path when `executable` itself is Vinext (covering engine upgrades and `file:` <-> npm switches).
 */
export function isExpectedVinextDevCommand({ args = null, command = "", comm = "", executable }) {
  const matchesScript = (script) => {
    if (!script) return false;
    if (script === executable) return true;
    return isVinextCliPath(executable) && isVinextCliPath(script);
  };
  if (Array.isArray(args)) {
    return matchesScript(args[1]) && args[2] === "dev";
  }
  if (!comm || !command.startsWith(`${comm} `)) return false;
  const rest = command.slice(comm.length + 1);
  if (rest.startsWith(`${executable} dev`) && /^(?:\s|$)/u.test(rest.slice(`${executable} dev`.length))) {
    return true;
  }
  if (!isVinextCliPath(executable) || !rest.startsWith("/")) return false;
  const match = /^(\/(?:[^\n]*?\/)?node_modules\/(?:vinext\/dist\/cli\.m?js|\.bin\/vinext))\s+dev(?:\s|$)/u.exec(rest);
  if (!match) return false;
  const script = match[1];
  if (/\s--?\S/u.test(script) || /\.(?:m|c)?js\s/u.test(script)) return false;
  return isVinextCliPath(script);
}

function identity(pid, executable) {
  if (process.platform !== "linux" && process.platform !== "darwin") throw new Error("Automatic dev replacement requires Linux or macOS process inspection.");
  if (Number(ps(pid, "uid")) !== process.getuid()) throw new Error("Dev process belongs to another user; nothing was stopped.");
  const start = Date.parse(ps(pid, "lstart"));
  let cwd;
  let matches;
  if (process.platform === "linux") {
    cwd = fs.realpathSync(`/proc/${pid}/cwd`);
    const args = fs.readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0");
    matches = isExpectedVinextDevCommand({ args, executable });
  } else {
    const entries = execFileSync("lsof", ["-a", "-p", String(pid), "-d", "cwd", "-Fn"], { encoding: "utf8" });
    cwd = fs.realpathSync(entries.split("\n").find((line) => line.startsWith("n"))?.slice(1) ?? "");
    const command = ps(pid, "command");
    // Exact script path (or upgraded Vinext CLI path) and `dev` subcommand, never `node -e ...`.
    const node = ps(pid, "comm");
    matches = isExpectedVinextDevCommand({ command, comm: node, executable });
  }
  if (!matches || !Number.isFinite(start)) throw new Error(`PID ${pid} is not the expected Vinext dev process.`);
  return { cwd, start };
}
async function portFree(lock) {
  if (!Number.isInteger(lock.port) || lock.port < 1 || lock.port > 65535) return true;
  // Only probe loopback; never connect to a target supplied by lock metadata.
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port: lock.port });
    socket.setTimeout(200);
    socket.once("connect", () => { socket.destroy(); resolve(false); });
    socket.once("error", () => { socket.destroy(); resolve(true); });
    socket.once("timeout", () => { socket.destroy(); resolve(false); });
  });
}

/** A guard left by a start that already exited. A live owner is someone still starting. */
function staleGuard(guard) {
  const owner = read(path.join(guard, "owner.json"));
  if (owner?.pid && alive(owner.pid)) return false;
  if (owner?.pid) return true;
  try {
    return Date.now() - fs.statSync(guard).mtimeMs > 2000;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

/** Serialize same-runtime replacement/startup. Never infer ownership from a port. */
function defaultStartupTimeoutMs() {
  const configured = Number(process.env.GARDEN_DEV_STARTUP_TIMEOUT_MS);
  if (Number.isFinite(configured) && configured > 0) return configured;
  return process.env.CI ? 90_000 : 20_000;
}

export async function startDev({ cwd, executable, args = [], env = process.env, prepare = async () => {}, timeoutMs = defaultStartupTimeoutMs(), stdio = "inherit" }) {
  cwd = fs.realpathSync(cwd);
  executable = fs.realpathSync(executable);
  const guard = path.join(cwd, ".garden-dev-start");
  const lockPath = path.join(cwd, ".vinext/dev/lock.json");
  const deadline = Date.now() + timeoutMs;
  while (true) {
    try {
      fs.mkdirSync(guard);
      fs.writeFileSync(path.join(guard, "owner.json"), JSON.stringify({ pid: process.pid }));
      break;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      if (staleGuard(guard)) {
        fs.rmSync(guard, { recursive: true, force: true });
        continue;
      }
      if (Date.now() >= deadline) throw new Error("Another Garden dev start is in progress; ownership could not be safely resolved.");
      await delay(100);
    }
  }
  let child;
  try {
    const lock = read(lockPath);
    if (lock && alive(lock.pid)) {
      if (lock.pid === process.pid) throw new Error("Refusing to replace this process.");
      const previous = identity(lock.pid, executable);
      if (previous.cwd !== cwd || fs.realpathSync(lock.cwd) !== cwd || !Number.isFinite(lock.startedAt) || previous.start > lock.startedAt + 1000 || lock.startedAt - previous.start > 120000) {
        throw new Error("Dev lock ownership is unproven (runtime or process start time mismatch); nothing was stopped.");
      }
      // Recheck identity immediately before signalling to reduce PID-reuse races.
      const current = identity(lock.pid, executable);
      if (current.start !== previous.start || current.cwd !== cwd || read(lockPath)?.startedAt !== lock.startedAt) throw new Error("Dev owner changed during replacement; nothing was stopped.");
      stopProven(lock.pid);
      const killAfter = Date.now() + 1500;
      let forced = false;
      while (alive(lock.pid) || descendants(lock.pid).some(alive) || !(await portFree(lock))) {
        if (!forced && Date.now() >= killAfter) {
          if (alive(lock.pid)) {
            const current = identity(lock.pid, executable);
            if (current.start !== previous.start || current.cwd !== cwd) throw new Error("Dev owner changed during replacement; nothing was stopped.");
          }
          signalTree(lock.pid, "SIGKILL");
          forced = true;
        }
        if (Date.now() >= deadline) throw new Error("Previous dev server did not release its process/port in time.");
        await delay(100);
      }
      const remaining = read(lockPath);
      if (remaining && remaining.pid !== lock.pid) throw new Error("Dev lock changed during shutdown; refusing to replace another owner.");
    }
    // Vinext itself takes over dead-PID locks. Do not unlink someone else's lock.
    await prepare();
    child = spawn(process.execPath, [executable, "dev", ...args], { cwd, env, stdio });
    const exited = new Promise((resolve, reject) => { child.once("error", reject); child.once("exit", (code, signal) => resolve({ status: code, signal })); });
    const forward = (signal) => { if (child.exitCode === null && child.signalCode === null) child.kill(signal); };
    const interrupt = () => forward("SIGINT");
    const terminate = () => forward("SIGTERM");
    process.on("SIGINT", interrupt);
    process.on("SIGTERM", terminate);
    const finished = exited.finally(() => { process.off("SIGINT", interrupt); process.off("SIGTERM", terminate); });
    // The guard only covers startup, not the server's whole lifetime.
    const startupDeadline = Date.now() + timeoutMs;
    while (child.exitCode === null && child.signalCode === null) {
      if (read(lockPath)?.pid === child.pid) break;
      if (Date.now() >= startupDeadline) {
        child.kill("SIGTERM");
        await Promise.race([finished, delay(1000)]);
        if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
        await Promise.race([finished, delay(1000)]);
        throw new Error("Dev server did not establish its runtime lock in time; it was stopped.");
      }
      await delay(100);
    }
    return { child, finished };
  } finally {
    fs.rmSync(guard, { recursive: true });
  }
}
