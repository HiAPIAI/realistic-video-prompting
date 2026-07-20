# Capture Profiles

Use one profile as a physical system. Do not mix unrelated artifacts merely because they look “retro.”

For each prompt, select behavior from at least four columns:

| Profile | Framing and handling | Focus and exposure | Image or signal behavior | Credible ending |
| --- | --- | --- | --- | --- |
| Contemporary phone | one-handed tilt, vertical framing, walking bounce, late lift | tap-focus jumps, HDR transition, low-light pumping | sharpening halos, electronic stabilization warp, rolling shutter | phone lowers, finger covers edge, recording stops mid-motion |
| Consumer camcorder | shoulder or palm grip, hesitant pan, uneven zoom | continuous autofocus searches, white-balance correction, clipped highlights | small-sensor noise, block compression, soft detail | operator points at floor, zoom stalls, abrupt stop |
| Analog tape camera | heavy movement, slow reframing, mechanical zoom | coarse auto-exposure, indoor/outdoor color shift | chroma bleed, head-switching noise, horizontal disturbance, generation loss | tape dropout, hard stop, static burst |
| Small-gauge film | short takes, estimated framing, no live correction | fixed or estimated focus, exposure variation between takes | grain, gate weave, dust, scratches, halation, low frame cadence | reel end, flash frame, hard cut |
| Action camera | body-mounted or helmet viewpoint, sudden rotations | broad fixed focus, rapid highlight clipping | wide-angle distortion, stabilization wobble, droplets, edge stretching | wearer stops, camera faces ground, gloved hand reaches lens |
| Security camera | fixed high angle, no operator, persistent empty areas | fixed focus, automatic day/night switching | low frame rate, timestamp, compression blocks, infrared blooming | subject exits while camera continues, scheduled feed interruption |
| Webcam or call camera | fixed laptop angle, face near center, screen-lit room | fixed exposure reacting to screen changes | low bitrate, frozen frames, block breakup, audio/video drift | call freezes, connection drops, participant reaches keyboard |
| Observational documentary | practiced handheld following, patient reframing | manual focus arriving a beat late, natural-light compensation | controlled but visible sensor texture, restrained grade | subject leaves frame, operator holds on environment, natural cut |

## Consistency Rules

1. Capture behavior must agree with the recorder’s position.
2. The device must be plausible for the stated period.
3. A fixed camera cannot suddenly perform a human reaction shot.
4. Silent media cannot produce synchronous dialogue without an explicit later soundtrack.
5. Imperfections should respond to events:
   - bright doorway → exposure correction;
   - foreground crossing → focus displacement;
   - running → handling vibration;
   - weak network → block breakup or freeze.
6. Use a few causal artifacts repeatedly rather than a different effect every second.

## Prompt Assembly

Write the camera section in this order:

```text
device and mounting
→ framing behavior
→ focus/exposure response
→ signal or image behavior
→ three incompatible features to exclude
```

Example:

```text
Recorded vertically on a one-handed phone while walking. The frame tilts slightly,
autofocus moves to passing foreground objects, and exposure steps when the subject
crosses into sunlight. Electronic stabilization leaves mild edge warp and rolling
shutter. No tripod lock, no studio light, no commercial grade.
```
