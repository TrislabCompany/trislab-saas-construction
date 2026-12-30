# Constraints

What every change to this product has to stay within. This page only points to the rules and files that hold the
detail; where it disagrees with one of them, they are right.

## Security

- Sign-in, permissions, tokens and the backend-for-frontend: [`security.md`](../.claude/rules/security.md).
- Tenant isolation is on by default: [`database.md`](../.claude/rules/database.md). Who sees which site's and which
  customer's rows: [`row-level-security.md`](row-level-security.md).
- The repository is public: no secrets, customer names or prices.

## Privacy

- What is never logged: [`logging.md`](../.claude/rules/logging.md).
- Working-time and diary records are never deleted automatically, and the retention period is a setting of the country's
  rule pack, to be confirmed with a lawyer: [`brief.md`](brief.md).

## Cost

- What runs in production is sized in `platform.yaml`. A larger size is a decision of a person.

## Performance budgets

- No budget per endpoint is set. The dashboard's rules on performance:
  [`dashboard.md`](../.claude/rules/frontend/dashboard.md).

## Accessibility

- WCAG 2.1 AA at least; every field has a label, every error is tied to its field, and status is never shown by colour
  alone: [`design-system.md`](design-system.md#accessibility), [`brief.md`](brief.md).
- Every page is written for a phone first: [`design-system.md`](design-system.md).

## Supported versions

| What | Version | Set in |
| --- | --- | --- |
| .NET | 11 | `global.json`, `src/Directory.Build.props` |
| Trislab framework | 0.22.0 | `TrislabFrameworkVersion` in `src/Directory.Packages.props` |
| Node.js | 24 or newer | `clients/*/package.json` |
| React | 19 | `clients/*/package.json` |
| PostgreSQL | 17 | `docker-compose.yml` |
