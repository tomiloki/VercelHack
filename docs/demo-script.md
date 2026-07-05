# HabitQuest Demo Script

## Goal

Show that HabitQuest helps a user move from uncertainty to action in seconds.

## Scenario 1 - start the demo

User enters with anonymous auth and completes the short setup.

Expected behavior:

- app starts without a long registration flow;
- onboarding asks only the minimum useful context;
- dashboard opens with the coach as the main interaction.

## Scenario 2 - ask for a plan

Prompt:

> No se que hacer ahora. Armame algo simple para hoy.

Expected agent behavior:

- calls `generateDailyPlan`;
- returns 3-5 actions;
- includes duration and rationale;
- does not assign fixed clock times;
- does not mention points.

## Scenario 3 - low energy check-in

Prompt:

> Estoy cansado y con poco tiempo.

Expected agent behavior:

- calls `logCheckIn`;
- detects fatigue or replan intent;
- adapts pending actions to lower-friction steps.

## Scenario 4 - complete an action

Prompt:

> Complete la primera accion.

Expected agent behavior:

- calls `completePlanItem`;
- records the completion;
- reports progress and unlocked conscious permissions.

## Scenario 5 - use a permission

Prompt:

> Quiero usar mi permiso de gaming.

Expected agent behavior:

- calls `redeemReward`;
- confirms if the unlock rule is satisfied;
- otherwise explains the readable rule still missing.

## Demo close

Message:

HabitQuest is not another tracker. It is a small coach for the moment when you need a realistic next step.
