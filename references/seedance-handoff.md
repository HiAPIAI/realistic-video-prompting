# HiAPI Seedance 2.0 Handoff

This is one optional executor adapter. The realistic prompt skill itself works with every video model. Choose this adapter only when the target is explicitly Seedance 2.0; it requires the separately installed `hiapi-seedance-2-0-video` skill and `HIAPI_API_KEY`.

## Modes

- `prompt-only`: no paid API call.
- `review-and-render`: the first run returns `awaitingApproval: true` without rendering. After approval, run again with `--approved`.
- `direct-render`: only when the user's current request already explicitly authorizes generation.

## Safe Defaults

- duration: `5`
- resolution: `720p`
- ratio: `16:9`
- output storage: temporary
- polling limit: `120` minutes

Ask before `4k` or persistent storage.

## Render

```bash
node scripts/realistic-video-workflow.mjs \
  --prompt-file /absolute/path/to/prompt.txt \
  --mode direct-render \
  --renderer seedance-2.0 \
  --seconds 5 \
  --resolution 720p \
  --ratio 16:9
```

Supported pass-through flags:

- `--first-frame-url`, `--last-frame-url`
- repeatable `--reference-image-url`
- repeatable `--reference-video-url` plus one `--reference-video-duration` per video
- repeatable `--reference-audio-url` plus one `--reference-audio-duration` per audio clip
- `--generate-audio`, `--no-audio`
- `--output-dir`
- `--timeout-minutes`
- `--no-save`, `--no-wait`
- `--storage temp|persistent`

`--seed` is not passed through: the live `seedance-2.0` schema has no `seed` field, so the workflow stops with a clear message if `--seed` is given.

First/last-frame mode and multimodal reference mode are mutually exclusive. The handoff imports the installed Seedance skill's current payload validator before spawning its CLI, so the executor remains the single source of truth.
