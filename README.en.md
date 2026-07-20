# Realistic Video Prompting

![HiAPI Realistic Video Prompting](assets/realistic-video-prompting-hero.png)

An Agent Skill for designing video prompts as believable recording events.

Instead of stacking generic quality labels, it specifies:

- who recorded the clip and why;
- the device and period;
- real-world evidence in the scene;
- focus, exposure, motion, signal, and compression behavior;
- causal progression and a credible recording boundary;
- sound that the selected device could actually capture.

Prompt-only mode never creates a paid generation task. The prompt layer is model-agnostic: explicit render requests can be handed to the matching Veo, Kling, Runway, Sora, Seedance, or other video-model Skill/API.

## Install

Prompt skill only:

```bash
npx -y github:HiAPIAI/realistic-video-prompting -y
```

Optional prompt skill plus Seedance executor bundle:

```bash
npx -y github:HiAPIAI/hiapi-realistic-video-workflow -y
```

The bundle installs two independently routable skills. It is a Seedance shortcut, not a limitation of the realistic prompt skill. Ordinary video requests still go directly to their selected model executor.

![HiAPI model-agnostic realistic video workflow](assets/realistic-video-model-routing.png)

## Modes

| Mode | Behavior | Generation task |
| --- | --- | --- |
| `prompt-only` | Write and preflight | Never |
| `review-and-render` | First return `awaitingApproval: true` | Only after `--approved` |
| `direct-render` | Preflight when the current request already authorizes rendering | The generic handoff does not; a selected executor may |

The workflow never silently selects Seedance, `4k`, persistent storage, or another costly executor option.

## TRACE

- **Take provenance** — recorder, reason, device, period
- **Real-world evidence** — place, weather, time, period evidence
- **Acquisition physics** — focus, exposure, motion, signal, compression
- **Continuity and causality** — progression, interruption, recording boundary
- **Environmental sound** — visible sources and credible capture

The final prompt uses:

```text
Character → Location → Visual Style → Camera Style → Timeline → Audio → Goal
```

## Preflight

```bash
node scripts/realistic-video-workflow.mjs \
  --prompt-file /absolute/path/to/prompt.txt \
  --mode prompt-only
```

## Reviewed Model Handoff

The first command reviews without rendering:

```bash
node scripts/realistic-video-workflow.mjs \
  --prompt-file /absolute/path/to/prompt.txt \
  --mode review-and-render
```

After explicit approval:

```bash
node scripts/realistic-video-workflow.mjs \
  --prompt-file /absolute/path/to/prompt.txt \
  --mode review-and-render \
  --approved \
  --renderer external \
  --target-model "Runway"
```

This returns a validated handoff package without creating a task. The agent must validate it against the target model's current schema and invoke the matching installed Skill or API.

For the explicit Seedance 2.0 adapter:

```bash
node scripts/realistic-video-workflow.mjs \
  --prompt-file /absolute/path/to/prompt.txt \
  --mode review-and-render \
  --approved \
  --renderer seedance-2.0 \
  --seconds 5 \
  --resolution 720p \
  --ratio 16:9
```

Only the Seedance adapter imports the installed Seedance payload validator and starts its CLI. This repository does not maintain a second HiAPI API client.

## Validate

```bash
npm test
npx -y skills-ref validate .
```

## License

MIT
