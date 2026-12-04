---
name: design
description: Istari design area. Pages, web apps, dashboards and components that do not look generated - content first, one visual direction in DESIGN.md, build on the project's own stack, motion with purpose, quality and accessibility checks, a pre-ship craft audit and a real look in the browser.
disable-model-invocation: true
---

# Istari · design

This area does not replace the specialist skills: it decides which one runs at each step, in order. The goal is a single visual direction, clear hierarchy, sober motion and a page that works on a phone.

**Never assume the stack or the hosting.** Read them from `.istari/profile.md`, the project's `CLAUDE.md` or its manifests; if they are still unclear, ask.

## 1. Content before design

- Ask, briefly: who the page is for, what one action the visitor should take, and the real texts, achievements and projects. If there is a CV, brief or existing page, read it first.
- Short sentences, action verbs, measurable results. No filler.
- Never invent achievements, figures, clients or titles. What is missing is marked `[PENDING]`.

## 2. One visual direction

- Ask for 2 to 5 references (screenshots or sites the user likes).
- Run the `direction` step to produce a design system from the product type and the references.
- **Choose ONE direction** and write it in `DESIGN.md`: palette as tokens, at most 2 typefaces, type scale, spacing, radii, shadows, and what is never done. Everything else obeys `DESIGN.md`; when a skill suggests another style, `DESIGN.md` wins.
- If the project already has a design system or a `DESIGN.md` (for example a brand folder), obey that one instead of creating a new one.

## 3. Build

- Build on the project's stack. The `stack-practices` skills apply **only to React projects**.
- Mobile first. Semantic structure (`header`, `main`, `section`, `footer`), one `h1`, images with real `alt`.
- Light and dark mode from the `DESIGN.md` tokens when the project uses both.

## 4. Motion with judgement

- Animate only where motion communicates something (a hero entrance, a hover on a card, a transition between views).
- Respect `prefers-reduced-motion`. Short durations; nothing blocks reading.
- At the end, run `trim-motion` to remove what is too much.

## 5. Look at it

- Open the page at 1440 px and at 390 px with the `browser` step, take screenshots, navigate and try the forms.
- If agent-browser fails or hangs (no response in about 60 s; it can happen on Windows), use the backup (Playwright) and say so in one line.
- Run the `quality` step: accessibility, contrast, visible focus, touch targets, layout shift.
- Fix, capture again, and show the user the before and after.

## 6. Before shipping

- Run `pre-ship` (craft audit for generated-looking UI).
- If there are forms, APIs or keys, apply the security area (read `${CLAUDE_PLUGIN_ROOT}/skills/security/SKILL.md` and follow it) before deploying. Ask before any deploy.

## Routing

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| content | — | — | `marketing-skills:copywriting` | Skill `marketing-skills:copywriting` |
| direction | `ui-ux-pro-max:ui-ux-pro-max` | `impeccable:impeccable` | `ui-ux-pro-max:design-system` | Skill `ui-ux-pro-max:ui-ux-pro-max`; Skill `impeccable:impeccable`; Skill `ui-ux-pro-max:design-system` |
| build | `frontend-design:frontend-design` | `impeccable:impeccable` | — | Skill `frontend-design:frontend-design`; Skill `impeccable:impeccable` |
| stack-practices | — | — | `vercel-react-best-practices`, `vercel-composition-patterns` | Skill `vercel-react-best-practices`; Skill `vercel-composition-patterns` |
| motion | `emil:animate` | — | `emil:choreograph`, `emil:gestures`, `emil:apple-design` | Skill `emil:animate`; Skill `emil:choreograph`; Skill `emil:gestures`; Skill `emil:apple-design` |
| trim-motion | `emil:remove-animations` | `emil:review-animations` | — | Skill `emil:remove-animations`; read: `istari-locate emil:review-animations` |
| quality | `web-design-guidelines` | `emil:emil-design-eng` | `emil:break-ui`, `emil:fix-layout-shift` | Skill `web-design-guidelines`; Skill `emil:emil-design-eng`; Skill `emil:break-ui`; Skill `emil:fix-layout-shift` |
| pre-ship | `unslop:audit` | — | — | Skill `unslop:audit` |
| browser | `agent-browser:agent-browser` | `document-skills:webapp-testing` | — | Skill `agent-browser:agent-browser`; Skill `document-skills:webapp-testing` |
<!-- istari:routing:end -->

## Never

- Mix styles from different skills without going through `DESIGN.md`.
- Animate for the sake of it, or use gradients or glassmorphism that `DESIGN.md` does not allow.
- Invent content.
- Ship a form without the security area.

Reply in the user's language.

---
Adapted from *disenio-web-pro* by nova-cz (Miguel Angel Cruz Reyes), MIT License. Vercel agent-skills (no license declared) are invoked, not adapted.
