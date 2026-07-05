# HabitQuest - Product Roadmap

## Current product judgment

HabitQuest currently works as a hackathon MVP: it demonstrates a conversational habit loop with authenticated persistence, AI tools, daily planning, completions, wallet and rewards.

As a consumer product, it is not finished yet. The biggest gap is not technical; it is product clarity. The current version proves that the loop can exist, but the next version should make the user value obvious in the first few seconds.

## What the current MVP solves

HabitQuest helps a user who wants to do something positive today but does not want to manually manage a rigid habit tracker.

The strongest current value proposition is:

> Talk to a coach, get a small realistic plan, complete actions, and see progress reflected in the dashboard.

That is useful for a demo because it shows the agent as the product, not as a decorative chatbot.

## What still feels weak

### 1. The product should start from a sharper moment

The current loop is broad: onboarding, planning, check-ins, completions and rewards.

The sharper emotional moment is:

> "I do not know what to do right now, but I want to make a better choice."

The next version should optimize for getting from that state to 3-5 useful actions in seconds.

### 2. Points can feel arbitrary

The current MVP uses points to unlock personal rewards. That is easy to understand technically, but it raises a product question:

> Why is one positive action worth more points than another?

For a more mature product, rewards could unlock through legible rules instead of raw points:

- complete 3 actions today;
- complete one action from a specific category;
- finish the daily plan;
- keep a lightweight streak.

This makes the reward feel like a conscious permission rule, not a fake economy.

### 3. The user should not have to browse too much

If the agent is the product, the user should not need to manage a large activity catalog manually.

The better pattern is:

- curated activity library in the backend;
- agent proposes a short menu;
- user can accept, swap, or ask for something easier.

### 4. Mobile needs a stronger default flow

For a public demo, mobile should focus on the plan first:

- today's plan visible immediately;
- coach prompt card for the next best action;
- chat available as the main interaction, but not blocking the plan view.

Desktop can keep a split layout between chat and dashboard.

## Recommended next product direction

The next iteration should move toward:

```text
Open app
  -> agent proposes 3-5 realistic actions
  -> user picks or asks for easier option
  -> app tracks completion
  -> reward unlocks through a readable rule
```

This keeps the original spirit but reduces friction.

## Product decision backlog

| Area | Current MVP | Stronger next version |
| --- | --- | --- |
| Primary moment | Habit planning loop | "I need clarity right now" |
| Activities | User-visible activities | Agent-curated short menu |
| Rewards | Points wallet | Rule-based unlocks |
| Onboarding | Conversational setup | Chat + quick chips |
| Daily ritual | User asks for plan | Plan generated on first open |
| Mobile UX | General responsive UI | Plan-first with chat access |

## Public demo recommendation

For the first Vercel demo, it is acceptable to publish the current MVP if it is framed clearly as a hackathon/product demo.

Before calling it a polished product, implement the next product direction above.
