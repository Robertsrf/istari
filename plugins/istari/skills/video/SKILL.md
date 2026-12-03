---
name: video
description: Istari video area. Decide the approach first (screen recording, generated, or built with code), then programmatic video, animated technical explainers and editing, each picked for the piece instead of repeated by default.
disable-model-invocation: true
---

# Istari · video

## Flow

1. `strategy`: decide the approach and the one goal of the video before touching a tool. Ask the length, the format (vertical, square, horizontal) and where it will be published.
2. Then one of:
   - `programmatic` for product videos, reels and anything templated that should be reproducible with code;
   - `explainer` for technical concepts, graphs and system diagrams.
3. `edit` for cuts, pacing, captions and the final export.

## Rules

- Music, motion style and editing are chosen for each video by its topic, not reused by default.
- Captions on every video meant for social feeds.
- No claims in the video that the content area could not prove.
- When the programmatic, explainer or edit skills are not installed, work from the strategy and offer `istari-extras` (ask first).

## Routing

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| strategy | `marketing-skills:video` | — | — | Skill `marketing-skills:video` |
| programmatic | `remotion-video-creation` | — | — | Skill `remotion-video-creation` |
| explainer | `manim-video` | — | — | Skill `manim-video` |
| edit | `video-editing` | — | — | Skill `video-editing` |
<!-- istari:routing:end -->

Reply in the user's language.
