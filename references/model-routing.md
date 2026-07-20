# Video Model Routing

The TRACE prompt and preflight describe a believable recording event. They do not depend on one generation model.

## Route by user intent

1. If the user only wants a prompt or review, use `prompt-only`. A target model is optional and no generation task is created.
2. If the user wants to approve the prompt before generation, use `review-and-render`. The first pass stops at `awaitingApproval: true`.
3. If the current request already explicitly authorizes generation, use `direct-render`.
4. For Veo, Kling, Runway, Sora, Wan, Hailuo, or any other non-Seedance target, select `--renderer external --target-model "<model>"`.
5. For Seedance 2.0 only, select `--renderer seedance-2.0`.

Do not infer a target model from whichever executor happens to be installed.

## Generic handoff contract

The external route returns:

- the reviewed prompt;
- preflight checks and warnings;
- the requested target-model label;
- `requiresExternalExecutor: true`;
- `createTask: false`;
- the next routing action.

The handoff command never calls the target model. The agent must immediately:

1. locate the matching installed Skill or API integration;
2. check its current official input schema and supported controls;
3. translate duration, aspect ratio, references, audio, and output settings without inventing unsupported fields;
4. preserve the reviewed prompt's capture logic;
5. create a task only when the user has authorized generation;
6. report only verified task state and outputs.

Model names in examples are routing labels, not stable API identifiers. The target executor remains the source of truth for provider-specific fields and limits.

## Seedance shortcut

`hiapi-realistic-video-workflow` installs this skill together with the Seedance 2.0 executor. It is a convenient two-skill bundle for Seedance users, not the only supported workflow.

See `seedance-handoff.md` for the explicit built-in adapter.
