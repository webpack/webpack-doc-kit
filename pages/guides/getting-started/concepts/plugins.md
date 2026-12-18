---
title: Plugins
authors: TheLarkInn,jhnns,rouzbeh84,johnstew,MisterDev,byzyk,chenxsan,avivkeller
---

# Plugins

Plugins are the [backbone](https://github.com/webpack/tapable) of webpack. webpack itself is built on the **same plugin system** that you use in your own configuration.

Plugins also handle **anything else** that a [loader](/guides/getting-started/concepts/loaders) cannot do. webpack ships with [many plugins](/docs/plugins) out of the box.

> [!TIP]
> When consuming the [`webpack-sources`](https://github.com/webpack/webpack-sources) package in plugins, prefer `compiler.webpack.sources` over importing from `webpack` or `webpack-sources` directly. This avoids version conflicts with persistent caching.

## Anatomy

A webpack plugin is a JavaScript object with an [`apply`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/apply) method. The webpack compiler calls this `apply` method, giving the plugin access to the **entire** compilation lifecycle.

```js displayName="ConsoleLogOnBuildWebpackPlugin.js"
const pluginName = 'ConsoleLogOnBuildWebpackPlugin';

class ConsoleLogOnBuildWebpackPlugin {
  apply(compiler) {
    compiler.hooks.run.tap(pluginName, compiler => {
      console.log('The webpack build process is starting!');
    });
  }
}

export default ConsoleLogOnBuildWebpackPlugin;
```

The first argument to the compiler hook's `tap` method should be a camelized version of the plugin name. Defining it as a constant is recommended so it can be reused across all hooks.

## Usage

Because plugins can take arguments and options, you pass a `new` instance to the `plugins` property in your webpack configuration. Depending on how you use webpack, there are several ways to add plugins.

### Configuration

```js displayName="webpack.config.js"
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import webpack from 'webpack'; // to access built-in plugins

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default {
  entry: './src/index.html',
  experiments: {
    html: true,
  },
  output: {
    filename: 'my-first-webpack.bundle.js',
    path: path.resolve(__dirname, 'dist'),
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        use: 'babel-loader',
      },
    ],
  },
  plugins: [new webpack.ProgressPlugin()],
};
```

The `ProgressPlugin` is used to customize how progress should be reported during compilation. `src/index.html` is the entry, so webpack emits it as the page with the `<script src>` it references rewritten to the built chunk — no plugin is needed for that, see [Native HTML](/guides/modern-web/native-html).

### Node API

When using the Node API, you can also pass plugins through the `plugins` property in the configuration.

```js displayName="some-node-script.js"
import webpack from 'webpack'; // to access webpack runtime
import configuration from './webpack.config.js';

const compiler = webpack(configuration);

new webpack.ProgressPlugin().apply(compiler);

compiler.run((err, stats) => {
  // ...
});
```

> [!TIP]
> The example above is remarkably similar to the [webpack runtime itself](https://github.com/webpack/webpack/blob/e7087ffeda7fa37dfe2ca70b5593c6e899629a2c/bin/webpack.js#L290-L292). The [webpack source code](https://github.com/webpack/webpack) hides plenty of great usage examples that you can apply to your own configurations and scripts.

## Writing your own

The [Writing a Plugin](/guides/contributing/writing-a-plugin) guide takes the object above and builds it out into a real plugin — options, async hooks, file dependencies for watch mode, types and tests.

Two things decide whether a plugin behaves well, and both are about _which_ hook it taps.

### Where the hooks live

The [build lifecycle](/guides/getting-started/concepts/under-the-hood#the-build-lifecycle) shows which phase each hook belongs to. Hooks belong to the object that owns them, and the two reference pages list them in the order they run:

- [Compiler hooks](/docs/api/classes/Compiler) — once per build, around the whole run: `run`, `watchRun`, `compile`, `make`, `emit`, `done`.
- [Compilation hooks](/docs/api/classes/Compilation) — inside a single build, over modules, chunks and assets.

A compiler outlives the builds it runs: in watch mode every rebuild is a new [`Compilation`](/docs/api/classes/Compilation) on the same [`Compiler`](/docs/api/classes/Compiler). State that must survive a rebuild belongs on the compiler; state about one build belongs on the compilation.

### Creating or changing assets

Do it in [`processAssets`](/docs/api/classes/Compilation#compilationhooksprocessassets), with the [stage](/docs/api/classes/Compilation#compilationhooksprocessassets) that matches the work — `PROCESS_ASSETS_STAGE_ADDITIONAL` to emit a new file, `PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE` to minify, and so on.

> [!WARNING]
> A plugin that emits its files from the compiler's [`emit`](/docs/api/classes/Compiler#compilerhooksemit) hook instead is a common mistake, and webpack reports it as deprecated. `emit` runs after the compilation is sealed, so the file skips every stage that would have minified, compressed, source-mapped or hashed it, and no other plugin sees it. The stage system exists so that plugins compose without being ordered by hand in the configuration.
