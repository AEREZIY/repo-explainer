'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../src/explainer.js');

function repo(overrides) {
  return Object.assign({ owner: 'acme', name: 'demo', description: '', language: null, topics: [], stars: null, license: null }, overrides || {});
}

function explain(readme, options) {
  const opts = options || {};
  return Core.buildExplanation({
    repo: opts.repo || repo(),
    readme,
    tree: opts.tree || { files: [], dirs: [] },
    packageJson: opts.packageJson || null,
  });
}

test('parseRepoFromUrl: accepts repo root and tree pages', () => {
  assert.deepEqual(Core.parseRepoFromUrl('https://github.com/yt-dlp/yt-dlp'), { owner: 'yt-dlp', repo: 'yt-dlp' });
  assert.deepEqual(Core.parseRepoFromUrl('https://github.com/expressjs/express/tree/master/examples'), { owner: 'expressjs', repo: 'express' });
  assert.deepEqual(Core.parseRepoFromUrl('https://github.com/acme/demo/'), { owner: 'acme', repo: 'demo' });
  assert.deepEqual(Core.parseRepoFromUrl('https://github.com/acme/demo?tab=readme-ov-file#intro'), { owner: 'acme', repo: 'demo' });
  assert.deepEqual(Core.parseRepoFromUrl('https://github.com/acme/demo.git'), { owner: 'acme', repo: 'demo' });
  assert.deepEqual(Core.parseRepoFromUrl('https://github.com/acme/demo.js'), { owner: 'acme', repo: 'demo.js' });
});

test('parseRepoFromUrl: rejects non-repository pages', () => {
  assert.equal(Core.parseRepoFromUrl('https://github.com/'), null);
  assert.equal(Core.parseRepoFromUrl('https://github.com/acme'), null);
  assert.equal(Core.parseRepoFromUrl('https://github.com/settings/profile'), null);
  assert.equal(Core.parseRepoFromUrl('https://github.com/orgs/acme/repositories'), null);
  assert.equal(Core.parseRepoFromUrl('https://github.com/notifications'), null);
  assert.equal(Core.parseRepoFromUrl('https://github.com/acme/demo/issues/12'), null);
  assert.equal(Core.parseRepoFromUrl('https://github.com/acme/demo/blob/main/README.md'), null);
  assert.equal(Core.parseRepoFromUrl('https://github.com/acme/demo/pulls'), null);
  assert.equal(Core.parseRepoFromUrl('https://example.com/acme/demo'), null);
  assert.equal(Core.parseRepoFromUrl('not a url'), null);
});

test('parseMarkdown: headings, code fences, lists and tables', () => {
  const md = [
    '# Title',
    '',
    'Intro text.',
    '',
    '## Usage',
    '',
    '```bash',
    'npm install',
    'npm run dev',
    '```',
    '',
    '- item one',
    '- [x] done task',
    '',
    '| a | b |',
    '| - | - |',
    '| 1 | 2 |',
    '',
    '<h2>Install</h2>',
    '',
    'Setext Heading',
    '--------------',
  ].join('\n');
  const blocks = Core.parseMarkdown(md);
  const headings = blocks.filter((b) => b.type === 'heading').map((b) => [b.level, b.text]);
  assert.deepEqual(headings, [[1, 'Title'], [2, 'Usage'], [2, 'Install'], [2, 'Setext Heading']]);
  const code = blocks.find((b) => b.type === 'code');
  assert.equal(code.lang, 'bash');
  assert.equal(code.code, 'npm install\nnpm run dev');
  const list = blocks.find((b) => b.type === 'list');
  assert.deepEqual(list.items, ['item one', 'done task']);
  const paragraphs = blocks.filter((b) => b.type === 'paragraph').map((b) => b.text);
  assert.ok(paragraphs.includes('Intro text.'));
  assert.ok(!paragraphs.some((p) => p.includes('|')));
});

test('parseMarkdown: tilde fences, fence languages, HTML headings and TOC links', () => {
  const blocks = Core.parseMarkdown([
    '~~~python',
    'print("hi")',
    '~~~',
    '',
    '```{.js}',
    'console.log(1)',
    '```',
    '',
    '## Contents',
    '- [Install](#install)',
    '- [Usage](#usage)',
    '- A real item',
  ].join('\n'));
  const codes = blocks.filter((b) => b.type === 'code');
  assert.deepEqual(codes.map((b) => b.lang), ['python', 'js']);
  assert.equal(codes[0].code, 'print("hi")');
  const list = blocks.find((b) => b.type === 'list');
  assert.deepEqual(list.items, ['A real item']);
});

test('cleanInline: strips markdown noise', () => {
  assert.equal(Core.cleanInline('**bold** and `code` and [link](https://example.com)'), 'bold and code and link');
  assert.equal(Core.cleanInline('Text with image ![alt](x.png) end'), 'Text with image end');
  assert.equal(Core.cleanInline('Fast routing *'), 'Fast routing');
  assert.equal(Core.cleanInline('Footnote[^1] and &amp; &mdash; done'), 'Footnote and & — done');
});

test('buildExplanation: web app with README features and commands', () => {
  const readme = [
    '# Habit Tracker',
    '',
    'Habit Tracker is a small web app that helps you build daily routines and see progress over time.',
    '',
    '## Features',
    '',
    '- Track daily habits with one click',
    '- See weekly and monthly progress charts',
    '- Works offline and syncs when you are back online',
    '- [See docs](https://example.com/docs)',
    '',
    '## Quick Start',
    '',
    '```bash',
    'git clone https://github.com/acme/habit-tracker.git',
    'cd habit-tracker',
    'npm install',
    'npm run dev',
    '```',
    '',
    '```js',
    "console.log('not a shell command');",
    '```',
    '',
    '## Contributing',
    '',
    '```bash',
    'npm run lint',
    '```',
    '',
    '## Compiling from source',
    '',
    '```bash',
    'make release',
    '```',
  ].join('\n');
  const result = explain(readme, {
    repo: repo({
      name: 'habit-tracker',
      description: 'A small web app for tracking daily habits',
      language: 'TypeScript',
      stars: 1234,
      license: 'MIT',
      topics: ['habits', 'productivity'],
      htmlUrl: 'https://github.com/acme/habit-tracker',
    }),
  });

  assert.equal(result.version, 1);
  assert.equal(result.type, 'webapp');
  assert.deepEqual(result.meta, {
    owner: 'acme',
    name: 'habit-tracker',
    fullName: 'acme/habit-tracker',
    language: 'TypeScript',
    stars: 1234,
    license: 'MIT',
    topics: ['habits', 'productivity'],
    htmlUrl: 'https://github.com/acme/habit-tracker',
    archived: false,
  });
  assert.match(result.points.what, /^habit-tracker — это веб-приложение\./);
  assert.match(result.points.what, /«A small web app for tracking daily habits»\./);
  assert.match(result.points.what, /Основной язык — TypeScript\./);
  assert.equal(result.points.why.text, Core.TYPES.webapp.benefit);
  assert.deepEqual(result.points.why.bullets, [
    'Track daily habits with one click',
    'See weekly and monthly progress charts',
    'Works offline and syncs when you are back online',
  ]);
  assert.equal(result.points.how.text, 'В README есть готовая инструкция — вот команды:');
  assert.deepEqual(result.points.how.commands, [
    'git clone https://github.com/acme/habit-tracker.git',
    'cd habit-tracker',
    'npm install',
    'npm run dev',
  ]);
  assert.equal(result.points.how.note, '');
});

test('buildExplanation: prompt output is ignored and blocks are limited and deduped', () => {
  const consoleReadme = [
    '# App',
    '',
    '## Quick Start',
    '',
    '```console',
    '$ npm install',
    'added 120 packages in 2s',
    '$ npm run start',
    '> app@1.0.0 start',
    '> node server.js',
    'Server listening on :3000',
    '```',
  ].join('\n');
  const consoleResult = explain(consoleReadme, { repo: repo({ description: 'A command-line tool' }) });
  assert.deepEqual(consoleResult.points.how.commands, ['npm install', 'npm run start']);

  const many = ['npm install', 'npm install', 'pip install a', 'pip install b', 'pip install c', 'pip install d', 'pip install e', 'pip install f', 'pip install g', 'pip install h'].join('\n');
  const manyResult = explain(['# Tool', '', '## Install', '', '```bash', many, '```'].join('\n'));
  assert.equal(manyResult.points.how.commands.length, 8);
  assert.equal(new Set(manyResult.points.how.commands).size, 8);
  assert.equal(manyResult.points.how.commands[0], 'npm install');
  assert.equal(manyResult.points.how.commands[1], 'pip install a');
});

test('buildExplanation: contributing and compile sections are not treated as run instructions', () => {
  const readme = [
    '# Renamer',
    '',
    '## Contributing',
    '',
    '```bash',
    'npm run lint',
    'gh pr create',
    '```',
    '',
    '## Compiling from source',
    '',
    '```bash',
    'make build',
    '```',
  ].join('\n');
  const result = explain(readme, {
    repo: repo({ name: 'renamer', description: 'Command-line tool to rename files in bulk' }),
    tree: { files: ['README.md', 'LICENSE'], dirs: [] },
  });
  assert.equal(result.type, 'cli');
  assert.deepEqual(result.points.how.commands, []);
  assert.equal(result.points.how.text, Core.TYPES.cli.noRun);
});

test('buildExplanation: features get trailing footnote markers removed', () => {
  const readme = [
    '# FastFW',
    '',
    '## Features',
    '',
    '- Fast routing and validation *',
    '- Automatic docs *',
    '- Type-safe handlers',
  ].join('\n');
  const result = explain(readme, {
    repo: repo({ name: 'fastfw', description: 'A minimal web framework for Node.js' }),
  });
  assert.equal(result.type, 'framework');
  assert.deepEqual(result.points.why.bullets, ['Fast routing and validation', 'Automatic docs', 'Type-safe handlers']);
});

test('buildExplanation: awesome lists and configs get no feature bullets and no run section', () => {
  const awesome = explain('# Awesome CLI\n\n## Contents\n\n- [Foo](https://example.com)\n- [Bar](https://example.com)\n\n## Contributing\n\n- Fork and PR', {
    repo: repo({ name: 'awesome-cli', description: 'A curated list of awesome command-line tools', topics: ['awesome', 'cli'] }),
    tree: { files: ['README.md'], dirs: [] },
  });
  assert.equal(awesome.type, 'awesome');
  assert.deepEqual(awesome.points.why.bullets, []);
  assert.equal(awesome.points.how.text, Core.TYPES.awesome.noRun);
  assert.deepEqual(awesome.points.how.commands, []);

  const configs = explain('# Dotfiles\n\n## What is inside\n\n- zsh config\n- tmux config\n\n## Install\n\n```bash\nstow .\n```', {
    repo: repo({ name: 'dotfiles', description: 'My config files for macOS' }),
    tree: { files: ['.zshrc', 'README.md'], dirs: [] },
  });
  assert.equal(configs.type, 'configs');
  assert.deepEqual(configs.points.why.bullets, []);
  assert.equal(configs.points.how.text, Core.TYPES.configs.noRun);
  assert.deepEqual(configs.points.how.commands, []);
});

test('detectType: recognizes common project categories', () => {
  const cases = [
    ['extension', { name: 'tab-saver', description: 'A browser extension for Chrome and Firefox that saves tabs', topics: ['chrome-extension'] }],
    ['bot', { name: 'habit-bot', description: 'Telegram bot for tracking daily habits', topics: ['telegram-bot'] }],
    ['cli', { name: 'renamer-cli', description: 'Command-line tool to rename files in bulk', topics: ['cli'] }],
    ['framework', { name: 'fastfw', description: 'A minimal web framework for Node.js', topics: ['framework'] }],
    ['library', { name: 'datefmt', description: 'A tiny library for formatting dates', topics: ['library'] }],
    ['server', { name: 'tinyapi', description: 'REST API server with a tiny footprint', topics: ['rest-api'] }],
    ['ml', { name: 'tinygpt', description: 'A small language model trained from scratch', topics: ['llm'] }],
    ['mobile', { name: 'notes-app', description: 'Flutter app for taking notes on Android', topics: ['flutter'] }],
    ['game', { name: 'snake', description: 'A tiny arcade game in the terminal', topics: ['game'] }],
    ['tutorial', { name: 'sql-course', description: 'Interactive tutorial and exercises for learning SQL', topics: ['tutorial'] }],
    ['project', { name: 'notes', description: 'Random experiments and notes', topics: [] }],
  ];
  for (const [expected, input] of cases) {
    const type = Core.detectType({ name: input.name, description: input.description, intro: '', topics: input.topics });
    assert.equal(type.key, expected, `${input.name} should be ${expected}`);
    assert.ok(type.label.length > 0);
  }
});

test('buildExplanation: handles missing README, description and tree honestly', () => {
  const noDescription = explain('', {
    repo: repo({ name: 'mystery', description: '' }),
    tree: { files: ['a.js', 'b.js', 'src/c.js'], dirs: ['src', 'src/deep'] },
  });
  assert.equal(noDescription.type, 'project');
  assert.match(noDescription.points.what, /Подробного описания нет — в репозитории 3 файла, основные папки — src\./);
  assert.match(noDescription.points.why.text, /мало подробностей/);
  assert.deepEqual(noDescription.points.how.commands, []);
  assert.equal(noDescription.points.how.text, Core.TYPES.project.noRun);

  const empty = explain(null, { repo: repo({ name: 'void' }), tree: { files: [], dirs: [] } });
  assert.match(empty.points.what, /README пустой или отсутствует/);

  const introOnly = explain('# Habit Tracker\n\nHabit Tracker is a small web app that helps you build daily routines and see progress over time.\n', {
    repo: repo({ name: 'habit-tracker', description: '' }),
  });
  assert.equal(introOnly.type, 'webapp');
  assert.match(introOnly.points.what, /«Habit Tracker is a small web app/);
});

test('buildExplanation: uses stack inference when README has no commands', () => {
  const result = explain('# Demo CLI\n\nSome text without instructions.\n', {
    repo: repo({ name: 'demo-cli', description: 'Command-line tool for demos', language: 'JavaScript' }),
    tree: { files: ['package.json', 'bin/cli.js'], dirs: ['bin'] },
    packageJson: { name: 'demo-cli', scripts: { start: 'node bin/cli.js', test: 'node --test' } },
  });
  assert.equal(result.type, 'cli');
  assert.equal(result.points.how.text, 'В README нет готовых команд, поэтому собрал запуск по package.json:');
  assert.deepEqual(result.points.how.commands, ['npm install', 'npm start']);
  assert.match(result.points.how.note, /по файлам репозитория/);
});

test('buildExplanation: priority 2 headings are described as build/local run instructions', () => {
  const readme = ['# App', '', '## Development', '', '```bash', 'npm install', 'npm run build', '```'].join('\n');
  const result = explain(readme);
  assert.equal(result.points.how.text, 'В README есть инструкция по сборке или локальному запуску — вот команды:');
  assert.deepEqual(result.points.how.commands, ['npm install', 'npm run build']);
});

test('inferRunCommands: Node.js package managers and scripts', () => {
  assert.deepEqual(
    Core.inferRunCommands({ tree: { files: ['package.json', 'src/index.js'], dirs: ['src'] }, packageJson: { scripts: { dev: 'vite', build: 'vite build' } } }).commands,
    ['npm install', 'npm run dev']
  );
  assert.deepEqual(
    Core.inferRunCommands({ tree: { files: ['package.json', 'package-lock.json'], dirs: [] }, packageJson: { scripts: { start: 'node .' } } }).commands,
    ['npm install', 'npm start']
  );
  assert.deepEqual(
    Core.inferRunCommands({ tree: { files: ['frontend/package.json', 'frontend/pnpm-lock.yaml'], dirs: ['frontend'] }, packageJson: { scripts: { start: 'vite' } } }).commands,
    ['cd frontend', 'pnpm install', 'pnpm start']
  );
  assert.deepEqual(
    Core.inferRunCommands({ tree: { files: ['package.json', 'yarn.lock'], dirs: [] }, packageJson: { scripts: { serve: 'http-server' } } }).commands,
    ['yarn install', 'yarn serve']
  );
  assert.deepEqual(
    Core.inferRunCommands({ tree: { files: ['package.json', 'bun.lockb'], dirs: [] }, packageJson: { scripts: { dev: 'bun run src/index.ts' } } }).commands,
    ['bun install', 'bun run dev']
  );
  assert.deepEqual(
    Core.inferRunCommands({ tree: { files: ['frontend/package.json', 'frontend/bun.lock'], dirs: ['frontend'] }, packageJson: { scripts: { preview: 'vite preview' } } }).commands,
    ['cd frontend', 'bun install', 'bun run preview']
  );
  assert.equal(Core.inferRunCommands({ tree: { files: ['package.json'], dirs: [] }, packageJson: { scripts: { build: 'tsc' } } }), null);

  const withoutPkg = Core.inferRunCommands({ tree: { files: ['package.json', 'index.js'], dirs: [] }, packageJson: null });
  assert.deepEqual(withoutPkg.commands, ['npm install']);
  assert.match(withoutPkg.note, /package\.json/);
});

test('inferRunCommands: Docker Compose wins when present', () => {
  const result = Core.inferRunCommands({ tree: { files: ['compose.yaml', 'package.json', 'server.js'], dirs: [] }, packageJson: { scripts: { start: 'node server.js' } } });
  assert.deepEqual(result.commands, ['docker compose up --build']);
  assert.match(result.text, /Docker Compose/);
});

test('inferRunCommands: Python stacks', () => {
  const pip = Core.inferRunCommands({ tree: { files: ['requirements.txt', 'main.py'], dirs: [] }, packageJson: null });
  assert.deepEqual(pip.commands, ['pip install -r requirements.txt', 'python main.py']);

  const editable = Core.inferRunCommands({ tree: { files: ['pyproject.toml', 'app.py'], dirs: [] }, packageJson: null });
  assert.deepEqual(editable.commands, ['pip install -e .', 'python app.py']);

  const poetry = Core.inferRunCommands({ tree: { files: ['pyproject.toml', 'poetry.lock', 'cli.py'], dirs: [] }, packageJson: null });
  assert.deepEqual(poetry.commands, ['poetry install', 'poetry run python cli.py']);

  const uv = Core.inferRunCommands({ tree: { files: ['pyproject.toml', 'uv.lock', 'mytool/__main__.py'], dirs: ['mytool'] }, packageJson: null });
  assert.deepEqual(uv.commands, ['uv sync', 'uv run python -m mytool']);

  const pipenv = Core.inferRunCommands({ tree: { files: ['Pipfile', 'bot.py'], dirs: [] }, packageJson: null });
  assert.deepEqual(pipenv.commands, ['pipenv install', 'pipenv run python bot.py']);

  const conda = Core.inferRunCommands({ tree: { files: ['environment.yml', 'src/train.py'], dirs: ['src'] }, packageJson: null });
  assert.deepEqual(conda.commands, ['conda env create -f environment.yml']);
  assert.match(conda.text, /Conda/);
  assert.match(conda.note, /conda activate/);

  const notebook = Core.inferRunCommands({ tree: { files: ['requirements.txt', 'analysis.ipynb'], dirs: [] }, packageJson: null });
  assert.deepEqual(notebook.commands, ['pip install -r requirements.txt', 'jupyter notebook']);
  assert.match(notebook.text, /Jupyter/);
});

test('inferRunCommands: standalone notebooks, Go, Rust, Make and static HTML', () => {
  assert.deepEqual(Core.inferRunCommands({ tree: { files: ['analysis.ipynb'], dirs: [] }, packageJson: null }).commands, ['jupyter notebook']);
  assert.deepEqual(Core.inferRunCommands({ tree: { files: ['go.mod', 'main.go'], dirs: [] }, packageJson: null }).commands, ['go run .']);
  assert.deepEqual(Core.inferRunCommands({ tree: { files: ['go.mod', 'cmd/server/main.go'], dirs: ['cmd', 'cmd/server'] }, packageJson: null }).commands, ['go run ./cmd/server']);
  assert.deepEqual(Core.inferRunCommands({ tree: { files: ['Cargo.toml', 'src/main.rs'], dirs: ['src'] }, packageJson: null }).commands, ['cargo run']);
  assert.deepEqual(Core.inferRunCommands({ tree: { files: ['Cargo.toml', 'src/bin/tool.rs'], dirs: ['src', 'src/bin'] }, packageJson: null }).commands, ['cargo run']);
  assert.deepEqual(Core.inferRunCommands({ tree: { files: ['Makefile', 'src/main.c'], dirs: ['src'] }, packageJson: null }).commands, ['make']);

  const html = Core.inferRunCommands({ tree: { files: ['index.html', 'style.css'], dirs: [] }, packageJson: null });
  assert.deepEqual(html.commands, []);
  assert.match(html.text, /index\.html/);

  assert.equal(Core.inferRunCommands({ tree: { files: ['README.md', 'LICENSE'], dirs: [] }, packageJson: null }), null);
});

test('needsPackageJsonFor: only asks for package.json when README has no commands', () => {
  const packageTree = { files: ['package.json', 'src/index.js'], dirs: ['src'] };
  assert.equal(Core.needsPackageJsonFor('# App\n\n```bash\nnpm install\nnpm start\n```', packageTree), null);
  assert.equal(Core.needsPackageJsonFor('# App\n\nNo instructions here.', packageTree), 'package.json');
  assert.equal(Core.needsPackageJsonFor('# App\n\nNo instructions here.', { files: ['frontend/package.json', 'frontend/pnpm-lock.yaml'], dirs: ['frontend'] }), 'frontend/package.json');
  assert.equal(Core.needsPackageJsonFor('# App\n\nNo instructions here.', { files: ['examples/demo/package.json'], dirs: ['examples', 'examples/demo'] }), null);
  assert.equal(Core.needsPackageJsonFor('# App\n\nNo instructions here.', { files: ['docker-compose.yml', 'package.json'], dirs: [] }), null);
  assert.equal(Core.needsPackageJsonFor('# App\n\nNo instructions here.', { files: ['main.py'], dirs: [] }), null);
});
