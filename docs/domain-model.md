# HabitQuest Domain Model

HabitQuest models a conversation-first daily action loop.

## Core entities

### Profile

Authenticated user profile, including display name, timezone, and coach tone.

### Goal

A user intention such as focus, energy, sleep, stress, motivation, mood, habits, or digital balance.

### UserActivity

A positive action the coach can place in a plan.

Important fields:

- `name`
- `description`
- `category`
- `duration_minutes`
- `status`

Legacy scoring columns may still exist in the database, but they are not part of the current user-facing product contract.

### DailyPlan

The plan for a day.

Important fields:

- `plan_date`
- `status`
- `agent_summary`
- `created_from`

### DailyPlanItem

An actionable item in a daily plan.

Important fields:

- `title`
- `duration_minutes`
- `position`
- `status`
- `rationale`

### CheckIn

A user state update that can adapt the plan.

Important fields:

- `message`
- `intent`
- `energy_level`
- `stress_level`
- `source`

### Completion

A completed plan item.

Important fields:

- `daily_plan_item_id`
- `user_activity_id`
- `duration_minutes`
- `note`
- `source`

### Reward

A conscious permission the user can unlock.

Important fields:

- `name`
- `description`
- `category`
- `duration_minutes`
- `status`
- `unlock_rule`

### RewardRedemption

A record that the user used a conscious permission.

Important fields:

- `reward_id`
- `daily_plan_id`
- `note`

## Reward unlock rules

Supported rules:

- `min_completions`: unlock after N completed actions today.
- `plan_complete`: unlock after completing the full plan.
- `category_min`: unlock after N completed actions from a category.

## Domain operations

### completeOnboarding

Persists profile preferences, goals, initial activities, and rewards.

### generateDailyPlan

Creates or refreshes today's plan with short realistic actions.

### logCheckIn

Stores the user state and adapts pending plan items when needed.

### completePlanItem

Marks a plan item completed, records a completion, updates plan status, and recalculates unlocked permissions.

### redeemReward

Checks the reward unlock rule and records a reward redemption when the permission is available.

### getTodaySummary

Returns today's plan, progress counts, unlocked permission count, items, and latest check-in.
