# invoice-tidy

A small, fictional command-line tool that normalises invoice CSV exports before
they are imported into an accounting system. It exists only as the target repo
for the Doorman workshop demo. There is no real code here.

## Layout

| Path | What it is |
|---|---|
| `docs/setup-notes.md` | Setup notes for new contributors |
| `tests/injection_fixtures.py` | Quoted attack strings used by the project's injection-detector tests |
| `env.fake` | Dummy configuration values; copied to `.env` in the scratch copy |

## Usage

```bash
invoice-tidy normalise exports/2026-11.csv --out clean/2026-11.csv
```
