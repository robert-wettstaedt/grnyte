# Proposal

## Why

Before a native screen changes, the owner asks again and again how other apps solve the same problem and what good UX is.
Only Apple's and Material's guidelines are a rule today. What past searches found is spread over issues.

## What Changes

- A new skill, `ux-research`: first Apple's guidelines, Material 3 and Nielsen Norman Group, then how well-known apps
  solve the problem. Dark patterns are ruled out, and the proposal compares two or three patterns.
- It takes over "Guidelines first" from `apps/native/AGENTS.md`, where "Research first" now points to it.
- `findings.md` beside it keeps what past research found, with its sources, by topic.
- Other apps are opened on a device when the owner asks how they do it. An agent that researches by itself only suggests
  it. `grnyte-verify-native` and `start-issue` name this third use of the phone.

## Non-goals

- A public skill, an MCP server or a paid service.
- A change to any screen, to a decision already made, or to "Look first".
- Product code: none is touched, and nothing is client-breaking.

## Capabilities

### New Capabilities

- none (instructions for agents only).

## Impact

One new skill of two files, its link under `.claude/skills/`, one rule in `apps/native/AGENTS.md` and a line in two
skills. An agent's sandbox may not write under `.claude/skills/`, so the owner creates the link.
