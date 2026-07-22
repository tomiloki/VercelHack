# HabitQuest Product Brief

HabitQuest is a conversation-first wellbeing coach for the moment when a user thinks:

> I do not know what to do right now, but I want to make a better decision in the next few seconds.

The MVP turns vague intention into a short daily plan, adapts that plan through check-ins, and unlocks conscious permissions through readable rules.

## North star

Give the user 3-5 realistic actions in seconds.

## Target user

General habit and wellbeing users who are not looking for a complex tracker. They need clarity, not another rigid schedule.

## Product loop

```mermaid
flowchart TD
  A[Anonymous demo user] --> B[Short conversational setup]
  B --> C[Coach creates today's plan]
  C --> D[User completes concrete actions]
  D --> E[Conscious permissions unlock]
  C --> F[User checks in]
  F --> C
```

## Core concepts

### Coach

The coach is the primary interface. It should:

- ask for minimal context;
- create a short plan;
- adapt when the user is tired, stressed, or short on time;
- explain rewards as conscious permissions.

### Daily plan

A daily plan contains 3-5 actions with duration and rationale. No fixed clock times. No arbitrary scoring.

Example:

- Walk outside - 15 min - reset energy
- Drink water - 1 min - easy start
- Breathe for 5 minutes - reduce friction

### Conscious permissions

Rewards are not purchases. They are intentional permissions unlocked by clear rules, for example:

- Complete 2 actions today.
- Complete the full plan.
- Complete one action from a category.

The user should understand why a permission is available.

## Dashboard role

The dashboard is a companion view. It shows:

- today's plan;
- completed and pending actions;
- unlocked conscious permissions;
- latest check-in context.

It must not become the source of truth. Supabase remains the persistent state.

## MVP scope

In scope:

- anonymous demo flow;
- short onboarding;
- daily planning;
- check-ins and replanning;
- completing plan items;
- conscious permission redemption;
- mobile-first dashboard.

Out of scope for now:

- native mobile app;
- medical claims;
- complex analytics;
- social features;
- paid subscriptions.
