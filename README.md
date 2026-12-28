# ERDrill

Practice database design by writing ER diagrams as code. ERDrill gives you a short scenario and a target scope; you write the tables and relationships in a small text syntax, watch the diagram redraw as you type, and check your answer against one valid solution.

No build step, no backend, no network access required: open `index.html` and start practicing.

## Features

- **28 questions** across three levels: 8 easy, 10 medium, 10 hard.
- **Text-to-diagram editor** — tables, columns, `pk`/`fk`/`unique`/`null` markers, and `>`, `<`, `-`, `<>` relationship lines, rendered live as an SVG diagram.
- **Scoring with feedback** — 0–100% score with a 75% pass mark; missing entities, missing relationships, wrong cardinality, extra items, and tables without a primary key are listed separately.
- **Reference answer** — reveal one valid solution for any question.
- **Hints and autocomplete** — keyword suggestions (`Ctrl+Space`), bracket closing, and bracket matching.
- **Progress and drafts** — solved questions and per-question drafts are saved in `localStorage` under the key `erdojo`; nothing leaves the browser.
- **Light and dark themes** — follows the system preference (`prefers-color-scheme`).
- **Responsive layout** — from 1160px the brief rail and both the Schema and Diagram panels are visible side by side; between 900px and 1160px the brief rail stays and tabs switch between Schema and Diagram; narrower screens use Brief / Schema / Diagram tabs.
- **Works offline** — CodeMirror and the IBM Plex fonts are vendored in `vendor/`; the page makes no external requests.

## Running it

Open `index.html` in a modern browser (Chrome, Edge, Firefox, Safari).

If you prefer a local server:

```sh
python -m http.server 8000
# or
npx serve .
```

Then visit the printed URL.

## How to play

1. Pick a difficulty in the header (or stay on **All levels** for a mixed deck). Solved questions are dealt last.
2. Read the brief: the scenario, what to model, and the target scope.
3. Write your schema in the **Schema** editor. The **Diagram** panel updates as you type.
4. Press **Check** to score your answer. Passing (75% or more) marks the question solved and saves it in your browser.
5. Stuck or curious? **Show reference answer** draws one valid solution. **Reset question** clears your draft and solved status for the current question. **Next** deals another question from the deck.

### Relationship syntax

| Line | Meaning |
| --- | --- |
| `post > user` | Many-to-one: each post has one user; a user has many posts. |
| `user < post` | The same link read the other way. |
| `payment - booking` | One-to-one. |
| `post <> tag` | Many-to-many. |
| `post.user_id > user.id` | Column names are optional and do not change the meaning. |

A separate join table with exactly two `>` relationships and nothing else also counts as many-to-many. `//` starts a comment.

```
user {
  id int pk
  email string unique
}

post {
  id int pk
  user_id fk
  title string
}

post.user_id > user.id
```

### Scoring

A question passes at **75% or more**:

- 40% entity coverage
- 30% relationship coverage
- 20% correct cardinality
- 10% precision

Tables without a `pk` column are flagged as a reminder but do not affect the score. Plural table names are folded to singular (`posts` and `post` are the same entity), and join tables are recognized for many-to-many relationships.

### Editor shortcuts

- `Ctrl+Space` opens suggestions; `Enter` or `Tab` accepts one.
- `Tab` indents the selected lines.
- On tabbed layouts, `←` / `→` move between the tabs.

## Tests

Tests use only Node.js built-ins (Node 18 or newer). The browser tests drive `tests/harness.html` in headless Chrome, Edge, or Chromium with outbound network access blocked, so every run also checks that the app works offline. They are skipped automatically when no browser is found.

```sh
npm test            # unit + browser tests
npm run test:unit   # question bank, parser, matcher, scoring, drawing, static assets
npm run test:e2e    # layout, tabs, keyboard, check/reset/show/next, persistence, sanitization
```

Set `CHROME_PATH` to point at a specific browser binary.

## Project layout

```
index.html            App shell: header, brief, editor, diagram, feedback, syntax dialog
styles.css            Light/dark tokens and responsive layout
js/questions.js       Question bank with prompts, details and reference answers
js/diagram.js         Parser, matcher/scorer, reference generator and SVG renderer
js/app.js             UI wiring: deck, editor, tabs, output tray, persistence
vendor/codemirror/    CodeMirror 5.65.16 with hint, closebrackets and matchbrackets addons
vendor/fonts/         IBM Plex Sans and IBM Plex Mono web fonts
tests/unit.test.js    Zero-dependency unit tests
tests/e2e.test.js     Headless-browser test runner
tests/harness.html    Page harness that drives index.html in an iframe
```

`js/questions.js` exposes `{ level, title, prompt, details, ref }` per question; `js/diagram.js` is a plain script with top-level functions (no modules), so the two can be loaded together in a `vm` context for testing.

## Credits and licenses

- [CodeMirror](https://codemirror.net/) 5.65.16 — MIT, see `vendor/codemirror/LICENSE`.
- [IBM Plex](https://www.ibm.com/plex/) Sans and Mono — SIL Open Font License 1.1, see `vendor/fonts/LICENSE.txt`.
