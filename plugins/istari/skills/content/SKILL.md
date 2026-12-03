---
name: content
description: Istari content area. Marketing and editorial content that sounds human and makes only claims it can prove - product context, customer research, strategy, page copy, editing, social posts, SMS and WhatsApp, offers, and a council of marketing perspectives.
disable-model-invocation: true
---

# Istari · content

## Before writing

- Load the product context first: the project's `.agents/product-marketing.md` when it exists (the `context` step creates it), and the brand's own voice or brand folder. The brand's voice wins over any skill's default style.
- Decide the one goal of the piece (a signup, a visit, a reply, a share) before choosing words.

## Rules

- **No fabricated proof.** Every figure, testimonial, client name or result needs a source the user can show. Without one, leave it out or mark it `[PENDING]`.
- **No false urgency.** Scarcity and deadlines only when they are real.
- **No AI tells:** "it's not X, it's Y" reveals, "no X, no Y, no Z" lists, sentences that trail into extra comma clauses, filler adjectives.
- Write in the user's language and register; keep the local words the audience uses.

## Flow

- Single piece: `context` → `write` (or `social` / `messaging`) → `edit`.
- Campaign or calendar: `context` → `research` → `strategy` → pieces → `edit` → `council` for the decision that weighs most.
- Offer or promotion: `offer` before any copy.

## Routing

<!-- istari:routing:start -->
| Step | Titular | Backup | Also | How to call |
|---|---|---|---|---|
| context | `marketing-skills:product-marketing` | `brand-voice` | — | Skill `marketing-skills:product-marketing`; Skill `brand-voice` |
| research | `marketing-skills:customer-research` | `builtin:web-search` | — | Skill `marketing-skills:customer-research`; built-in tool |
| strategy | `marketing-skills:content-strategy` | — | — | Skill `marketing-skills:content-strategy` |
| write | `marketing-skills:copywriting` | — | — | Skill `marketing-skills:copywriting` |
| edit | `marketing-skills:copy-editing` | — | — | Skill `marketing-skills:copy-editing` |
| social | `marketing-skills:social` | — | — | Skill `marketing-skills:social` |
| messaging | `marketing-skills:sms` | — | — | Skill `marketing-skills:sms` |
| offer | `marketing-skills:offers` | `marketing-skills:marketing-psychology` | — | Skill `marketing-skills:offers`; Skill `marketing-skills:marketing-psychology` |
| council | `marketing-skills:marketing-council` | — | — | Skill `marketing-skills:marketing-council` |
<!-- istari:routing:end -->

Reply in the user's language.
