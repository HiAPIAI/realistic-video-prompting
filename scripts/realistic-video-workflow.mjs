#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { join } from "node:path";

import {
  buildModelHandoff,
  findSeedanceSkillDir,
  normalizeRenderOptions,
  parseArgs,
  reviewPrompt,
  toSeedanceArgs,
  usage,
} from "./lib/realistic-workflow.mjs";

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return;
  }

  const report = reviewPrompt(options.prompt, options);
  if (!report.valid) {
    console.error(JSON.stringify(report, null, 2));
    throw new Error("Realistic prompt preflight failed. Fix the blocking checks before rendering.");
  }

  if (options.mode === "prompt-only") {
    console.log(JSON.stringify({
      ...report,
      prompt: String(options.prompt).trim(),
      targetModel: options.targetModel || null,
      createsTask: false,
    }, null, 2));
    return;
  }

  if (options.mode === "review-and-render" && options.approved !== true) {
    console.log(JSON.stringify({
      ...report,
      awaitingApproval: true,
      prompt: String(options.prompt).trim(),
      nextAction: "After explicit user approval, run again with --approved.",
    }, null, 2));
    return;
  }

  const handoff = buildModelHandoff(options.prompt, report, options);
  if (handoff.renderer === "external") {
    console.log(JSON.stringify(handoff, null, 2));
    return;
  }

  const renderOptions = normalizeRenderOptions(options);
  Object.assign(options, renderOptions);
  const seedanceDir = findSeedanceSkillDir();
  if (!seedanceDir) {
    throw new Error(
      "HiAPI Seedance skill not found. Install both with: npx -y github:HiAPIAI/hiapi-realistic-video-workflow -y",
    );
  }

  const libraryPath = join(seedanceDir, "scripts", "lib", "seedance-2-video.mjs");
  const { buildVideoPayload } = await import(pathToFileURL(libraryPath).href);
  buildVideoPayload(options);

  console.error(JSON.stringify({ preflight: report, handoff }, null, 2));
  const cliPath = join(seedanceDir, "scripts", "hiapi-seedance-2-video.mjs");
  const result = spawnSync(process.execPath, [cliPath, ...toSeedanceArgs(options)], {
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
