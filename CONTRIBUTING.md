# Contributing

## Branches

| Branch | Purpose |
|--------|---------|
| `main` | Released, stable versions only. Every release is tagged. |
| `develop` | Day-to-day work. All commits land here. |

No feature branches for now. When `develop` is ready to release, merge it into `main` and tag it.

## Commit messages (Conventional Commits)

```
<type>(<optional scope>): <short summary in the imperative>
```

| Type | Use for |
|------|---------|
| `feat` | A new user-visible feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `style` | Visual/CSS changes with no logic change |
| `refactor` | Code change that is neither a fix nor a feature |
| `chore` | Tooling, dependencies, config |
| `content` | New or updated study notes synced into the site |

Examples: `feat(search): Ctrl-K full-text search`, `fix(toc): highlight the last section`, `content: add Day 5 notes`.

Keep commits small and focused, one idea each.

## Versioning (SemVer)

- `MAJOR.MINOR.PATCH`
- New phase of content or a new feature → bump **MINOR** (`0.2.0`)
- Fixes and small content corrections → bump **PATCH** (`0.1.1`)
- Update `CHANGELOG.md` and `package.json` `version` in the release commit.

## Release steps

```bash
git switch main
git merge --no-ff develop -m "chore(release): v0.1.0"
git tag -a v0.1.0 -m "v0.1.0"
git push origin main --follow-tags
git switch develop
git merge main
git push origin develop
```

## Before committing

```bash
npm run lint
npm run build
```

## Adding a new day of notes

1. Write the day folder next to this project (`Phase-N-*/Day-NN-*/`).
2. `npm run sync`
3. `npm run build` to check it renders.
4. Commit: `content: add Day NN <title>`.
