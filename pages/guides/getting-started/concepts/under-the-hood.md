---
title: Under the Hood
authors: smelukov,EugeneHlushko,chenxsan,amirsaeed671,avivkeller
---

# Under the Hood

> [!NOTE]
> This section describes webpack internals and is useful primarily for plugin developers.

At its core, bundling is a function that takes some files and emits others.

Between input and output, however, it works with [modules](/guides/getting-started/concepts/modules), [entry points](/guides/getting-started/concepts/entry-points), chunks, chunk groups, and many other intermediate pieces.

## The main parts

Every file used in your project is a [module](/guides/getting-started/concepts/modules).

```js displayName="./index.js"
import app from './app.js';
```

```js displayName="./app.js"
export default 'the app';
```

By referencing one another, the modules form a graph (`ModuleGraph`).

During bundling, modules are combined into chunks. Chunks combine into chunk groups and form a graph (`ChunkGraph`) interconnected through modules. When you describe an entry point, webpack creates a chunk group with one chunk under the hood.

```js displayName="./webpack.config.js"
export default {
  entry: './index.js',
};
```

This creates one chunk group named `main` (`main` is the default name for an entry point). The chunk group contains the `./index.js` module, and as the parser handles the imports inside `./index.js`, new modules are added to this chunk.

Another example:

```js displayName="./webpack.config.js"
export default {
  entry: {
    home: './home.js',
    about: './about.js',
  },
};
```

This creates two chunk groups, named `home` and `about`. Each has one chunk containing a single module: `./home.js` for `home` and `./about.js` for `about`.

> [!NOTE]
> A chunk group may contain more than one chunk. For example, [`SplitChunksPlugin`](/docs/api/optimize/SplitChunksPlugin) splits a chunk into one or more chunks.

## Chunks

Chunks come in two forms:

- `initial` is the main chunk for an entry point. It contains all the modules and their dependencies that you specify for that entry point.
- `non-initial` is a chunk that may be lazy-loaded. It can appear when a [dynamic import](/guides/optimization/code-splitting/#dynamic-imports) or [`SplitChunksPlugin`](/docs/api/optimize/SplitChunksPlugin) is used.

Each chunk has a corresponding **asset**. Assets are the output files, the result of bundling.

```js displayName="webpack.config.js"
export default {
  entry: './src/index.jsx',
};
```

```jsx displayName="./src/index.jsx"
import { createRoot } from 'react-dom/client';

import('./app.jsx').then(App => {
  const root = createRoot(document.getElementById('root'));
  root.render(<App />);
});
```

An initial chunk named `main` is created. It contains:

- `./src/index.jsx`
- `react`
- `react-dom`

along with all of their dependencies, except `./app.jsx`.

A non-initial chunk for `./app.jsx` is created because that module is imported dynamically.

**Output:**

- `/dist/main.js` — an `initial` chunk
- `/dist/394.js` — a `non-initial` chunk

By default, `non-initial` chunks have no name, so a unique ID is used instead. When using a dynamic import, you can specify a chunk name explicitly with a ["magic" comment](/guides/optimization/code-splitting/#magic-comments):

```jsx
import(
  /* webpackChunkName: "app" */
  './app.jsx'
).then(App => {
  const root = createRoot(document.getElementById('root'));
  root.render(<App />);
});
```

**Output:**

- `/dist/main.js` — an `initial` chunk
- `/dist/app.js` — a `non-initial` chunk

## Output

The names of the output files are controlled by two fields in the config:

- [`output.filename`](/docs/api/options#outputfilename) — for `initial` chunk files
- [`output.chunkFilename`](/docs/api/options#outputchunkfilename) — for `non-initial` chunk files
- In some cases a chunk is used as both `initial` and `non-initial`. In those cases, `output.filename` is used.

A [few placeholders](/docs/api/options#outputfilename) are available in these fields. The most common are:

- `[id]` — the chunk id (e.g. `[id].js` → `485.js`)
- `[name]` — the chunk name (e.g. `[name].js` → `app.js`); if a chunk has no name, its id is used instead
- `[contenthash]` — an md4 hash of the output file's content (e.g. `[contenthash].js` → `4ea6ff1de66c537eb9b2.js`)

## The build lifecycle

Those parts are produced in a fixed order, and every build runs the same phases. Plugins hook into them: [compiler hooks](/docs/api/classes/Compiler) mark the phases themselves, [compilation hooks](/docs/api/classes/Compilation) cover everything inside `make` and `seal`.

```text
compiler created
  environment -> afterEnvironment -> entryOption -> afterPlugins
  -> afterResolvers -> initialize
  |
run (or watch)
  beforeRun -> run
  |
compile                        one Compilation per build
  beforeCompile -> compile -> thisCompilation -> compilation
  |
make                           files become modules
  addEntry -> resolve -> buildModule -> succeedModule
  ...repeated for every dependency found...
  finishMake -> finishModules
  |
seal                           modules become chunks, chunks become assets
  seal -> optimizeDependencies
  -> beforeChunks -> afterChunks
  -> optimize -> optimizeModules -> optimizeChunks -> optimizeTree
  -> moduleIds -> chunkIds
  -> codeGeneration -> runtimeRequirements -> beforeHash -> afterHash
  -> processAssets -> afterProcessAssets -> afterSeal
  |
emit                           assets become files
  afterCompile -> shouldEmit -> emit -> assetEmitted -> afterEmit
  |
done
  done -> afterDone
```

Two phases carry most of the work.

**`make`** builds the module graph. Each entry is handed to a module factory, which resolves the request to a file. The module is then built — its [loaders](/guides/getting-started/concepts/loaders) run over the source, and the result is parsed for dependencies. Every dependency found is resolved and built the same way, so the graph grows outwards until nothing new is reached. [`finishModules`](/docs/api/classes/Compilation#compilationhooksfinishmodules) is the first point at which the whole graph exists.

**`seal`** turns that graph into output. Modules are assigned to chunks, the chunk graph is optimized, ids and hashes are assigned, and code is generated — and only then do assets exist. That ordering is why asset work belongs in [`processAssets`](/docs/api/classes/Compilation#compilationhooksprocessassets) rather than in the compiler's [`emit`](/docs/api/classes/Compiler#compilerhooksemit) hook, which runs after the compilation is already sealed.

| To                                   | Tap                                                                                                                                                                  |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| see or change how a request resolves | the [`normalModuleFactory`](/docs/api/classes/Compiler#compilerhooksnormalmodulefactory) hooks                                                                       |
| read a module once it is built       | [`succeedModule`](/docs/api/classes/Compilation#compilationhookssucceedmodule)                                                                                       |
| act once the graph is complete       | [`finishModules`](/docs/api/classes/Compilation#compilationhooksfinishmodules)                                                                                       |
| change how modules land in chunks    | [`optimizeChunks`](/docs/api/classes/Compilation#compilationhooksoptimizechunks)                                                                                     |
| add, edit or remove an asset         | [`processAssets`](/docs/api/classes/Compilation#compilationhooksprocessassets), at the matching [stage](/docs/api/classes/Compilation#compilationhooksprocessassets) |
| read the finished build              | [`done`](/docs/api/classes/Compiler#compilerhooksdone)                                                                                                               |

> [!TIP]
> In watch mode the compiler is reused and everything from `compile` down runs again per rebuild, on a new [`Compilation`](/docs/api/classes/Compilation).
