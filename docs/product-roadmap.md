# HabitQuest Product Roadmap

## Current positioning

HabitQuest is now framed as a decision helper, not a generic habit tracker.

North star:

> When you do not know what to do right now, HabitQuest gives you 3-5 realistic actions in seconds.

## What changed in this pass

- Removed visible points from the product contract.
- Reframed rewards as conscious permissions.
- Shortened onboarding for demo use.
- Made dashboard copy focus on clarity, next action, and unlocked permissions.
- Added reward unlock rules to the data model.

## MVP quality bar

A public demo should make sense without explanation:

1. User enters quickly.
2. User understands the promise in the hero.
3. User gets a plan from the coach.
4. User completes actions.
5. User sees conscious permissions unlock.
6. User can check in and adapt the plan.

## Next iterations

| Area | Current MVP | Next improvement |
| --- | --- | --- |
| Onboarding | Short conversational setup | Better intent extraction from free text |
| Planning | Rule-based activity selection | More context-aware sequencing |
| Rewards | Conscious permissions with unlock rules | Better permission suggestions by user goal |
| Dashboard | Companion view | Stronger empty states and demo guidance |
| Validation | Unit and integration tests | Browser-level demo smoke test before Vercel |

## Risks

- Conscious permissions need good copy or they can feel paternalistic.
- The demo depends on Supabase configuration being correct.
- Legacy DB columns for points still exist internally and should be cleaned in a later schema pass if the product direction stays stable.
