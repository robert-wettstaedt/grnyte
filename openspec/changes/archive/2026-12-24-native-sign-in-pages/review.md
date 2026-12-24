# Review

Status: open. The cap of three rounds is reached and every finding is fixed; the fixes of round 3 (P24 to P28) had no
further review. Subtraction and test-first are part of the tasks: 4.6 and 4.8 delete what is replaced, and 2.2, 2.3, 4.1,
4.5 and 4.8 write their test first.

Round 3: snapshot `607fa999d`. One blocker (a wrong claim about the router), one major.

Round 2: snapshot `06f7ae978`. One blocker (a wrong comparison), two majors.

Round 1: snapshot `7181e18a3`. No blocker, no contradicted claim about existing code.

| #   | raised by         | file:line         | severity   | claim                                                                                 | status | reason                                                                     |
| --- | ----------------- | ----------------- | ---------- | ------------------------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------- |
| P1  | reader, grounding | design.md:108     | major      | buttons and terms line need a form and a plain version; push card forgotten           | fixed  | FormButton and ActionButton; TermsLine hosted; push card in 3.7 and Impact |
| P2  | reader, grounding | design.md:81      | major      | new modules overfill their folders                                                    | fixed  | folders named, move is task 2.1                                            |
| P3  | reader            | design.md:60      | major      | the language is missing from the context and the keys                                 | fixed  | decision 3                                                                 |
| P4  | reader, grounding | design.md:44      | major      | route test reads folder names and misses media/index, _sitemap, +not-found            | fixed  | decision 2, tasks 1.1 and 4.8                                              |
| P5  | reader, grounding | tasks.md:53       | major      | predictive back is off on purpose                                                     | fixed  | 5.2 checks the ordinary back                                               |
| P6  | reader, grounding | design.md:38      | apply-note | who keeps a link opened signed out                                                    | fixed  | non-goal naming #1276                                                      |
| P7  | reader            | design.md:42      | apply-note | navigation in the same tick as the state                                              | fixed  | decision 4, tried in 1.1                                                   |
| P8  | reader            | design.md:100     | apply-note | the eye may count as leaving the field                                                | fixed  | decision 6, task 3.4                                                       |
| P9  | reader, grounding | design.md:104     | major      | no message for missing digits                                                         | fixed  | reuses auth_codeLength8                                                    |
| P10 | reader            | tasks.md:46       | apply-note | stale lines in apps/native/AGENTS.md                                                  | fixed  | task 4.9                                                                   |
| P11 | reader            | design.md:81      | apply-note | blank() and useSubmit left open                                                       | fixed  | decision 6, task 4.6                                                       |
| P12 | grounding         | spec.md:48        | major      | links can open sign in while the spec forbids it                                      | fixed  | requirement narrowed to pages that need an earlier step                    |
| P13 | grounding         | design.md:41      | major      | redirectTo in AppStack would move a signed-in reader                                  | fixed  | no redirectTo there                                                        |
| P14 | grounding         | tasks.md          | major      | order, size, checks and marks of the tasks                                            | fixed  | tasks rewritten                                                            |
| P15 | grounding         | spec.md:9         | major      | back without a question contradicts back-navigation                                   | fixed  | exemption stated, delta edited in 4.9                                      |
| P16 | reader, grounding | design.md:86      | blocker    | `useLeaveGuard` does not wait for a render as claimed (reopens P7)                    | fixed  | comparison gone, mechanism named in decision 4                             |
| P17 | reader            | design.md:62      | major      | flow state survives the system's back, so the new password page stays open to a link  | fixed  | cleared when the route is removed, decision 3, checked in 4.8              |
| P18 | grounding         | tasks.md 4.7      | major      | its check needs 4.8                                                                   | fixed  | check moved to 4.8                                                         |
| P19 | reader, grounding | design.md:123     | apply-note | props and `Host` of the two button parts                                              | fixed  | decision 6                                                                 |
| P20 | reader, grounding | tasks.md 2.1, 4.6 | apply-note | tests that name moved or deleted code                                                 | fixed  | named in the tasks                                                         |
| P21 | reader            | tasks.md 4.2      | apply-note | pages do not draw between 4.2 and 4.5, no dialog before the host                      | fixed  | said in 4.2                                                                |
| P22 | reader            | tasks.md 4.8      | apply-note | no file named for the signed-out root stack                                           | fixed  | `SignedOutStack.tsx`                                                       |
| P23 | grounding         | design.md:184     | apply-note | wrong task number                                                                     | fixed  | 3.4                                                                        |
| P24 | grounding         | design.md:91      | blocker    | the router does not drop a navigation in the same handler; it queues it (reopens P16) | fixed  | simpler: same handler, effect only as fallback                             |
| P25 | reader            | design.md:90      | major      | back during a reset request lets a late answer open the code elsewhere                | fixed  | hold covers every step call, requirement widened                           |
| P26 | reader, grounding | tasks.md 3.7      | apply-note | narrowing the props early breaks the type check                                       | fixed  | narrowed in 4.6                                                            |
| P27 | reader, grounding | tasks.md 4.8      | apply-note | the route list cannot be read by a Node test                                          | fixed  | `routes.ts`                                                                |
| P28 | reader, grounding | design.md:73      | apply-note | a contested reset code would clear its own note                                       | fixed  | existing page is kept                                                      |

Decided by the project owner after the review: the action below the fields, failures without a field as a dialog, the
segmented button for the grade scale on Android, the logo on the welcome page only, and a profile step that cannot be
skipped by reopening the app (task 4.10).
