# ui/ — shared building blocks for the redesign

Small, reusable pieces. Each component is one `.jsx` plus its own `.css`.
All classes start with `sb-` and nothing styles bare elements (`button`,
`a`, …), so using these never changes existing pages.

| Component | Use it for |
|---|---|
| `Button` | Every action. `variant`: primary · secondary · ghost · danger. `size`: sm · md · lg. `loading`, `block`. |
| `Card` | Surfaces. `as="section"` etc. |
| `Pill` | Plan chips, market badge, "AI" tag. `tone`: neutral · brand · up · down · amber · blue. |
| `Change` | Coloured `+$3.10 (+1.23%)`. `show`: both · pct · amount. |
| `Skeleton` | Loading placeholders. |
| `Sheet` | Buy/sell, edit watchlist, confirms. Bottom sheet on phones, dialog on desktop. |

Tokens live in `src/styles/tokens.css` (`--sb-*`). Number formatting lives in
`src/lib/format.js` and always returns "—" for missing values.
Run `npm test` for the tests.
