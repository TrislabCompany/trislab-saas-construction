#!/usr/bin/env node
// Shows what a React app is made of: module > feature > pages > files, and where each comes from (the framework's
// packages, the template, a template file the app replaces, or the app's own code), so that products can be compared
// and code that could be shared found.
//
//   node scripts/client-overview.mjs generate --app clients/<app> [--template <checkout>] [--out artifacts/overview]
//   node scripts/client-overview.mjs compare <a.json> <b.json> ... [--out artifacts/overview]
//
// `generate` writes <name>.json (the same shape for every product) and <name>.html. It reads the app's menu
// (src/components/layout/nav-data.ts) and routes (src/routes.tsx) and follows the imports, with the TypeScript compiler
// of the app's node_modules (npm ci first). An app laid over another one says so in the `@/*` paths of
// tsconfig.app.json. `--template` names a checkout of the template repository, to mark the files changed since the
// release in .template-version. <app>/overview.tags.json, if there, maps a feature to a capability id.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCOPE = '@trislabcompany/';
const NAV = 'components/layout/nav-data.ts';
const ROUTES = 'routes.tsx';

const posix = (path) => path.split(sep).join('/');
const read = (path) => readFileSync(path, 'utf8');
const json = (path) => JSON.parse(read(path));
const unique = (list) => [...new Set(list)].sort();

function isFile(path) {
  return existsSync(path) && statSync(path).isFile();
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

function typescriptOf(app) {
  try {
    return createRequire(join(app, 'package.json'))('typescript');
  } catch {
    throw new Error(`No TypeScript in ${app}: run npm ci there first.`);
  }
}

/** The folders `@/` points at: the app's src, then the app it is laid over, if any. */
function sourceRoots(app) {
  const config = join(app, 'tsconfig.app.json');
  const text = existsSync(config) ? read(config) : '';
  const paths = /"@\/\*"\s*:\s*\[([^\]]*)\]/.exec(text)?.[1] ?? '"./src/*"';
  return [...paths.matchAll(/"([^"]+)\/\*"/g)].map((m) => resolve(app, m[1]));
}

function createProject(app, ts) {
  const roots = sourceRoots(app);
  const [own, base] = roots;
  const parsed = new Map();

  const sourceOf = (file) => {
    let source = parsed.get(file);
    if (!source) {
      const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
      source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, kind);
      parsed.set(file, source);
    }
    return source;
  };

  const probe = (path) =>
    [path, `${path}.ts`, `${path}.tsx`, join(path, 'index.ts'), join(path, 'index.tsx')].find(
      (p) => /\.tsx?$/.test(p) && isFile(p),
    );

  /** A file of the base app that the app also has is replaced by the app's (the overlay's rule). */
  const shadow = (file) => {
    if (!base || !file?.startsWith(base + sep)) return file;
    const mine = join(own, file.slice(base.length));
    return isFile(mine) ? mine : file;
  };

  const resolveSource = (specifier, importer) => {
    if (specifier.startsWith('@/')) {
      for (const root of roots) {
        const found = probe(join(root, specifier.slice(2)));
        if (found) return shadow(found);
      }
      return undefined;
    }
    if (!specifier.startsWith('.')) return undefined;
    return shadow(probe(resolve(dirname(importer), specifier)));
  };

  /** What a file imports: files of the app (static or dynamic) and names taken from the framework's packages. */
  const imports = (file) => {
    const found = { files: [], lazy: [], framework: [] };
    const add = (specifier, names, list) => {
      if (specifier.startsWith(SCOPE)) {
        const pkg = specifier.split('/').slice(0, 2).join('/');
        for (const name of names) found.framework.push({ package: pkg, name });
        return;
      }
      const target = resolveSource(specifier, file);
      if (target) list.push(target);
    };
    const visit = (node) => {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
        const bindings = ts.isImportDeclaration(node) ? node.importClause?.namedBindings : node.exportClause;
        // A type is not a component taken from the framework.
        const typesOnly = node.importClause?.isTypeOnly || node.isTypeOnly;
        const names = typesOnly ? [] : (bindings?.elements?.filter((e) => !e.isTypeOnly).map((e) => (e.propertyName ?? e.name).text) ?? []);
        add(node.moduleSpecifier.text, names, found.files);
      } else if (
        ts.isCallExpression(node) &&
        node.expression.kind === ts.SyntaxKind.ImportKeyword &&
        ts.isStringLiteralLike(node.arguments[0])
      ) {
        add(node.arguments[0].text, [], found.lazy);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceOf(file));
    return found;
  };

  const exportsOf = (file) => {
    const names = [];
    for (const statement of sourceOf(file).statements) {
      if (ts.isExportDeclaration(statement) && !statement.moduleSpecifier) {
        names.push(...(statement.exportClause?.elements?.map((e) => e.name.text) ?? []));
      }
      if (!statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
      if (statement.name) names.push(statement.name.text);
      for (const d of statement.declarationList?.declarations ?? []) names.push(d.name.getText());
    }
    return names;
  };

  return { app, own, base, roots, sourceOf, resolveSource, imports, exportsOf };
}

const unwrap = (ts, node) => {
  while (node && (ts.isAsExpression(node) || ts.isSatisfiesExpression?.(node) || ts.isParenthesizedExpression(node))) {
    node = node.expression;
  }
  return node;
};

const propertyOf = (ts, object, name) =>
  object.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === name)?.initializer;

const stringOf = (ts, node) => (node && ts.isStringLiteralLike(node) ? node.text : undefined);

function each(ts, node, action) {
  action(node);
  ts.forEachChild(node, (child) => each(ts, child, action));
}

/** The menu: sections with their items, and items outside a section under an empty id. */
export function readNav(project, ts) {
  const file = project.resolveSource(`@/${NAV}`, project.own);
  if (!file) return [];
  const sections = [];
  const loose = { id: '', items: [] };
  const inSection = new Set();
  const itemOf = (node) => {
    const to = stringOf(ts, propertyOf(ts, node, 'to'));
    if (!to) return undefined;
    return {
      to,
      labelKey: stringOf(ts, propertyOf(ts, node, 'labelKey')),
      planned: propertyOf(ts, node, 'planned')?.kind === ts.SyntaxKind.TrueKeyword,
    };
  };
  each(ts, project.sourceOf(file), (node) => {
    if (!ts.isObjectLiteralExpression(node)) return;
    const id = stringOf(ts, propertyOf(ts, node, 'id'));
    const items = unwrap(ts, propertyOf(ts, node, 'items'));
    if (id && items && ts.isArrayLiteralExpression(items)) {
      const objects = items.elements.filter((e) => ts.isObjectLiteralExpression(e));
      objects.forEach((o) => inSection.add(o));
      sections.push({ id, items: objects.map(itemOf).filter(Boolean) });
    } else if (!inSection.has(node)) {
      const item = itemOf(node);
      if (item && !loose.items.some((i) => i.to === item.to)) loose.items.push(item);
    }
  });
  return [...(loose.items.length ? [loose] : []), ...sections];
}

/** The values a `.map` or `.flatMap` around `node` gives to the names in a route's template path. */
function expansions(ts, node, constants) {
  for (let current = node.parent; current; current = current.parent) {
    if (!ts.isCallExpression(current) || !ts.isPropertyAccessExpression(current.expression)) continue;
    if (!['map', 'flatMap'].includes(current.expression.name.text)) continue;
    const list = constants.get(current.expression.expression.getText());
    const parameter = current.arguments[0]?.parameters?.[0]?.name;
    if (!list || !parameter) continue;
    return list.map((element) => {
      const values = new Map();
      if (ts.isIdentifier(parameter)) values.set(parameter.text, stringOf(ts, element));
      else if (ts.isObjectLiteralExpression(element)) {
        for (const binding of parameter.elements) {
          const key = (binding.propertyName ?? binding.name).getText();
          values.set(binding.name.getText(), stringOf(ts, propertyOf(ts, element, key)));
        }
      }
      return values;
    });
  }
  return [];
}

/** Every address of the app with the pages it draws: files of the app, or pages of a framework module. */
export function readRoutes(project, ts) {
  const file = project.resolveSource(`@/${ROUTES}`, project.own);
  if (!file) return [];
  const source = project.sourceOf(file);
  const pages = new Map();
  const constants = new Map();

  each(ts, source, (node) => {
    if (!ts.isVariableDeclaration(node) || !node.initializer || !ts.isIdentifier(node.name)) return;
    const value = unwrap(ts, node.initializer);
    if (ts.isArrayLiteralExpression(value)) constants.set(node.name.text, [...value.elements]);
    if (!ts.isCallExpression(value)) return;
    const callee = value.expression.getText();
    if (callee === 'identityPage') {
      const id = stringOf(ts, value.arguments[0]);
      pages.set(node.name.text, { framework: `${SCOPE}module-identity`, name: id });
    } else if (callee === 'lazy' || callee === 'lazyNamed') {
      each(ts, value, (child) => {
        if (ts.isCallExpression(child) && child.expression.kind === ts.SyntaxKind.ImportKeyword) {
          const target = project.resolveSource(child.arguments[0].text, file);
          if (target) pages.set(node.name.text, { file: target });
        }
      });
    }
  });

  const pagesIn = (node) => {
    const used = [];
    each(ts, node, (child) => {
      if (ts.isJsxSelfClosingElement(child) || ts.isJsxOpeningElement(child)) {
        const page = pages.get(child.tagName.getText());
        if (page) used.push(page);
      }
    });
    return used;
  };

  const pathsOf = (node) => {
    if (ts.isStringLiteralLike(node)) return [node.text];
    if (!ts.isTemplateExpression(node)) return [];
    return expansions(ts, node, constants).map(
      (values) =>
        node.head.text +
        node.templateSpans.map((span) => values.get(span.expression.getText()) + span.literal.text).join(''),
    );
  };

  const routes = [];
  const visit = (node, prefix) => {
    if (ts.isObjectLiteralExpression(node)) {
      const path = propertyOf(ts, node, 'path');
      const element = propertyOf(ts, node, 'element');
      const children = propertyOf(ts, node, 'children');
      const paths = path ? pathsOf(path) : [];
      const full = paths.map((p) => `/${[prefix, p].join('/')}`.replace(/\/+/g, '/').replace(/(.)\/$/, '$1'));
      if (element) {
        const used = pagesIn(element);
        for (const address of full) if (used.length) routes.push({ path: address, pages: used });
      }
      if (children) visit(children, full[0]?.slice(1) ?? prefix);
      if (path || element || children) return;
    }
    ts.forEachChild(node, (child) => visit(child, prefix));
  };
  visit(source, '');
  return routes;
}

/** The names framework packages export, to see which own components have the same name. */
function frameworkExports(project, ts) {
  const names = new Set();
  const types = join(project.app, 'node_modules', SCOPE, 'framework-ui', 'dist', 'index.d.ts');
  if (!existsSync(types)) return undefined;
  const program = ts.createProgram([types], { skipLibCheck: true, noEmit: true });
  const checker = program.getTypeChecker();
  const module = checker.getSymbolAtLocation(program.getSourceFile(types));
  for (const symbol of checker.getExportsOfModule(module)) names.add(symbol.name);
  return names;
}

/** `same`, `changed` or `added` (the template has no such file), or undefined when there is no template to ask. */
function templateStates(app, template) {
  if (!template) return { state: () => undefined, ref: undefined };
  const root = execFileSync('git', ['-C', app, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const version = read(join(root, '.template-version'));
  const name = /^template:\s*(\S+)/m.exec(version)?.[1];
  const release = /^version:\s*(\S+)/m.exec(version)?.[1];
  const ref = `${name}/${release}`;
  const git = (...args) =>
    execFileSync('git', ['-C', template, ...args], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
  try {
    git('rev-parse', '--verify', `${ref}^{commit}`);
  } catch {
    throw new Error(`${template} has no tag ${ref}: fetch the template's tags there.`);
  }
  const state = (file) => {
    const path = posix(relative(root, file));
    let released;
    try {
      released = git('show', `${ref}:${path}`).toString('utf8');
    } catch {
      return 'added';
    }
    return released === read(file) ? 'same' : 'changed';
  };
  return { state, ref };
}

/** What the start of the app sets up: a page that imports one of these does not own what it pulls in. */
const APP_FILES = /[\\/]src[\\/](main\.tsx|routes\.tsx|i18n\.ts)$/;

/**
 * The files reached from `start`, without the ones `skip` matches. Dynamic imports are followed too, except those of
 * the routes (the pages).
 */
function closure(project, start, skip) {
  const seen = new Set();
  const queue = [...start];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file) || skip?.test(file)) continue;
    seen.add(file);
    const { files, lazy } = project.imports(file);
    queue.push(...files, ...(file.endsWith(`${sep}${ROUTES}`) ? [] : lazy));
  }
  return [...seen];
}

export function generate({ app, template, ts = typescriptOf(resolve(app)) }) {
  const appDir = resolve(app);
  const project = createProject(appDir, ts);
  const { own, base, imports } = project;
  const manifest = json(join(appDir, 'package.json'));
  const tagsFile = join(appDir, 'overview.tags.json');
  const tags = existsSync(tagsFile) ? json(tagsFile) : {};
  const exported = frameworkExports(project, ts);
  const templates = templateStates(appDir, template);
  const repository = resolve(appDir, '..', '..');

  const labelFile = ['locales', 'en-US', 'common.json'].join('/');
  const labels = Object.assign(
    {},
    ...[...project.roots].reverse().map((r) => (isFile(join(r, labelFile)) ? json(join(r, labelFile)) : {})),
  );
  const label = (key, fallback) => {
    // Catalogs have flat keys ("nav.users") or nested ones.
    const text = labels[key] ?? key?.split('.').reduce((o, k) => o?.[k], labels);
    return typeof text === 'string' && !text.includes('{{') ? text : fallback;
  };

  const fileId = (file) => posix(relative(repository, file));
  const files = new Map();

  const originOf = (file) => {
    if (base && file.startsWith(base + sep)) return 'template';
    if (base && isFile(join(base, relative(own, file)))) return 'override';
    // An app with nothing laid over it is told apart by the template itself.
    const state = templates.state(file);
    return !base && state && state !== 'added' ? 'template' : 'own';
  };

  /** Nothing it imports, directly or not, is data or a page of the product. */
  const isGeneric = (file) =>
    closure(project, [file]).every((f) => !/[\\/]src[\\/](mocks|pages)[\\/]/.test(f));

  const describe = (file) => {
    const id = fileId(file);
    if (files.has(id)) return id;
    const origin = originOf(file);
    const content = read(file);
    const exports = project.exportsOf(file);
    const entry = {
      origin,
      lines: content.split('\n').length - (content.endsWith('\n') ? 1 : 0),
      kind: /[\\/]pages[\\/]/.test(file) ? 'page' : /[\\/]mocks[\\/]/.test(file) ? 'mock' : file.endsWith('x') ? 'component' : 'helper',
      exports,
      framework: imports(file).framework,
      hash: createHash('sha256').update(content.replace(/\s+/g, '')).digest('hex').slice(0, 16),
      usedBy: [],
    };
    if (origin === 'template') {
      // A dashboard file the template does not have is the product's own code, kept in the dashboard.
      const state = templates.state(file);
      if (state === 'added') entry.origin = 'own';
      else if (state) entry.changed = state === 'changed';
    }
    if (entry.origin === 'own' || entry.origin === 'override') {
      entry.generic = isGeneric(file);
      // Only a component can duplicate one of the framework's: a data type with the same word does not.
      entry.shadows = exported && entry.kind === 'component' ? exports.filter((name) => exported.has(name)) : undefined;
    }
    files.set(id, entry);
    return id;
  };

  const group = (starting, direct = [], skip = undefined) => {
    const reached = closure(project, starting, skip);
    const ids = unique(reached.map(describe));
    const used = new Map();
    for (const file of reached) {
      for (const { package: pkg, name } of imports(file).framework) used.set(`${pkg}:${name}`, { package: pkg, name });
    }
    return { files: ids, direct: unique(direct.map(describe)), framework: [...used.values()] };
  };

  const nav = readNav(project, ts);
  const routes = readRoutes(project, ts);
  const items = nav.flatMap((s) => s.items);
  const owner = (path) =>
    items.filter((i) => path === i.to || path.startsWith(`${i.to}/`)).sort((a, b) => b.to.length - a.to.length)[0];

  const feature = (id, name, ownRoutes, planned = false) => {
    const pages = ownRoutes.flatMap((r) => r.pages);
    const starts = unique(pages.filter((p) => p.file).map((p) => p.file));
    const direct = starts.flatMap((f) => [f, ...imports(f).files]).filter((f) => !APP_FILES.test(f));
    const result = group(starts, direct, APP_FILES);
    for (const page of pages.filter((p) => p.framework)) {
      if (!result.framework.some((f) => f.package === page.framework && f.name === `page:${page.name}`)) {
        result.framework.push({ package: page.framework, name: `page:${page.name}` });
      }
    }
    for (const file of result.files) files.get(file).usedBy.push(id);
    return { id, name, planned, capability: tags[id], routes: unique(ownRoutes.map((r) => r.path)), ...result };
  };

  const modules = nav.map((section) => ({
    id: section.id || 'top',
    features: section.items.map((item) =>
      // A planned item's own routes all draw the one "not built yet" page.
      feature(item.to, label(item.labelKey, item.to), item.planned ? [] : routes.filter((r) => owner(r.path) === item), item.planned),
    ),
  }));

  const rest = routes.filter((r) => !owner(r.path));
  const settings = rest.filter((r) => r.path.startsWith('/settings'));
  const other = rest.filter((r) => !r.path.startsWith('/settings'));
  const byAddress = (list) => list.map((r) => feature(r.path, r.path, [r]));
  if (settings.length) modules.push({ id: 'settings', features: byAddress(settings) });
  if (other.length) modules.push({ id: 'other pages', features: byAddress(other) });

  const entry = project.resolveSource('@/main', own);
  if (entry) {
    const shell = { id: 'shell', name: 'Shell and start of the app', planned: false, routes: [], ...group([entry]) };
    for (const file of shell.files) files.get(file).usedBy.push('shell');
    modules.push({ id: 'shell', features: [shell] });
  }

  const unreached = walk(own)
    .filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.d.ts') && !files.has(fileId(f)))
    .map(describe)
    .sort();

  for (const file of files.values()) file.usedBy = unique(file.usedBy);

  const packages = Object.fromEntries(
    Object.entries(manifest.dependencies ?? {}).filter(([name]) => name.startsWith(SCOPE)),
  );
  const untagged = modules
    .filter((m) => !['shell', 'other pages', 'settings', 'top'].includes(m.id))
    .flatMap((m) => m.features.filter((f) => !f.capability).map((f) => f.id));

  return {
    schema: 1,
    project: manifest.name,
    app: posix(relative(repository, appDir)),
    packages,
    templateRef: templates.ref ?? null,
    frameworkExportsKnown: Boolean(exported),
    modules,
    files: Object.fromEntries([...files].sort(([a], [b]) => a.localeCompare(b))),
    unreached,
    untagged,
  };
}

/** What two or more products have in common: the same capability, export name, file name or content. */
export function compare(reports) {
  const matches = new Map();
  const add = (by, key, project, where) => {
    const id = `${by}\u0000${key}`;
    const match = matches.get(id) ?? { by, key, projects: {} };
    (match.projects[project] ??= new Set()).add(where);
    matches.set(id, match);
  };

  for (const report of reports) {
    for (const module of report.modules) {
      for (const f of module.features) if (f.capability && !f.planned) add('capability', f.capability, report.project, f.id);
    }
    for (const [path, file] of Object.entries(report.files)) {
      // The template's unchanged files are shared already.
      if (file.origin === 'template' && !file.changed) continue;
      for (const name of file.exports) add('export', name, report.project, path);
      add('file', path.split('/').pop(), report.project, path);
      add('content', file.hash, report.project, path);
    }
  }

  return [...matches.values()]
    .filter((m) => Object.keys(m.projects).length > 1)
    .map((m) => ({
      by: m.by,
      key: m.key,
      verdict: Object.keys(m.projects).length > 2 ? 'report' : 'candidate',
      projects: Object.fromEntries(Object.entries(m.projects).map(([p, where]) => [p, [...where].sort()])),
    }))
    .sort((a, b) => a.by.localeCompare(b.by) || a.key.localeCompare(b.key));
}

function markdownOf(matches, reports) {
  const lines = [
    '# What the products have in common',
    '',
    `Compared: ${reports.map((r) => r.project).join(', ')}. Two products make a candidate, three or more are reported.`,
  ];
  const titles = { capability: 'Capability', content: 'Identical content', export: 'Export name', file: 'File name' };
  for (const [by, title] of Object.entries(titles)) {
    const found = matches.filter((m) => m.by === by);
    if (!found.length) continue;
    lines.push('', `## ${title}`, '', '| Match | Verdict | Where |', '| --- | --- | --- |');
    for (const m of found) {
      const where = Object.entries(m.projects).map(([p, list]) => `${p}: ${list.join(', ')}`).join('<br>');
      lines.push(`| ${by === 'content' ? Object.values(m.projects)[0][0].split('/').pop() : m.key} | ${m.verdict} | ${where} |`);
    }
  }
  return `${lines.join('\n')}\n`;
}

export function htmlOf(report) {
  const template = read(join(dirname(fileURLToPath(import.meta.url)), 'client-overview.html'));
  const data = JSON.stringify(report).replace(/</g, '\\u003c');
  return template.replace('/*DATA*/null', () => data);
}

function main(argv) {
  const [command, ...rest] = argv;
  const options = {};
  const inputs = [];
  for (let i = 0; i < rest.length; i++) {
    if (rest[i].startsWith('--')) options[rest[i].slice(2)] = rest[++i];
    else inputs.push(rest[i]);
  }
  const out = resolve(options.out ?? 'artifacts/overview');

  if (command === 'generate' && options.app) {
    const report = generate({ app: options.app, template: options.template });
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, `${report.project}.json`), `${JSON.stringify(report, null, 1)}\n`);
    writeFileSync(join(out, `${report.project}.html`), htmlOf(report));
    const lines = {};
    for (const f of Object.values(report.files)) lines[f.origin] = (lines[f.origin] ?? 0) + f.lines;
    console.log(`${report.project}: ${Object.keys(report.files).length} files; lines by origin ${JSON.stringify(lines)}`);
    console.log(`${report.unreached.length} unreached, ${report.untagged.length} features without a capability`);
    if (!options.template) console.log('No --template: changes to template files are not marked.');
    console.log(`Written to ${join(out, report.project)}.json and .html`);
    return 0;
  }
  if (command === 'compare' && inputs.length > 1) {
    const reports = inputs.map(json);
    if (new Set(reports.map((r) => r.project)).size < 2) throw new Error('The inputs are all of one project.');
    const matches = compare(reports);
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'compare.json'), `${JSON.stringify(matches, null, 1)}\n`);
    writeFileSync(join(out, 'compare.md'), markdownOf(matches, reports));
    console.log(`${matches.length} matches, ${matches.filter((m) => m.verdict === 'report').length} in three or more`);
    console.log(`Written to ${join(out, 'compare.json')} and .md`);
    return 0;
  }
  console.error('Usage: client-overview.mjs generate --app <dir> [--template <dir>] [--out <dir>] | compare <a.json> <b.json> ...');
  return 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(`client-overview: ${error.message}`);
    process.exitCode = 1;
  }
}
