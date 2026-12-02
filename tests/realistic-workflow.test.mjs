import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  WORKFLOW_VERSION,
  buildModelHandoff,
  normalizeMode,
  normalizeRenderer,
  normalizeRenderOptions,
  parseArgs,
  reviewPrompt,
  toSeedanceArgs,
} from "../scripts/lib/realistic-workflow.mjs";

const COMPLETE_PROMPT = `
素材身份：2020 年代，朋友用智能手机随手拍下这段家庭录像素材。
主要角色：一名穿灰色外套的女生，在整个视频中保持一致的身份、服装、发型和外貌。
地点：下午的住宅小巷，有晾衣绳、盆栽和树影。没有商店或广告。
视觉风格：无剧本的日常生活片段，真实皮肤纹理。
摄像风格：手机手持拍摄，有轻微抖动、对焦搜索和曝光波动。没有稳定。没有电影化摄像机移动。没有现代色彩分级。
时间轴：
00:00–00:03 她走进小巷，风吹起衣角，镜头稍晚跟上。
00:03–00:05 她转头看向猫，自动对焦短暂落到背景，最后镜头垂下拍到地面。
音频：现场收音，有脚步、风声和织物摩擦声。没有音乐。没有音效设计。没有旁白。
目标：捕捉朋友手机里偶然留下的一段日常。
`;
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

test("package and workflow versions stay aligned", () => {
  const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(WORKFLOW_VERSION, packageJson.version);
});

test("accepts a complete realistic prompt in every mode", () => {
  assert.equal(reviewPrompt(COMPLETE_PROMPT, { mode: "prompt-only" }).valid, true);
  assert.equal(
    reviewPrompt(COMPLETE_PROMPT, {
      mode: "direct-render",
      renderer: "external",
      targetModel: "Veo",
    }).valid,
    true,
  );
});

test("blocks incomplete prompts before a render handoff", () => {
  const report = reviewPrompt("一个女孩走过小巷", { mode: "direct-render" });
  assert.equal(report.valid, false);
  assert.match(report.blocking.join(" "), /Missing structured sections/);
  assert.match(report.blocking.join(" "), /source identity/i);
});

test("validates modes, renderers, and Seedance-only render options", () => {
  assert.equal(normalizeMode(), "prompt-only");
  assert.equal(normalizeMode("DIRECT-RENDER"), "direct-render");
  assert.throws(() => normalizeMode("render"), /Unsupported mode/);
  assert.equal(normalizeRenderer(), "none");
  assert.equal(normalizeRenderer("seedance-2-0"), "seedance-2.0");
  assert.equal(normalizeRenderer("external"), "external");
  assert.throws(() => normalizeRenderer("veo"), /Unsupported renderer/);
  assert.deepEqual(normalizeRenderOptions({}), {
    seconds: 5,
    resolution: "720p",
    ratio: "16:9",
    timeoutMinutes: 120,
  });
  assert.throws(() => normalizeRenderOptions({ resolution: "8k" }), /Unsupported resolution/);
  assert.throws(() => normalizeRenderOptions({ seconds: 16 }), /Unsupported duration/);
  assert.equal(
    reviewPrompt(COMPLETE_PROMPT, {
      mode: "direct-render",
      renderer: "external",
      seconds: 60,
      resolution: "8k",
    }).valid,
    true,
  );
  assert.equal(
    reviewPrompt(COMPLETE_PROMPT, {
      mode: "direct-render",
      renderer: "seedance-2.0",
      seconds: 60,
    }).valid,
    false,
  );
});

test("parses target model and renderer while forwarding only Seedance arguments", () => {
  const options = parseArgs([
    "--prompt", COMPLETE_PROMPT,
    "--mode", "direct-render",
    "--renderer", "seedance-2.0",
    "--target-model", "Seedance 2.0",
    "--seconds", "5",
    "--reference-image-url", "asset://one",
    "--reference-image-url", "asset://two",
    "--generate-audio",
  ]);
  assert.equal(options.mode, "direct-render");
  assert.equal(options.renderer, "seedance-2.0");
  assert.equal(options.targetModel, "Seedance 2.0");
  assert.deepEqual(options.referenceImageUrls, ["asset://one", "asset://two"]);
  assert.deepEqual(toSeedanceArgs(options), [
    "--prompt", COMPLETE_PROMPT.trim(),
    "--seconds", "5",
    "--reference-image-url", "asset://one",
    "--reference-image-url", "asset://two",
    "--generate-audio",
  ]);
});

test("parses explicit review approval without forwarding it to Seedance", () => {
  const options = parseArgs([
    "--prompt", COMPLETE_PROMPT,
    "--mode", "review-and-render",
    "--approved",
  ]);
  assert.equal(options.approved, true);
  assert.equal(toSeedanceArgs(options).includes("--approved"), false);
});

test("builds a model-agnostic external handoff without creating a task", () => {
  const report = reviewPrompt(COMPLETE_PROMPT, {
    mode: "direct-render",
    renderer: "external",
    targetModel: "Kling",
  });
  const handoff = buildModelHandoff(COMPLETE_PROMPT, report, {
    renderer: "external",
    targetModel: "Kling",
  });
  assert.equal(handoff.targetModel, "Kling");
  assert.equal(handoff.execution.requiresExternalExecutor, true);
  assert.equal(handoff.execution.createTask, false);
  assert.equal(handoff.execution.executor, "matching-video-model-skill-or-api");
  assert.throws(
    () => buildModelHandoff(COMPLETE_PROMPT, report, { renderer: "external" }),
    /requires "--target-model/,
  );
});

test("review-and-render without approval exits before executor or API-key checks", () => {
  const result = spawnSync(
    process.execPath,
    [
      join(repoRoot, "scripts", "realistic-video-workflow.mjs"),
      "--prompt", COMPLETE_PROMPT,
      "--mode", "review-and-render",
    ],
    {
      encoding: "utf8",
      env: { ...process.env, HIAPI_API_KEY: "" },
    },
  );
  assert.equal(result.status, 0);
  const output = JSON.parse(result.stdout);
  assert.equal(output.awaitingApproval, true);
  assert.match(output.nextAction, /--approved/);
});

test("direct-render never selects Seedance implicitly", () => {
  const result = spawnSync(
    process.execPath,
    [
      join(repoRoot, "scripts", "realistic-video-workflow.mjs"),
      "--prompt", COMPLETE_PROMPT,
      "--mode", "direct-render",
    ],
    {
      encoding: "utf8",
      env: { ...process.env, HIAPI_API_KEY: "" },
    },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /requires an explicit executor/);
  assert.doesNotMatch(result.stderr, /API key/i);
});

test("external renderer returns a handoff package without a model API call", () => {
  const result = spawnSync(
    process.execPath,
    [
      join(repoRoot, "scripts", "realistic-video-workflow.mjs"),
      "--prompt", COMPLETE_PROMPT,
      "--mode", "direct-render",
      "--renderer", "external",
      "--target-model", "Runway",
    ],
    {
      encoding: "utf8",
      env: { ...process.env, HIAPI_API_KEY: "" },
    },
  );
  assert.equal(result.status, 0);
  const handoff = JSON.parse(result.stdout);
  assert.equal(handoff.targetModel, "Runway");
  assert.equal(handoff.execution.requiresExternalExecutor, true);
  assert.equal(handoff.execution.createTask, false);
});

test("all eight fixed workflow evals pass preflight and preserve explicit routing", () => {
  const evals = JSON.parse(
    readFileSync(new URL("../evals/realistic-workflow-evals.json", import.meta.url), "utf8"),
  );
  assert.equal(evals.length, 8);
  for (const evaluation of evals) {
    const options = {
      mode: evaluation.expectedMode,
      renderer: evaluation.renderer || "none",
      targetModel: evaluation.targetModel,
      ...(evaluation.renderer === "seedance-2.0"
        ? {
          seconds: 5,
          resolution: "720p",
          ratio: "16:9",
        }
        : {}),
    };
    const report = reviewPrompt(evaluation.samplePrompt, options);
    assert.equal(report.valid, true, `${evaluation.id}: ${report.blocking.join(" ")}`);
    assert.equal(evaluation.expectedRoute[0], "realistic-video-prompting");
    if (evaluation.renderer === "external") {
      assert.equal(evaluation.expectedRoute.at(-1), "matching-video-model-skill-or-api");
    }
    if (evaluation.renderer === "seedance-2.0") {
      assert.equal(evaluation.expectedRoute.at(-1), "hiapi-seedance-2-0-video");
    }
  }
});

test("refuses to forward --seed because the live seedance-2.0 schema has no seed", () => {
  const options = parseArgs(["--prompt", COMPLETE_PROMPT, "--mode", "direct-render", "--renderer", "seedance-2.0", "--seed", "7"]);
  assert.throws(() => toSeedanceArgs(options), /does not accept a seed/);
});
