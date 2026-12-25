# Construction

Quotes, sites, working hours and invoices for small building firms.

Construction is a multi-tenant product for building firms. A tenant is one firm, with its users, price list, clients, projects and quotes. It starts with the quote: the firm keeps a price list, uploads the bill of quantities an investor sent, and sends a priced quote as a PDF. The same project then carries on to working hours, the site diary, invoices and scheduling. Slovenia comes first. Construction is a working name. What it does is described in [docs/product/README.md](docs/product/README.md); the build brief is [docs/brief.md](docs/brief.md).

It is a multi-tenant SaaS product on the packages of [`tl-framework`](https://github.com/TrislabCompany/tl-framework): a .NET 11 API, a migrator, an Aspire AppHost and two React apps (`clients/admin` for the product admin, `clients/dashboard` for the tenant), in English and Slovenian. The building blocks, the modules and the React UI are packages at one version, `TrislabFrameworkVersion` in `src/Directory.Packages.props`.

## Run it

You need Docker, the .NET SDK in `global.json` and Node 24, and a token with `read:packages`, because the Trislab packages are on GitHub Packages:

```sh
export PACKAGES_TOKEN=<a personal token with read:packages>
npm --prefix clients/admin install
npm --prefix clients/dashboard install
dotnet run --project src/Host/App.AppHost
```

The dashboard runs on <http://localhost:20200> and the admin console on <http://localhost:20201> (the product's port block, `ports.json`). [docs/getting-started.md](docs/getting-started.md) has the details: Docker Compose, the demo accounts, the tests.

## Documents

| Document | What |
| --- | --- |
| [docs/getting-started.md](docs/getting-started.md) | Run it, sign in, test it |
| [docs/architecture.md](docs/architecture.md) | How the host is built |
| [docs/modules.md](docs/modules.md) | The modules, adding and deleting one |
| [docs/packages.md](docs/packages.md) | How the framework packages are used here |
| [docs/theme.md](docs/theme.md) | The look of the front ends and the one file that restyles the product |
| [docs/design-system.md](docs/design-system.md) | The design system: signs, tokens, parts, languages, a tenant's look, the installed app |
| [docs/prototypes.md](docs/prototypes.md) | The UI prototypes: the design on example data, before the real screens |
| [docs/configuration.md](docs/configuration.md) | The settings of the API |
| [docs/local-ports.md](docs/local-ports.md) | Many products side by side: port blocks, the database, a shared Postgres |
| [docs/deployment.md](docs/deployment.md) | Images, migrations, deploy and release |
| [docs/upgrading/README.md](docs/upgrading/README.md) | Taking a new release of the template this repository started from |
| [AGENTS.md](AGENTS.md) | The guide for coding agents |

The repository is public. Its code is proprietary ([LICENSE](LICENSE)).
