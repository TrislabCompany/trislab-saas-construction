// Run: node --test scripts/client-overview.test.mjs (npm ci in clients/dashboard first, for its TypeScript).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { compare, generate, htmlOf } from './client-overview.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function typescript() {
  for (const app of ['dashboard-prototype', 'dashboard', 'admin']) {
    try {
      return createRequire(join(root, 'clients', app, 'package.json'))('typescript');
    } catch {
      // the next app
    }
  }
  try {
    return require('typescript');
  } catch {
    return undefined;
  }
}

const ts = typescript();
const options = { skip: ts ? false : 'no TypeScript: npm ci in a client' };
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const FILES = {
  '.template-version': 'template: template-test\nversion: v1\n',
  'clients/base/src/components/shell.tsx': 'export function Shell() { return null; }\n',
  'clients/base/src/components/card.tsx': 'export function Card() { return null; }\n',
  'clients/app/package.json': JSON.stringify({ name: 'app', dependencies: { '@trislabcompany/framework-ui': '1.0.0' } }),
  'clients/app/tsconfig.app.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*", "../base/src/*"] } } }',
  'clients/app/overview.tags.json': '{ "/crm/people": "contacts" }',
  'clients/app/src/main.tsx': 'import "@/routes";\nimport "@/components/layout/nav-data";\nimport { Shell } from "@/components/shell";\n',
  'clients/app/src/components/card.tsx': 'export function Card() { return null; }\n',
  'clients/app/src/components/pager.tsx':
    'import { Button, type ButtonProps } from "@trislabcompany/framework-ui";\nexport function Pager() { return null; }\n',
  'clients/app/src/mocks/people.ts': 'export const people = [];\n',
  'clients/app/src/pages/people.tsx': [
    'import { Card } from "@/components/card";',
    'import { Pager } from "../components/pager";',
    'import { people } from "@/mocks/people";',
    'export function PeoplePage() { return null; }',
    '',
  ].join('\n'),
  'clients/app/src/pages/lost.tsx': 'export const Lost = 1;\n',
  'clients/app/src/components/layout/nav-data.ts': `export const sections = [{ id: "crm", items: [
    { to: "/crm/people", labelKey: "nav.people" },
    { to: "/crm/later", labelKey: "nav.later", planned: true },
  ] }];\n`,
  'clients/app/src/routes.tsx': `const PeoplePage = lazyNamed(() => import("@/pages/people"), "PeoplePage");
const KINDS = ["a", "b"] as const;
export const router = [{ path: "/", children: [
  { path: "crm/people", element: <PeoplePage /> },
  ...KINDS.map((kind) => ({ path: \`crm/people/\${kind}\`, element: <PeoplePage /> })),
] }];\n`,
};

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'overview-'));
  made.push(dir);
  for (const [file, content] of Object.entries(FILES)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), content);
  }
  return dir;
}

test('each file of a feature has its origin and its sharing hints', options, () => {
  const report = generate({ app: join(fixture(), 'clients/app'), ts });
  const [people, later] = report.modules.find((m) => m.id === 'crm').features;
  assert.deepEqual(people.routes, ['/crm/people', '/crm/people/a', '/crm/people/b']);
  assert.equal(people.capability, 'contacts');
  assert.deepEqual(people.framework, [{ package: '@trislabcompany/framework-ui', name: 'Button' }]);
  assert.equal(later.planned, true);
  assert.deepEqual(later.files, []);

  const file = (path) => report.files[`clients/${path}`];
  assert.equal(file('app/src/components/card.tsx').origin, 'override');
  assert.equal(file('app/src/components/pager.tsx').origin, 'own');
  assert.equal(file('app/src/components/pager.tsx').generic, true);
  assert.equal(file('app/src/pages/people.tsx').generic, false);
  assert.equal(file('base/src/components/shell.tsx').origin, 'template');
  assert.deepEqual(report.unreached, ['clients/app/src/pages/lost.tsx']);
  assert.match(htmlOf(report), /"project":"app"/);
});

test('template files are marked as the same, changed or added since the release', options, () => {
  const dir = fixture();
  const template = join(dir, 'template');
  const git = (...args) => execFileSync('git', ['-C', args[0], ...args.slice(1)], { stdio: 'ignore' });
  mkdirSync(join(template, 'clients/base/src/components'), { recursive: true });
  writeFileSync(join(template, 'clients/base/src/components/shell.tsx'), 'export function Shell() { return 1; }\n');
  execFileSync('git', ['init', '-q', template]);
  execFileSync('git', ['init', '-q', dir]);
  git(template, 'add', '-A');
  git(template, '-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'release');
  git(template, 'tag', 'template-test/v1');

  const report = generate({ app: join(dir, 'clients/app'), template, ts });
  assert.equal(report.files['clients/base/src/components/shell.tsx'].changed, true);
});

test('compare finds what products share, and reports it from the third', () => {
  const report = (project, hash) => ({
    project,
    modules: [{ features: [{ id: `/${project}`, capability: 'chat' }] }],
    files: {
      'src/pager.tsx': { origin: 'own', exports: ['Pager'], hash },
      'src/shell.tsx': { origin: 'template', exports: ['Shell'], hash: 'same' },
    },
  });
  const two = compare([report('a', '1'), report('b', '2')]);
  assert.deepEqual(two.map((m) => `${m.by}:${m.key}:${m.verdict}`), [
    'capability:chat:candidate',
    'export:Pager:candidate',
    'file:pager.tsx:candidate',
  ]);
  const three = compare([report('a', '1'), report('b', '1'), report('c', '1')]);
  assert.ok(three.every((m) => m.verdict === 'report'));
  assert.ok(three.some((m) => m.by === 'content'));
});
