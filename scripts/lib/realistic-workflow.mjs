import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const WORKFLOW_VERSION = "1.2.1";
export const MODES = new Set(["prompt-only", "review-and-render", "direct-render"]);
export const RENDERERS = new Set(["none", "external", "seedance-2.0"]);
export const SUPPORTED_RESOLUTIONS = new Set(["480p", "720p", "1080p", "4k"]);
export const SUPPORTED_RATIOS = new Set(["16:9", "9:16", "1:1", "4:3", "3:4", "21:9", "adaptive"]);

const SECTION_PATTERNS = [
  ["character", /(?:主要角色|角色|character|subject)\s*[:：]/i],
  ["location", /(?:地点|场景|location|setting)\s*[:：]/i],
  ["visualStyle", /(?:视觉风格|visual\s+style)\s*[:：]/i],
  ["cameraStyle", /(?:摄像风格|摄影风格|camera\s+style)\s*[:：]/i],
  ["timeline", /(?:时间轴|timeline)\s*[:：]/i],
  ["audio", /(?:音频|声音|audio|sound)\s*[:：]/i],
  ["goal", /(?:目标|goal)\s*[:：]/i],
];

const DEVICE_PATTERN = /(?:DV|VHS|Super\s*8|8mm|GoPro|CCTV|监控|手机|智能手机|iPhone|Android|摄像机|电影机|webcam|网络摄像头|documentary|纪录片)/i;
const SOURCE_IDENTITY_PATTERN = /(?:拍摄|拍下|随手拍|家庭录像|素材|footage|recorded|filmed|shot\s+by|camera)/i;
const IMPERFECTION_PATTERN = /(?:抖动|失焦|对焦搜索|曝光波动|压缩伪影|滚动快门|噪点|颗粒|扫描线|划痕|遮挡|构图偏|晃动|畸变|水滴|低帧率|低分辨率|motion blur|focus hunt|focus arriving late|exposure shift|exposure breathing|compression artifact|rolling shutter|grain|scan line|scratch|occlusion|off[- ]center|distortion|vibration|lens droplet|wobble|stutter|operator sway|low frame rate|low resolution|tape noise|vignette)/i;
const NEGATIVE_PATTERN = /(?:没有|不要|避免|no\s+|without\s+)/gi;
const TIMECODE_PATTERN = /\b\d{2}:\d{2}\s*[-–—]\s*\d{2}:\d{2}\b/g;
const ABSTRACT_STYLE_PATTERN = /(?:电影感|唯美|高级感|大片感|cinematic|masterpiece|ultra[- ]?realistic|8k)/gi;

export function normalizeMode(value = "prompt-only") {
  const mode = String(value).trim().toLowerCase();
  if (!MODES.has(mode)) {
    throw new Error(`Unsupported mode "${value}". Use one of: ${Array.from(MODES).join(", ")}.`);
  }
  return mode;
}

export function normalizeRenderer(value = "none") {
  const renderer = String(value).trim().toLowerCase();
  const aliases = new Map([
    ["seedance", "seedance-2.0"],
    ["seedance2.0", "seedance-2.0"],
    ["seedance-2-0", "seedance-2.0"],
  ]);
  const normalized = aliases.get(renderer) || renderer;
  if (!RENDERERS.has(normalized)) {
    throw new Error(`Unsupported renderer "${value}". Use one of: ${Array.from(RENDERERS).join(", ")}.`);
  }
  return normalized;
}

export function normalizeTargetModel(value = "") {
  const targetModel = String(value).trim().replace(/\s+/g, " ");
  if (targetModel.length > 100) {
    throw new Error("Target model name must be 100 characters or fewer.");
  }
  return targetModel;
}

export function normalizeRenderOptions(options = {}) {
  const seconds = Number(options.seconds ?? 5);
  const resolution = String(options.resolution ?? "720p").trim().toLowerCase();
  const ratio = String(options.ratio ?? "16:9").trim();
  const timeoutMinutes = Number(options.timeoutMinutes ?? 120);

  if (!Number.isInteger(seconds) || seconds < 4 || seconds > 15) {
    throw new Error('Unsupported duration. Use an integer from 4 to 15 seconds.');
  }
  if (!SUPPORTED_RESOLUTIONS.has(resolution)) {
    throw new Error(`Unsupported resolution "${resolution}".`);
  }
  if (!SUPPORTED_RATIOS.has(ratio)) {
    throw new Error(`Unsupported ratio "${ratio}".`);
  }
  if (!Number.isInteger(timeoutMinutes) || timeoutMinutes < 1 || timeoutMinutes > 120) {
    throw new Error("Unsupported timeout. Use an integer from 1 to 120 minutes.");
  }

  return { seconds, resolution, ratio, timeoutMinutes };
}

export function reviewPrompt(prompt, options = {}) {
  const text = String(prompt || "").trim();
  const mode = normalizeMode(options.mode);
  const checks = {};
  const blocking = [];
  const warnings = [];

  if (!text) {
    return {
      valid: false,
      mode,
      blocking: ["Prompt is empty."],
      warnings,
      checks: { promptPresent: false },
    };
  }

  checks.promptPresent = true;
  try {
    checks.renderer = normalizeRenderer(options.renderer);
    checks.targetModel = normalizeTargetModel(options.targetModel);
  } catch (error) {
    blocking.push(error.message);
  }
  const missingSections = [];
  for (const [name, pattern] of SECTION_PATTERNS) {
    checks[name] = pattern.test(text);
    if (!checks[name]) missingSections.push(name);
  }
  if (missingSections.length > 0) {
    blocking.push(`Missing structured sections: ${missingSections.join(", ")}.`);
  }

  checks.sourceIdentity = SOURCE_IDENTITY_PATTERN.test(text) && DEVICE_PATTERN.test(text);
  if (!checks.sourceIdentity) {
    blocking.push("Material source identity must name who recorded it and the device or medium.");
  }

  const timecodes = text.match(TIMECODE_PATTERN) || [];
  checks.timelineShotCount = timecodes.length;
  if (timecodes.length < 2) {
    blocking.push("Timeline must contain at least two explicit timecoded shots.");
  }

  checks.physicalImperfection = IMPERFECTION_PATTERN.test(text);
  if (!checks.physicalImperfection) {
    blocking.push("Camera style must include at least one concrete physical imperfection.");
  }

  const negativeCount = (text.match(NEGATIVE_PATTERN) || []).length;
  checks.negativeConstraintCount = negativeCount;
  if (negativeCount < 3) {
    blocking.push("Prompt must include at least three explicit anti-AI negative constraints.");
  }

  checks.audioPresent = SECTION_PATTERNS.find(([name]) => name === "audio")[1].test(text);
  checks.closingBeat = /(?:切黑|关机|走出画面|镜头垂下|拍到地面|cut\s+to\s+black|camera\s+drops|walks?\s+out\s+of\s+frame)/i.test(text);
  if (!checks.closingBeat) {
    warnings.push("Add a source-appropriate closing beat such as cut-to-black, camera lowering, or the subject leaving frame.");
  }

  const abstractTerms = [...new Set((text.match(ABSTRACT_STYLE_PATTERN) || []).map((term) => term.toLowerCase()))];
  checks.abstractStyleTerms = abstractTerms;
  if (abstractTerms.length > 0) {
    warnings.push(`Replace abstract default-aesthetic terms with observable phenomena: ${abstractTerms.join(", ")}.`);
  }

  if (mode !== "prompt-only" && checks.renderer === "seedance-2.0") {
    try {
      checks.renderOptions = normalizeRenderOptions(options);
    } catch (error) {
      blocking.push(error.message);
    }
  }

  return {
    valid: blocking.length === 0,
    mode,
    blocking,
    warnings,
    checks,
  };
}

export function parseArgs(argv) {
  const options = { mode: "prompt-only", renderer: "none" };
  const repeatable = new Set([
    "referenceImageUrls",
    "referenceVideoUrls",
    "referenceAudioUrls",
    "referenceVideoDurations",
    "referenceAudioDurations",
  ]);
  const valueFlags = new Map([
    ["--prompt", "prompt"],
    ["--prompt-file", "promptFile"],
    ["--mode", "mode"],
    ["--renderer", "renderer"],
    ["--target-model", "targetModel"],
    ["--seconds", "seconds"],
    ["--resolution", "resolution"],
    ["--ratio", "ratio"],
    ["--timeout-minutes", "timeoutMinutes"],
    ["--output-dir", "outputDir"],
    ["--storage", "storage"],
    ["--seed", "seed"],
    ["--first-frame-url", "firstFrameUrl"],
    ["--input-reference", "firstFrameUrl"],
    ["--last-frame-url", "lastFrameUrl"],
    ["--reference-image-url", "referenceImageUrls"],
    ["--reference-video-url", "referenceVideoUrls"],
    ["--reference-audio-url", "referenceAudioUrls"],
    ["--reference-video-duration", "referenceVideoDurations"],
    ["--reference-audio-duration", "referenceAudioDurations"],
  ]);

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }
    if (arg === "--generate-audio") {
      options.generateAudio = true;
      continue;
    }
    if (arg === "--approved") {
      options.approved = true;
      continue;
    }
    if (arg === "--no-audio" || arg === "--no-generate-audio") {
      options.generateAudio = false;
      continue;
    }
    if (arg === "--no-save" || arg === "--no-wait") {
      options[arg === "--no-save" ? "save" : "wait"] = false;
      continue;
    }
    const key = valueFlags.get(arg);
    if (!key) throw new Error(`Unknown argument: ${arg}`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) {
      throw new Error(`Missing value for ${arg}.`);
    }
    if (repeatable.has(key)) {
      if (!options[key]) options[key] = [];
      options[key].push(value);
    } else {
      options[key] = value;
    }
    index += 1;
  }

  options.mode = normalizeMode(options.mode);
  options.renderer = normalizeRenderer(options.renderer);
  options.targetModel = normalizeTargetModel(options.targetModel);
  if (options.promptFile) {
    options.prompt = readFileSync(resolve(options.promptFile), "utf8");
  }
  return options;
}

export function buildModelHandoff(prompt, report, options = {}) {
  const renderer = normalizeRenderer(options.renderer);
  const requestedTargetModel = normalizeTargetModel(options.targetModel);

  if (renderer === "none") {
    throw new Error(
      'Rendering requires an explicit executor. Use "--renderer external --target-model <model>" or "--renderer seedance-2.0".',
    );
  }
  if (renderer === "external" && !requestedTargetModel) {
    throw new Error('External rendering requires "--target-model <model>".');
  }
  if (
    renderer === "seedance-2.0"
    && requestedTargetModel
    && !/^seedance(?:[-\s]?2(?:[.-]0)?)?$/i.test(requestedTargetModel)
  ) {
    throw new Error(
      `Renderer seedance-2.0 cannot execute target model "${requestedTargetModel}". Use renderer external for other models.`,
    );
  }

  const targetModel = renderer === "seedance-2.0"
    ? "Seedance 2.0"
    : requestedTargetModel;
  const executor = renderer === "seedance-2.0"
    ? "hiapi-seedance-2-0-video"
    : "matching-video-model-skill-or-api";

  return {
    schemaVersion: "1.0",
    type: "realistic-video-model-handoff",
    status: "handoff-ready",
    workflowVersion: WORKFLOW_VERSION,
    renderer,
    targetModel,
    prompt: String(prompt || "").trim(),
    preflight: {
      valid: report.valid,
      warnings: report.warnings,
      checks: report.checks,
    },
    execution: {
      executor,
      requiresExternalExecutor: renderer === "external",
      createTask: false,
      nextAction: renderer === "external"
        ? `Validate this package against the current ${targetModel} schema, then invoke its matching installed Skill or API.`
        : "Validate with the installed Seedance skill and invoke its CLI.",
    },
  };
}

export function findSeedanceSkillDir({
  env = process.env,
  currentFile = import.meta.url,
  exists = existsSync,
} = {}) {
  const currentDir = dirname(fileURLToPath(currentFile));
  const skillRoot = resolve(currentDir, "..", "..");
  const candidates = [
    env.HIAPI_SEEDANCE_SKILL_DIR,
    join(dirname(skillRoot), "hiapi-seedance-2-0-video"),
    join(dirname(skillRoot), "hiapi-seedance-2-0-video-skill"),
  ].filter(Boolean);

  for (const candidate of candidates) {
    const absolute = resolve(candidate);
    if (exists(join(absolute, "scripts", "hiapi-seedance-2-video.mjs"))) return absolute;
  }
  return "";
}

export function toSeedanceArgs(options) {
  if (options.seed !== undefined && options.seed !== null && options.seed !== "") {
    throw new Error("seedance-2.0 on HiAPI does not accept a seed (the API rejects input.seed). Remove --seed and run again.");
  }
  const args = ["--prompt", String(options.prompt).trim()];
  const single = [
    ["seconds", "--seconds"],
    ["resolution", "--resolution"],
    ["ratio", "--ratio"],
    ["timeoutMinutes", "--timeout-minutes"],
    ["outputDir", "--output-dir"],
    ["storage", "--storage"],
    ["firstFrameUrl", "--first-frame-url"],
    ["lastFrameUrl", "--last-frame-url"],
  ];
  const repeated = [
    ["referenceImageUrls", "--reference-image-url"],
    ["referenceVideoUrls", "--reference-video-url"],
    ["referenceAudioUrls", "--reference-audio-url"],
    ["referenceVideoDurations", "--reference-video-duration"],
    ["referenceAudioDurations", "--reference-audio-duration"],
  ];

  for (const [key, flag] of single) {
    if (options[key] !== undefined) args.push(flag, String(options[key]));
  }
  for (const [key, flag] of repeated) {
    for (const value of options[key] || []) args.push(flag, String(value));
  }
  if (options.generateAudio === true) args.push("--generate-audio");
  if (options.generateAudio === false) args.push("--no-audio");
  if (options.save === false) args.push("--no-save");
  if (options.wait === false) args.push("--no-wait");
  return args;
}

export function usage() {
  return `Usage:
  node scripts/realistic-video-workflow.mjs --prompt-file prompt.txt [--mode prompt-only] [--target-model <model>]
  node scripts/realistic-video-workflow.mjs --prompt-file prompt.txt --mode direct-render --renderer external --target-model <model>
  node scripts/realistic-video-workflow.mjs --prompt-file prompt.txt --mode direct-render --renderer seedance-2.0 [Seedance options]

Modes:
  prompt-only         Review only; never calls a paid API
  review-and-render   Render after the agent has shown the reviewed prompt and received approval
  direct-render       Render only when the user's request already explicitly authorizes generation

Approval:
  --approved          Required with review-and-render after explicit user approval

Executors:
  --renderer external --target-model <model>  Return a handoff package for the matching model Skill or API
  --renderer seedance-2.0                     Use the installed HiAPI Seedance 2.0 Skill

Seedance-only options:
  --seconds <4-15> --resolution <480p|720p|1080p|4k> --ratio <ratio>
  --first-frame-url <url> --last-frame-url <url>
  --reference-image-url <url> --reference-video-url <url>
  --reference-video-duration <seconds>
  --reference-audio-url <url> --reference-audio-duration <seconds>
  --generate-audio | --no-audio --timeout-minutes <1-120>
`;
}
