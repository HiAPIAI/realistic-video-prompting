#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { argv, env, exit } from "node:process";

const SKILL_FOLDER = "realistic-video-prompting";
const REPO_URL = "https://github.com/HiAPIAI/realistic-video-prompting.git";
const args = argv.slice(2);

function flagValue(name) {
  const hit = args.find((arg) => arg.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3).replace(/^~(?=$|\/)/, homedir()) : "";
}

function targets() {
  const explicit = flagValue("target") || flagValue("skills-dir") || env.AGENT_SKILLS_DIR;
  if (explicit) return [explicit];
  if (args.includes("--codex")) return [join(env.CODEX_HOME || join(homedir(), ".codex"), "skills")];
  if (args.includes("--claude")) return [join(homedir(), ".claude", "skills")];

  const detected = [
    existsSync(env.CODEX_HOME || join(homedir(), ".codex"))
      ? join(env.CODEX_HOME || join(homedir(), ".codex"), "skills")
      : "",
    existsSync(join(homedir(), ".claude")) ? join(homedir(), ".claude", "skills") : "",
  ].filter(Boolean);
  if (detected.length > 0) return detected;
  throw new Error("No agent skills directory detected. Pass --codex, --claude, or --target=/path.");
}

function install(target) {
  mkdirSync(target, { recursive: true });
  const destination = join(target, SKILL_FOLDER);
  if (existsSync(destination)) rmSync(destination, { recursive: true, force: true });
  execFileSync("git", ["clone", "--depth", "1", REPO_URL, destination], { stdio: "inherit" });
  console.log(`[realistic-video-prompting] Installed to ${destination}`);
}

try {
  for (const target of targets()) install(target);
  console.log("[realistic-video-prompting] Restart the agent if it caches skills.");
} catch (error) {
  console.error(`[realistic-video-prompting] ${error.message}`);
  exit(1);
}
