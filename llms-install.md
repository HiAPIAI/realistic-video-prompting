# Realistic Video Prompting - Agent Notes

Install the prompt skill alone:

```bash
npx -y github:HiAPIAI/realistic-video-prompting -y
```

Optional: install both the prompt skill and HiAPI Seedance 2.0 executor:

```bash
npx -y github:HiAPIAI/hiapi-realistic-video-workflow -y
```

Routing:

- Realistic capture prompting is model-agnostic and may precede any video-model Skill or API.
- Ordinary Seedance generation: use `hiapi-seedance-2-0-video` directly.
- Phone/DV/VHS/Super 8/GoPro/CCTV/documentary/found-footage/anti-AI prompt: use `realistic-video-prompting`.
- Prompt optimization without generation: `prompt-only`; never call a paid API.
- Reviewed generation: `review-and-render`; wait for explicit approval.
- Any non-Seedance target: use `--renderer external --target-model <model>`, then call the matching executor.
- Seedance 2.0: use `--renderer seedance-2.0`; never select it implicitly.
- User already explicitly requests generation: `direct-render`; preflight then use the explicit route.

Never silently choose a model, `4k`, or persistent storage. Never claim visual quality unless the returned video was opened and inspected.
