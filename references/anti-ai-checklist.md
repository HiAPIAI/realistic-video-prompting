# Realism Preflight Scorecard

Use this file as an editorial QA pass. The executable preflight checks structure; this scorecard checks meaning.

## P — Provenance

- [ ] A recorder or automatic recording system is identified.
- [ ] The reason for recording is plausible.
- [ ] Device and period agree.
- [ ] The camera’s position can be explained physically.

Failure symptom: the view behaves like an invisible floating camera.

## E — Evidence

- [ ] Location details support one place and period.
- [ ] At least one background process continues independently.
- [ ] Light changes have a physical cause.
- [ ] Sound sources are visible or spatially plausible.

Failure symptom: a styled backdrop with unrelated props.

## P — Physics

- [ ] Focus behavior follows depth changes or occlusion.
- [ ] Exposure behavior follows light transitions.
- [ ] Motion behavior follows grip, mount, or operator movement.
- [ ] Signal artifacts belong to the selected medium.
- [ ] Exclusions remove incompatible polish.

Failure symptom: device labels are present, but the image still behaves like a stabilized commercial camera.

## C — Continuity

- [ ] Character identity and clothing remain locked.
- [ ] Each timeline beat follows from the previous one.
- [ ] Environmental motion persists across cuts or beats.
- [ ] Only a small number of irregularities occur, each with a cause.
- [ ] The ending matches how this recorder would stop or continue.

Failure symptom: attractive fragments with no shared event.

## S — Sound

- [ ] Recording mode is stated.
- [ ] Microphone perspective agrees with camera position.
- [ ] Visible events have corresponding sounds when appropriate.
- [ ] Silent or muted formats remain silent unless a later soundtrack is explicitly requested.
- [ ] Music, designed effects, and narration are excluded unless requested.

Failure symptom: generic ambience that could belong to any scene.

## Common Corrections

| Problem | Replace it with |
| --- | --- |
| `cinematic`, `masterpiece`, `8K` | specific light behavior, material response, framing, and capture limits |
| perfectly centered subject | recorder trying to follow, partial obstruction, intentional fixed-camera geometry |
| constant shallow depth of field | device-appropriate focus and depth response |
| random glitch effects | a signal failure caused by tape, bitrate, sensor, connection, or occlusion |
| every shot has a new mistake | one or two recurring capture behaviors plus a single interruption |
| soundtrack unrelated to picture | sounds tied to visible tools, surfaces, weather, people, or transport |

## Acceptance Rule

A prompt is ready when another person can answer:

1. Where was the camera?
2. Who or what controlled it?
3. Why did focus, exposure, framing, and sound behave that way?
4. What changed during the clip?
5. Why did the recording end?

If any answer requires “because it looks cool,” revise the prompt.
