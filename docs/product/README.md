# Construction: what the product does

This page says what Construction does for its users. Every pull request that adds, changes or removes a feature, module, role, screen or rule updates it. The plan and the reasons are in [../brief.md](../brief.md).

**Status of the product:** set up as its own repository, with no construction feature built yet. Every feature below is `planned` until a pull request builds it and changes its status here.

## What Construction is

Construction is software for small building firms (2 to 49 people). A firm gets its own space (a tenant) with its users, price list, clients, projects and quotes. It starts with the quote: the firm uploads the bill of quantities (*popis del*) an investor sent, the product reads its lines and prices them from the firm's price list, and the firm checks the result and sends a quote as a PDF. The same project then carries on to the building site, working hours and invoices. Slovenia comes first; the Slovenian legal rules are kept apart in a rule pack, so other countries can be added.

The screens are in Slovenian and English. They work on a phone, on a building site, as well as on a computer in the office.

## Who uses it

| Role | What they do |
| --- | --- |
| Owner | Runs the firm's space: users and roles, firm data, price list, quotes, hours and invoices. |
| Estimator | Prepares quotes: uploads files, checks the read lines, prices and sends the quote. |
| Site lead | Runs a project on site: the site diary, the project's quotes and hours. |
| Worker | Records their own working hours from the phone and sees only their own hours and their projects. |
| Investor | The client who receives a quote. Needs no account: opens the quote from a signed link and accepts it, rejects it or asks for a change. |

Trislab staff, the product's admins, manage the firms (tenants) in a separate admin console.

## Built today

These come from the framework packages the repository is set up with. They are wired into the host and give the base the features below stand on. None of them is a construction feature yet.

| Part | What it gives |
| --- | --- |
| Sign-in, users and roles | Identity module: sign-in, users, roles and permissions. |
| Firms (tenants) | Multitenancy module: a space per firm, plans, and the product admin console. |
| Audit trail | Auditing module: who changed what. |
| Files | Uploads and downloads, with the avatar of a user. |
| Notifications | An in-app inbox for each user. |
| Webhooks | Outgoing events a firm can subscribe to. |
| Parties | A register of people and organisations, the base for clients and investors. |
| Invoice documents | Items, documents, numbering, PDF; the Slovenian rule pack is installed. |
| Plans and usage | Plans and usage limits per firm. |
| Translations | Texts that an admin changes without a release. |

The tenant app has Construction's own look and shell: its colours and type, a menu at the side or a bar at the bottom of a phone, text size and contrast for reading outdoors, and a firm's own name, logo, colour, font and corners. It can be installed on the home screen; push notifications are not built.

## Features

All planned. Priority P0 is the first version; P1 and P2 come later.

### First version (P0)

| Feature | What the user gets | Status |
| --- | --- | --- |
| Price list | Materials and services with name, unit, price without VAT, VAT rate, category and a code the system gives once. Filled from Excel, CSV, text PDF or old offers, with a preview and rejected rows. Rows that do not add up are flagged. A known item is recognised under a different wording. A changed price needs a yes, and earlier prices are kept. | planned |
| Quote | Sections and lines, totals without VAT, VAT per rate, total with VAT, discount, validity and notes. The firm's logo and data are entered once. Numbered per year (`2027-0001`); a new version adds a suffix (`/2`). Valid 30 days by default. A sent quote keeps its prices when the price list changes. Statuses: draft, sent, viewed, accepted, rejected, change requested, expired. | planned |
| Quote as PDF and e-mail | The quote is sent as a PDF by e-mail. The firm is told when the investor answers. | planned |
| Clients and projects | A client (person or company, tax number, address) and a project (the building, its address, the investor, the site). | planned |
| Users and roles | Owner, estimator, site lead and worker; a worker sees only their own hours and projects. | planned |
| Quote from an uploaded file | Excel, PDF, scan, photo or drawing is stored with the project. The bill of quantities is found in a larger document, its lines are read by AI and OCR, and each gets a proposed price-list item. A line the AI is unsure of, or without a match, is marked and must be reviewed before the quote can be sent. A quantity missing from a drawing is asked. | planned |
| Quote as structured data | The quote in a documented, versioned format that the firm and the investor's link can download. | planned |
| Investor's link | The investor opens the quote without an account and accepts, rejects or asks for a change with a note. A change request makes a new version; earlier versions stay read-only. The link works until the validity date plus 30 days and can be withdrawn. | planned |
| Working hours | A worker records the start, end and breaks of a day on a project from the phone. A correction is logged with who and why. The owner sees hours per worker and project for a month and exports them (Excel, PDF). Each worker gets a monthly notice. Location is off unless the firm turns it on. | planned |
| Site diary | Every field of the prescribed form, written daily, locked when a day is signed. A correction is a new entry that keeps the old one legible. Export to HTML and PDF in the layout of the form, with signature fields for paper signing. | planned |

### Right after the first version

The MVP plan places these right after the first version and before production. The brief lists personal data export and erase under P2; where the two differ, the MVP plan is followed here.

| Feature | What the user gets | Status |
| --- | --- | --- |
| Installable app | The product installs on a phone like an app, with push notifications. | planned |
| Personal data export | A person's data can be exported and erased. | planned |

### Later (P1)

| Feature | What the user gets | Status |
| --- | --- | --- |
| Employee records | Job, employment, training, medical checks (only whether fit for work) and permits, with reminders. | planned |
| Schedule of one project | The phases and tasks of one project. | planned |
| Book of measured quantities | Measured quantities of a project. | planned |
| Invoicing | Advance, interim (by phase or by measured quantities) and final invoices. | planned |
| Planning board and subcontractors | Scheduling across all projects, with subcontractors. | planned |
| Fleet and tools | Vehicles and tools of the firm. | planned |
| Owner's dashboard | An overview for the owner. | planned |
| Quote versions compared | Variants of a quote side by side. | planned |
| Handover | Punch list and a signed handover record. | planned |
| Announcements | Messages to the team with read confirmation, and chat. | planned |
| Events to webhooks | The firm's events delivered to its own systems. | planned |

### Could (P2)

All planned, none promised: dictation on site, Croatian, cost against the quote, a window catalogue, material orders to merchants, a client pipeline, the firm's own fields and code lists, travel orders, a draft invoice in finsimple, self-service sign-up, payments through a provider.

### Not planned

Maintenance after the handover, modules for large firms, and comparing quotes from different firms (that is another product).
