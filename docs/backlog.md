# HabitQuest Backlog

## Current MVP theme

Make HabitQuest presentable as a portfolio MVP around one clear promise:

> When the user does not know what to do now, HabitQuest gives 3-5 realistic actions in seconds.

## Completed product refocus

- Remove visible points from the product story.
- Reframe rewards as conscious permissions.
- Add reward unlock rules and redemptions.
- Shorten onboarding.
- Update dashboard and chat fallback contracts.
- Validate with typecheck, lint, and automated tests.

## Next backlog

| Priority | Work | Why |
| --- | --- | --- |
| P0 | Run Supabase integration validation after applying migrations | Confirms live auth/RLS/schema behavior. |
| P0 | Browser smoke test the full demo flow | Portfolio demos need visual confidence, not only unit tests. |
| P1 | Clean legacy points columns in a dedicated migration | Avoids schema/product mismatch after direction stabilizes. |
| P1 | Add stronger empty states | Demo users should know what to do without guidance. |
| P1 | Add Vercel deployment checklist | Prepare public demo safely. |
| P2 | Improve reward suggestions | Conscious permissions should feel personal, not generic. |

## Known constraints

- No medical claims.
- Mobile-first web only.
- Supabase remains source of truth.
- Build is not a substitute for tests.
