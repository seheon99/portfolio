## Agent skills

### Issue tracker
Issues live in GitHub Issues for seheon99/portfolio. See `docs/agents/issue-tracker.md`.

### Triage labels
The five default triage labels. See `docs/agents/triage-labels.md`.

### Domain docs
Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Content
The exhibition's content lives in the vault, `vault/`, a submodule of `seheon99/portfolio-obsidian-vault`. This repo holds features only: code and tests never name a Work, its order, its group or an Exhibit; they read them from the content. Fetch the vault before building or testing with `git submodule update --init vault`.
