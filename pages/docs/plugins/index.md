---
title: Plugins
authors: ryzrr, samc4e
---

# Plugins

Plugins hook into webpack's build lifecycle to do work that loaders cannot, such
as optimizing output and managing assets. See
[Concepts: Plugins](/guides/getting-started/concepts/plugins) for how they fit
into a build.

> [!TIP]
> CSS and HTML support is built into webpack, so neither needs a plugin: `mini-css-extract-plugin` and `html-webpack-plugin` are deprecated. See [Native CSS](/guides/modern-web/native-css) and [Native HTML](/guides/modern-web/native-html) for what is covered and how to migrate.

## Separate packages

These plugins are maintained by the webpack organization and installed separately.

| Plugin                                                                   | Description                                                            |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| [`minimizer-webpack-plugin`](/docs/plugins/minimizer-webpack-plugin)     | Minify and compress assets, with support for several minifiers         |
| [`diagnostics-webpack-plugin`](/docs/plugins/diagnostics-webpack-plugin) | Run ESLint, Stylelint, TypeScript, and other checkers during the build |

## Community plugins

| Plugin                                                                         | Description                                                                   |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| [`ChunksWebpackPlugin`](https://github.com/yoriiis/chunks-webpack-plugin)      | Create HTML files with entrypoints and chunks relations to serve your bundles |
| [`SvgChunkWebpackPlugin`](https://github.com/yoriiis/svg-chunk-webpack-plugin) | Generate SVG sprites optimized by SVGO based on your entry point dependencies |

For more third-party plugins, see the list from [awesome-webpack](https://webpack.js.org/awesome-webpack/#webpack-plugins).

## Built-in plugins

These plugins ship with webpack. Use them from the `webpack` export under the name shown, for example `new webpack.DefinePlugin()` or `new webpack.optimize.LimitChunkCountPlugin()`. Each name links to its [API reference](/docs/api).

Where a [configuration option](/docs/api/options) does the same job, it is named in the description. Prefer the option, since webpack's defaults are built on it.

### Sources and modules

| Plugin                                                                                           | Description                                                                                |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| [`DefinePlugin`](/docs/api/classes/DefinePlugin)                                                 | Replace global constants at compile time                                                   |
| [`EnvironmentPlugin`](/docs/api/classes/EnvironmentPlugin)                                       | Shorthand for using [`DefinePlugin`](/docs/api/classes/DefinePlugin) on `process.env` keys |
| [`ProvidePlugin`](/docs/api/classes/ProvidePlugin)                                               | Use modules without having to `import` or `require` them                                   |
| [`IgnorePlugin`](/docs/api/classes/IgnorePlugin)                                                 | Exclude certain modules from bundles                                                       |
| [`NormalModuleReplacementPlugin`](/docs/api/classes/NormalModuleReplacementPlugin)               | Replace resources that match a regular expression                                          |
| [`ContextReplacementPlugin`](/docs/api/classes/ContextReplacementPlugin)                         | Override the inferred context of a `require` expression                                    |
| [`ContextExclusionPlugin`](/docs/api/classes/ContextExclusionPlugin)                             | Exclude matching contexts so webpack does not generate modules for them                    |
| [`experiments.schemes.VirtualUrlPlugin`](/docs/api/classes/experiments.schemes.VirtualUrlPlugin) | Create modules whose content is generated at build time, with no file on disk              |

### Output and assets

| Plugin                                               | Description                                                                                                           |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| [`BannerPlugin`](/docs/api/classes/BannerPlugin)     | Add a banner to the top of each generated chunk                                                                       |
| [`CopyPlugin`](/docs/api/classes/CopyPlugin)         | Copy files and directories into the output directory; also available as [`output.copy`](/docs/api/options#outputcopy) |
| [`ManifestPlugin`](/docs/api/classes/ManifestPlugin) | Generate a manifest mapping source filenames to emitted files                                                         |

### Chunks and optimization

| Plugin                                                                                         | Description                                                                                                                                     |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [`optimize.SplitChunksPlugin`](/docs/api/classes/optimize.SplitChunksPlugin)                   | Extract shared and vendor code into separate chunks; configured through [`optimization.splitChunks`](/docs/api/options#optimizationsplitchunks) |
| [`optimize.ModuleConcatenationPlugin`](/docs/api/classes/optimize.ModuleConcatenationPlugin)   | Scope hoisting; on by default in `production` via [`optimization.concatenateModules`](/docs/api/options#optimizationconcatenatemodules)         |
| [`optimize.MergeDuplicateChunksPlugin`](/docs/api/classes/optimize.MergeDuplicateChunksPlugin) | Merge chunks that contain the same modules                                                                                                      |
| [`optimize.LimitChunkCountPlugin`](/docs/api/classes/optimize.LimitChunkCountPlugin)           | Limit the maximum number of chunks by merging them                                                                                              |
| [`optimize.MinChunkSizePlugin`](/docs/api/classes/optimize.MinChunkSizePlugin)                 | Keep chunk size above the specified limit                                                                                                       |
| [`ids.HashedModuleIdsPlugin`](/docs/api/classes/ids.HashedModuleIdsPlugin)                     | Hash-based module IDs; prefer [`optimization.moduleIds: 'deterministic'`](/docs/api/options#optimizationmoduleids), the `production` default    |
| [`NoEmitOnErrorsPlugin`](/docs/api/classes/NoEmitOnErrorsPlugin)                               | Skip emitting when there are compilation errors; configured through [`optimization.emitOnErrors`](/docs/api/options#optimizationemitonerrors)   |
| [`AutomaticPrefetchPlugin`](/docs/api/classes/AutomaticPrefetchPlugin)                         | Resolve all modules from the previous compilation upfront to speed up watch rebuilds                                                            |
| [`PrefetchPlugin`](/docs/api/classes/PrefetchPlugin)                                           | Resolve and build a module ahead of its first import                                                                                            |
| [`DllPlugin`](/docs/api/classes/DllPlugin)                                                     | Split bundles into a pre-built vendor bundle; largely replaced by the [filesystem cache](/docs/api/options#cache)                               |

### Module Federation

| Plugin                                                                                   | Description                                                       |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [`container.ModuleFederationPlugin`](/docs/api/classes/container.ModuleFederationPlugin) | Share modules between independently built applications at runtime |

### Development and diagnostics

| Plugin                                                                       | Description                                                         |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [`HotModuleReplacementPlugin`](/docs/api/classes/HotModuleReplacementPlugin) | Enable Hot Module Replacement (HMR)                                 |
| [`SourceMapDevToolPlugin`](/docs/api/classes/SourceMapDevToolPlugin)         | Fine-grained control of source maps                                 |
| [`EvalSourceMapDevToolPlugin`](/docs/api/classes/EvalSourceMapDevToolPlugin) | Fine-grained control of eval source maps                            |
| [`ProgressPlugin`](/docs/api/classes/ProgressPlugin)                         | Report compilation progress                                         |
| [`debug.ProfilingPlugin`](/docs/api/classes/debug.ProfilingPlugin)           | Record plugin execution timings to a Chrome profile file            |
| [`WatchIgnorePlugin`](/docs/api/classes/WatchIgnorePlugin)                   | Ignore matching paths in watch mode so they do not trigger rebuilds |
