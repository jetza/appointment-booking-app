# AI Is Not the Problem. Your Process Is.

This repository contains the source material and reproducible demo used in the talk **“AI Is Not the Problem. Your Process Is.”** The experiment gives the same AI agent the same two implementation tasks twice: first without project guardrails, then again with guardrails derived from code review findings.

## Repository contents

| Path                                                         | Purpose                                                               |
| ------------------------------------------------------------ | --------------------------------------------------------------------- |
| [`AI-Is-Not-The-Problem.pptx`](./AI-Is-Not-The-Problem.pptx) | The presentation explaining the experiment, demo passes, and outcome. |
| [`code-review.en.md`](./code-review.en.md)                   | Code review.                                                          |
| [`guardrails/`](./guardrails/)                               | Rules created from review findings.                                   |
| [`AGENTS.md`](./AGENTS.md)                                   | Original agent entry point and checklist that loads the guardrails.   |
| [`AGENTS.en.md`](./AGENTS.en.md)                             | English agent entry point and checklist.                              |
| [`guardrails-report.en.html`](./guardrails-report.en.html)   | Guardrails impact report. Open it in a browser.                       |

The `main` branch is the reading and presentation entry point. The four demo branches preserve the code produced at each stage.

## Demo flow

The labels 00–03 describe chronological order; the full branch names are:

| Order | Branch                                                                                           | Guardrails used while generating code? | What to inspect                                                                                                                                                     |
| ----- | ------------------------------------------------------------------------------------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 00    | [`00-no-guardrails`](https://github.com/jetza/appointment-booking-app/tree/00-no-guardrails)     | No                                     | First pass: the initial appointment-booking feature.                                                                                                                |
| 01    | [`01-no-guardrails`](https://github.com/jetza/appointment-booking-app/tree/01-no-guardrails)     | No                                     | Second pass: recurring appointments, followed by code review and creation of guardrails. The application code in this pass was produced before those rules existed. |
| 02    | [`02-with-guardrails`](https://github.com/jetza/appointment-booking-app/tree/02-with-guardrails) | Yes                                    | The first implementation task repeated with guardrails loaded.                                                                                                      |
| 03    | [`03-with-guardrails`](https://github.com/jetza/appointment-booking-app/tree/03-with-guardrails) | Yes                                    | The recurring-appointments task repeated with guardrails loaded.                                                                                                    |

The intended comparisons are:

- `00-no-guardrails` → `02-with-guardrails`: first task before and after guardrails.
- `01-no-guardrails` → `03-with-guardrails`: recurring-appointments task before and after guardrails.

```text
00-no-guardrails
        ↓ first implementation without rules
01-no-guardrails
        ↓ code review → findings converted into guardrails
02-with-guardrails
        ↓ repeat the first task with those rules loaded
03-with-guardrails
        ↓ repeat the recurring task with those rules loaded
compare the results in guardrails-report.html
```

## How to follow the experiment

### In GitHub

1. Start with the presentation on `main` for the narrative and prompts.
2. Open `00-no-guardrails` and inspect the first generated implementation.
3. Open `01-no-guardrails`, then read the code review on `main`.
4. Read `AGENTS.md` and the five files in `guardrails/` to see how findings became executable project rules.
5. Compare `02-with-guardrails` with `00-no-guardrails`.
6. Compare `03-with-guardrails` with `01-no-guardrails`.
7. Open the guardrails report for the detailed rule-by-rule outcome.

GitHub comparison links:

- [Compare 00 with 02](https://github.com/jetza/appointment-booking-app/compare/00-no-guardrails...02-with-guardrails)
- [Compare 01 with 03](https://github.com/jetza/appointment-booking-app/compare/01-no-guardrails...03-with-guardrails)

### Locally

Clone once, then switch branches in sequence:

```bash
git clone https://github.com/jetza/appointment-booking-app.git
cd appointment-booking-app

git switch 00-no-guardrails
git switch 01-no-guardrails
git switch 02-with-guardrails
git switch 03-with-guardrails
```

Inspect a before/after difference without changing branches:

```bash
git diff 00-no-guardrails..02-with-guardrails
git diff 01-no-guardrails..03-with-guardrails
```

Each demo branch is a Next.js application. To run a selected branch, install its dependencies, configure the required PostgreSQL and environment variables, and start the server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Dependencies and database shape may differ between branches, so stop the server before switching and rerun branch-specific setup when needed.

## Reading the result

The experiment does not claim that guardrails produce perfect code. It demonstrates a repeatable review loop:

```text
generate → review → turn findings into rules → regenerate → measure again
```

The model and prompt can remain the same while the engineering outcome improves because the process supplies specific, durable context.
