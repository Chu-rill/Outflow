---
version: 1
slug: "client-src-screens-welcome-tsx"
primary_target: "client/src/screens/Welcome.tsx"
related_targets: []
---

# Welcome page

Scope: the public front door shown before sign-in (`client/src/screens/Welcome.tsx`). Visitor mode: Persuade.

Audience: portfolio and showcase visitors (recruiters, developers) and new people signing up. Sign-up is open, with no invite code required. Job: understand what Outflow does in seconds, see it working, then create an account or sign in.

Proof: the real chart and note components rendered with example figures, labelled "Example figures". No testimonials, user counts or claims beyond PRODUCT.md.

Must cover: purchases log themselves (Apple Pay taps, bank notifications, CSV imports, counted once), insights and Claude advice, private and self-hosted, how to set it up.

## Direction contract

THESIS: The page is an annotated statement: a month of spending whose margin notes explain the product. It refuses the split hero with a phone mockup above a row of feature cards.

OWN-WORLD: Outflow's established system. A Ledger Navy band with a Display total and the running-total chart. White paper below, with hairline ledger rows and tabular amounts on the right. Margin notes are joined to rows by Signal Magenta hairline leaders. Insight Notes are reused as they are. No cards, no icon tiles.

STORY: Visitors see a month with a total, its pace and its notes. They believe purchases log themselves and the notes are useful, and they trust the privacy. They tap Create account (or Sign in), then follow four setup steps.

FIRST VIEWPORT: The navy band fills the top. Wordmark at left; Sign in (ghost) at right, the only Sign in on the first screen. Below that, two columns: the headline "A spending record that writes its own notes." with the lead line, the iPhone requirement, a single Create account (magenta) and a "Built by · Source on GitHub" credit on the left; "An example month", the example total, comparison sentence and running chart (drawing in, with dashed projection) on the right, then the month's lead insight as a band margin note with its evidence line. On a phone the headline leads and the total sits below it at a smaller size. On desktop the first ledger rows and their margin notes peek in under the band.

FORM: Annotated statement, 1st on the ordered list. seed:e0237ab459b732ff

Signature interaction: hovering a ledger row lights the row and solidifies its magenta leader (hover only; rows are not focusable since they do nothing). Motion: the chart line draws in once; nothing moves under reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
