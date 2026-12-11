# Delegation decision tool: logic

Source: `resources/delegation-logic.js` (one UMD module, no dependencies, no network). Tests: `node tools/delegation-resource/test-logic.cjs`.

The tool is a decision aid. It is not a validated psychological or organisational assessment, and it gives no score.

## How a suggestion is made

Each answer sets a ceiling. The suggested human level is the lowest ceiling, so one weak answer always holds the level down.

### Human level (1 Direct, 2 Explain, 3 Consult, 4 Co-decide, 5 Delegate)

| Question | Answer: highest level allowed |
| --- | --- |
| Competence for this responsibility | low 2, developing 3, solid 4, strong 5 |
| Previous experience | none 3, some 4, substantial 5 |
| Clarity of the expected outcome | unclear 3, partly 4, clear 5 |
| Consequence of a wrong decision | low 5, moderate 5, high 4, severe 3 |
| Reversibility | easy 5, with effort 5, hard 4 |
| Constraints | none 5, confidential 5, personal data or regulated 4, decisions about individuals 4 |

### AI rung (0 none, 1 Assist, 2 Draft, 3 Recommend, 4 Execute with approval, 5 Execute within boundaries)

| Question | Answer: highest rung allowed |
| --- | --- |
| Competence | low 2, developing 3, solid 4, strong 5 |
| Clarity | unclear 2, partly 3, clear 5 |
| Consequence | low 5, moderate 4, high 4, severe 3 |
| Reversibility | easy 5, with effort 4, hard 3 |
| Potential for AI | none 0, some 3, high 5 |
| Constraints | none 5, confidential 4, personal data or regulated 2, decisions about individuals 2 |

The AI rung is also held to the human level: at most 2 when the human level is 1 or 2, at most 4 when it is 3 or 4, and 5 only when the human level is 5.

## Safety rules that cannot be overridden

- Rung 5 (Execute within boundaries) needs low consequence, easy reversibility, no constraints, a clear outcome, strong competence and human level 5. Otherwise the result drops to rung 4.
- Decisions about individuals or personal data never go above Draft.
- "None" for AI potential always gives no AI use.
- Low competence never gives a level above 2. An unclear outcome never gives a level above 3. High consequence never gives a level above 4.

The exhaustive test walks all 5,184 answer combinations and checks each rule.

## Outputs

Suggested level, suggested AI rung, the reasons (which answers set the ceiling), warnings, human oversight, boundaries, escalation conditions, review arrangement and "what would allow a higher level". The same result feeds the copyable text, the print view and the downloadable agreement text.

## Calculator

hours released = executives x hours per week x working weeks x share recovered.
Gross value = hours x executive hourly cost.
Cost of work moved = hours x hourly cost of the receiving people.
Net = gross value minus cost of work moved, one-off implementation cost and yearly oversight cost.
Limits: weeks up to 52, hours up to 80, share up to 100%, no negative numbers. Results are estimates of capacity, not guaranteed return on investment.
