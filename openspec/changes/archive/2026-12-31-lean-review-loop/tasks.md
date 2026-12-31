# Tasks

## 1. Agents

- [x] 1.1 Add the reading reviewer agent, without an agent tool.
- [x] 1.2 Add the driving reviewer agent with the simulator and browser tools.

## 2. Skill

- [x] 2.1 `/review-loop`: name the new agents in Rounds, round 0 and Plan mode.
- [x] 2.2 `/review-loop`: from round 2 ask only the reviewers with something left to check, and make "clean" fit that.
- [x] 2.3 `/review-loop`: go through every line, remove what is repeated or unused, and have a reviewer compare old and new for lost rules.

## 3. Proof

- [x] 3.1 Repeat three earlier code reviews without the nested reviewer and compare the findings; keep the nested reviewer if any major one is missed.
- [x] 3.2 Run prettier over the touched paths and `npm run issues:gate -- lean-review-loop`.

## Discovered

- [ ] [later] #1956 Agent files load only in a session that starts after they are there. In the first such session: verify that both agents start, that `drive-reviewer` can call the simulator tool, and note both start sizes on #1953.
