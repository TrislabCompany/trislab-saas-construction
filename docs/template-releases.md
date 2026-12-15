# Template releases

For the template's maintainers. This page is `template-only`: product repositories never get it. How a product repository takes a release is in [upgrading/README.md](upgrading/README.md).

## Ownership of every path

`template-manifest.yaml` gives every path of the template one ownership: `platform`, `shared`, `product`, `template-only` or `sample`. The first rule whose pattern matches a path wins; `*` matches within one folder, `**` across folders. Its `skills` list names the template's skills and their ownership, and each skill's front matter repeats it (`metadata.owner: template-saas`, `metadata.ownership`).

`pwsh scripts/check-template-manifest.ps1` runs in `ci / ci`, so it fails when:

- a file matches no rule;
- a folder in `.agents/skills/` isn't listed under `skills`, or a listed skill has no `SKILL.md`;
- a skill's front matter doesn't match its ownership, or its path has another ownership;
- a skill has no pointer `.claude/skills/<name>/SKILL.md` with the same front matter and ownership, or a pointer has no skill;
- the template block of `AGENTS.md` doesn't list exactly the `platform` and `shared` skills.

In a product repository there is no manifest, and the check passes at once.

When you add a file, give it a rule first. Choose by who changes it after the repository is created:

- `platform`: the platform team, and the product must take every change as it is;
- `shared`: a starting point the product team may adapt;
- `product`: the product's own from the first day. The samples in `src/Samples/` are `product`: `init-repo-setup` removes the ones a product does not keep, and one it keeps is the product's;
- `template-only`: about maintaining the template, or only needed to make a repository from it;
- `sample`: sample content that `init-repo-setup` always deletes and an update never copies. None today.

The rules of `template-only` and `sample` come first in `template-manifest.yaml`, because the first matching rule wins. `scripts/init-repo-setup.ps1` finds the paths to delete by these classes and has no list of its own.

## The init script

`pwsh scripts/init-repo-setup.ps1 -Name <name> -Description <line> -Keep <modules> -PortBlock <n>` turns a new copy of the template into a product ([init-repo-setup skill](../.agents/skills/init-repo-setup/SKILL.md)). A change to the template must keep it working:

- A line, a block or a file that belongs to a removable module (SubscriptionsUsage, Files, Notifications, Webhooks, Catalog, Tickets, Chat) carries the tag `[module:<Name>]`, or sits between `[module:<Name>:begin]` and `[module:<Name>:end]`, in a comment of the language of its file. Without the tag, removing the module leaves a broken build.
- A new module that a product may leave out: add it to the table at the top of the script (its kind and what it needs), tag its lines, and for a sample list the files it owns outside `src/Samples/<Name>`.
- A new path that only makes sense in the template: give it the class `template-only` before the broad rules.
- Check it before a release: run the script on a copy with `-Keep none` and with everything kept, then build both (`dotnet build src/App.slnx`, `npm run build` in each client) and run `bash scripts/smoke-test.sh`.

## Changing the template

Every change is a PR to `main`, and `ci / ci` must pass. `update-from-template`, `scripts/update-from-template.mjs` (with its tests) and `docs/upgrading/README.md` have the same process in all three templates, apart from `metadata.owner` and the examples of the ownership table: change them in all three together. The `release` skill and `docs/deployment.md` describe how a product built from this template is deployed and released.

A framework release does not change the template by itself. Renovate raises `TrislabFrameworkVersion` in a pull request here; once `ci / ci` and the sandbox deploy pass on it, the framework release has passed its gate, and the next template release pins it.

## Releasing

The template is released in its own repository, `tl-product-saas`, never from here. This repository releases with `vX.Y.Z` tags (`release` skill). The table below lists the template's releases.

## Releases

| Version | Breaking | Requires | Notes |
| --- | --- | --- | --- |
| `v0.1.0` | yes (first release) | `app-workflows >= v0.2.0`; framework `0.2.0`; read access of this repository to the framework's packages | [template-v0.1.0.md](upgrading/template-v0.1.0.md) |
| `v0.2.0` | yes | `app-workflows >= v0.7.0`; framework `0.21.0`; .NET 11.0.1; a block of local ports | [template-v0.2.0.md](upgrading/template-v0.2.0.md) |
