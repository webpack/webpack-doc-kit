---
title: Shimming
authors: pksjce,jhnns,simon04,jeremenichelli,svyandun,byzyk,EugeneHlushko,AnayaDesign,dhurlburtusa,plr108,NicolasLetellier,wizardofhogwarts,snitin315,chenxsan,avivkeller
---

# Shimming

The webpack compiler can understand modules written as ES2015 modules, CommonJS, or AMD. However, some third-party libraries expect global dependencies (for example, `$` for jQuery). These libraries may also create globals that need to be exported. Such "broken modules" are one case where _shimming_ comes into play.

> [!WARNING]
> **We don't recommend using globals!** The whole concept behind webpack is to enable more modular front-end development. That means writing isolated modules that are well contained and do not rely on hidden dependencies (such as globals). Please use these features only when necessary.

Another case where shimming is useful is when you want to [polyfill](https://en.wikipedia.org/wiki/Polyfill_%28programming%29) browser functionality to support more users. Here, you may want to deliver those polyfills only to the browsers that need patching (that is, load them on demand).

The following article walks through both of these use cases.

> [!TIP]
> For simplicity, this guide builds on the examples from [Getting Started](/guides/getting-started). Make sure you're familiar with that setup before moving on.

## Shimming globals

Let's start with the first use case: shimming global variables. Before doing anything, let's take another look at our project:

```diff displayName="project"
webpack-demo
 ├── package.json
 ├── package-lock.json
 ├── webpack.config.js
 ├── /dist
 │   └── index.html
 ├── /src
 │   └── index.js
 └── /node_modules
```

Remember the `lodash` package we were using? For demonstration purposes, let's say we want to provide it as a global throughout our application instead. To do this, we can use `ProvidePlugin`.

The [`ProvidePlugin`](/docs/api/plugins/ProvidePlugin) makes a package available as a variable in every module compiled through webpack. If webpack sees that variable used, it includes the given package in the final bundle. Let's remove the `import` statement for `lodash` and provide it through the plugin instead:

```diff displayName="src/index.js"
-import _ from 'lodash';
-
 function component() {
   const element = document.createElement('div');

-  // Lodash, now imported by this script
   element.innerHTML = _.join(['Hello', 'webpack'], ' ');

   return element;
 }

 document.body.appendChild(component());
```

```diff displayName="webpack.config.js"
 import path from "node:path";
 import { fileURLToPath } from 'url';
+import webpack from "webpack";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

 export default {
   entry: './src/index.js',
   output: {
     filename: 'main.js',
     path: path.resolve(__dirname, 'dist'),
   },
+  plugins: [
+    new webpack.ProvidePlugin({
+      _: 'lodash',
+    }),
+  ],
 };
```

What we've essentially told webpack is this:

> If you encounter at least one instance of the variable `_`, include the `lodash` package and provide it to the modules that need it.

If we run a build, we should still see the same output:

```bash
$ npm run build

..

[webpack-cli] Compilation finished
asset main.js 69.1 KiB [emitted] [minimized] (name: main) 1 related asset
runtime modules 344 bytes 2 modules
cacheable modules 530 KiB
  ./src/index.js 191 bytes [built] [code generated]
  ./node_modules/lodash/lodash.js 530 KiB [built] [code generated]
webpack 5.x.x compiled successfully in 2910 ms
```

We can also use `ProvidePlugin` to expose a single export of a module by configuring it with an "array path" (for example, `[module, child, ...children?]`). Let's imagine we only want to provide the `join` method from `lodash` wherever it's invoked:

```diff displayName="src/index.js"
 function component() {
   const element = document.createElement('div');

-  element.innerHTML = _.join(['Hello', 'webpack'], ' ');
+  element.innerHTML = join(['Hello', 'webpack'], ' ');

   return element;
 }

 document.body.appendChild(component());
```

```diff displayName="webpack.config.js"
 import path from "node:path";
 import webpack from "webpack";
 import { fileURLToPath } from 'url';

 const __filename = fileURLToPath(import.meta.url);
 const __dirname = path.dirname(__filename);

 export default {
   entry: './src/index.js',
   output: {
     filename: 'main.js',
     path: path.resolve(__dirname, 'dist'),
   },
   plugins: [
     new webpack.ProvidePlugin({
-      _: 'lodash',
+      join: ['lodash', 'join'],
     }),
   ],
 };
```

This pairs nicely with [Tree Shaking](/guides/optimization/tree-shaking), as the rest of the `lodash` library should get dropped.

## Granular shimming

Some legacy modules rely on `this` being the `window` object. Let's update our `index.js` so that's the case:

```diff
+// Assume we are in the context of `window`
+this.alert("Hmmm, this probably isn't a great idea...");
+
 function component() {
   const element = document.createElement('div');

   element.innerHTML = join(['Hello', 'webpack'], ' ');

   return element;
 }

 document.body.appendChild(component());
```

This becomes a problem when the module is executed in a CommonJS context, where the module's own `this` is `module.exports` rather than the global object. Wrapping the module in a function called with the global object fixes that, and it needs no loader: `NormalModule`'s `processResult` hook hands a plugin what the loaders produced and takes back a replacement, so putting code around a file before webpack parses it is a plugin short enough to keep in the configuration.

webpack's [add-imports example](https://github.com/webpack/webpack/tree/main/examples/add-imports) is that plugin. It covers the wrapper above, a side-effect import the file never names, and a real binding.

> [!WARNING]
> The wrapper is for scripts only. `import` and `export` may appear only at the top level, so wrapping an ES module in a function is a syntax error — and an ES module's own `this` is `undefined` anyway, never `module.exports`.

> [!TIP]
> A name the module only _reads_ is [`ProvidePlugin`](/docs/api/classes/ProvidePlugin)'s job, since it binds the name where the module reads it without touching the source.

## Global exports

Let's say a library creates a global variable that it expects its consumers to use. We can add a small module to our setup to demonstrate this:

```diff displayName="project"
  webpack-demo
  ├── package.json
  ├── package-lock.json
  ├── webpack.config.js
  ├── /dist
  ├── /src
  │   ├── index.js
+ │   ├── globals.js
  └── /node_modules
```

```js displayName="src/globals.js"
const file = 'blah.txt';
const helpers = {
  test() {
    console.log('test something');
  },
  parse() {
    console.log('parse something');
  },
};
```

Now, while you'd likely never do this in your own source code, you may encounter a dated library you'd like to use that contains similar code to what's shown above. A file that exports nothing needs the exports appending to it, which is the same hook from the other end of the file: webpack's [add-exports example](https://github.com/webpack/webpack/tree/main/examples/add-exports) is the plugin for it.

For `globals.js` above, appending `module.exports = { file, parse: helpers.parse };` exports `file` as `file` and `helpers.parse` as `parse`. From within our entry script (i.e. `src/index.js`), we could then use `const { file, parse } = require('./globals.js');` and all should work smoothly.

> [!TIP]
> Which format to append is the file's own, and the two are not equivalent. `module.exports = …` keeps a script the script it is, which is what `globals.js` above wants. `export { … }` is what makes a file an ES module, exactly as it would be in the source, so those exports can be analyzed and tree-shaken — prefer it wherever the file tolerates it. The example shows both side by side.

## Loading polyfills

Almost everything we've discussed so far has dealt with handling legacy packages. Let's move on to our second topic: **polyfills**.

There are many ways to load polyfills. For example, to include [`babel-polyfill`](https://babeljs.io/docs/en/babel-polyfill/) we might:

```bash
npm install --save babel-polyfill
```

and `import` it so it's included in our main bundle:

```diff displayName="src/index.js"
+import 'babel-polyfill';
+
 function component() {
   const element = document.createElement('div');

   element.innerHTML = join(['Hello', 'webpack'], ' ');

   // Assume we are in the context of `window`
   this.alert("Hmmm, this probably isn't a great idea...");

   return element;
 }

 document.body.appendChild(component());
```

> [!TIP]
> Note that we don't bind the `import` to a variable. This is because polyfills run on their own, before the rest of the code base, allowing us to assume certain native functionality exists.

Note that this approach prioritizes correctness over bundle size. To be safe and robust, polyfills and shims must run **before all other code**, so they either need to load synchronously, or all app code needs to load after all polyfills and shims have loaded.

There are many misconceptions in the community: that modern browsers "don't need" polyfills, or that polyfills and shims merely add missing features. In fact, they often _repair broken implementations_, even in the most modern browsers. The best practice therefore remains to load all polyfills and shims unconditionally and synchronously, despite the bundle-size cost this incurs.

If you've mitigated these concerns and are willing to accept the risk of breakage, here's one way you might do it. Let's move our `import` to a new file and add the [`whatwg-fetch`](https://github.com/github/fetch) polyfill:

```bash
npm install --save whatwg-fetch
```

```diff displayName="src/index.js"
-import 'babel-polyfill';
-
 function component() {
   const element = document.createElement('div');

   element.innerHTML = join(['Hello', 'webpack'], ' ');

   // Assume we are in the context of `window`
   this.alert("Hmmm, this probably isn't a great idea...");

   return element;
 }

 document.body.appendChild(component());
```

```diff displayName="project"
  webpack-demo
  ├── package.json
  ├── package-lock.json
  ├── webpack.config.js
  ├── /dist
  ├── /src
  │   ├── index.js
  │   ├── globals.js
+ │   └── polyfills.js
  └── /node_modules
```

```js displayName="src/polyfills.js"
import 'babel-polyfill';
import 'whatwg-fetch';
```

```diff displayName="webpack.config.js"
 import path from "node:path";
 import webpack from "webpack";
 import { fileURLToPath } from 'url';

 const __filename = fileURLToPath(import.meta.url);
 const __dirname = path.dirname(__filename);

 export default {
-  entry: './src/index.js',
+  entry: {
+    polyfills: './src/polyfills',
+    index: './src/index.js',
+  },
   output: {
-    filename: 'main.js',
+    filename: '[name].bundle.js',
     path: path.resolve(__dirname, 'dist'),
   },
   plugins: [
     new webpack.ProvidePlugin({
       join: ['lodash', 'join'],
     }),
   ],
 };
```

With that in place, we can add logic to conditionally load our new `polyfills.bundle.js` file. How you make that decision depends on the technologies and browsers you need to support. We'll do some testing to determine whether our polyfills are needed:

```diff displayName="dist/index.html"
 <!DOCTYPE html>
 <html>
   <head>
     <meta charset="utf-8" />
     <title>Getting Started</title>
+    <script>
+      const modernBrowser = 'fetch' in window && 'assign' in Object;
+
+      if (!modernBrowser) {
+        const scriptElement = document.createElement('script');
+
+        scriptElement.async = false;
+        scriptElement.src = '/polyfills.bundle.js';
+        document.head.appendChild(scriptElement);
+      }
+    </script>
   </head>
   <body>
-    <script src="main.js"></script>
+    <script src="index.bundle.js"></script>
   </body>
 </html>
```

Now we can `fetch` some data within our entry script:

```diff displayName="src/index.js"
 function component() {
   const element = document.createElement('div');

   element.innerHTML = join(['Hello', 'webpack'], ' ');

   // Assume we are in the context of `window`
   this.alert("Hmmm, this probably isn't a great idea...");

   return element;
 }

 document.body.appendChild(component());
+
+fetch('https://jsonplaceholder.typicode.com/users')
+  .then((response) => response.json())
+  .then((json) => {
+    console.log(
+      "We retrieved some data! AND we're confident it will work on a variety of browser distributions."
+    );
+    console.log(json);
+  })
+  .catch((error) =>
+    console.error('Something went wrong when fetching this data: ', error)
+  );
```

If we run our build, another `polyfills.bundle.js` file will be emitted and everything should still run smoothly in the browser. This setup could likely be improved further, but it should give you a good idea of how to provide polyfills only to the users who actually need them.

## Further optimizations

The `babel-preset-env` package uses [browserslist](https://github.com/browserslist/browserslist) to transpile only what your browser matrix doesn't support. This preset comes with the [`useBuiltIns`](https://babeljs.io/docs/en/babel-preset-env#usebuiltins) option (`false` by default), which converts your global `babel-polyfill` import into a more granular, feature-by-feature `import` pattern:

```js
import 'core-js/modules/es7.string.pad-start';
import 'core-js/modules/es7.string.pad-end';
import 'core-js/modules/web.timers';
import 'core-js/modules/web.immediate';
import 'core-js/modules/web.dom.iterable';
```

See [the babel-preset-env documentation](https://babeljs.io/docs/en/babel-preset-env) for more information.

### Serving a smaller polyfill to modern browsers

The same set of polyfills can be compiled twice and the right one picked at runtime, so that browsers which need little only download little. The entry decides which build to fetch, and both are loaded before the application:

```js displayName="src/index.js"
(async () => {
  if (isLegacyBrowser()) {
    await import('./polyfills?legacy');
  } else {
    await import(/* webpackMode: "eager" */ './polyfills');
  }
  await import(/* webpackMode: "eager" */ './app');
})();
```

```js displayName="src/polyfills.js"
import 'core-js';
import 'regenerator-runtime/runtime';
```

The two builds differ only in what Babel is told to target, which [`Rule.resourceQuery`](/docs/api/options#modulerules) selects through the `?legacy` query:

```js displayName="webpack.config.js"
export default {
  module: {
    rules: [
      {
        test: /\.js$/,
        include: [path.resolve(__dirname, 'src')],
        oneOf: [
          {
            resourceQuery: /legacy/,
            loader: 'babel-loader',
            options: {
              presets: [
                [
                  '@babel/preset-env',
                  { useBuiltIns: 'entry', targets: 'ie 11' },
                ],
              ],
            },
          },
          {
            loader: 'babel-loader',
            options: {
              presets: [
                [
                  '@babel/preset-env',
                  { useBuiltIns: 'entry', targets: 'last 2 versions' },
                ],
              ],
            },
          },
        ],
      },
    ],
  },
};
```

> [!WARNING]
> This is the trade-off the section above warns about: the polyfills now load asynchronously, so nothing outside the entry may run before they do — which is why the application itself is imported rather than being part of the entry. `isLegacyBrowser()` also has to be written in syntax the oldest target parses, since it runs before any polyfill.

### Two bundles from one source with layers

The `?legacy` query above tags imports one at a time. A [layer](/docs/api/options#entry) tags a whole entry instead: webpack walks the entry's graph once per layer, so every file it reaches exists twice as two separate modules, and [`Rule.issuerLayer`](/docs/api/options#modulerules) chooses the loaders for each copy. The polyfills go into the legacy entry only, and no browser detection runs in the page.

```js displayName="webpack.config.js"
import path from 'node:path';

const src = path.resolve(process.cwd(), 'src');

const babel = (targets, corejs) => ({
  loader: 'babel-loader',
  options: {
    presets: [
      [
        '@babel/preset-env',
        {
          targets,
          useBuiltIns: corejs ? 'usage' : false,
          corejs,
        },
      ],
    ],
  },
});

export default {
  entry: {
    modern: { import: './src/index.js', layer: 'modern' },
    legacy: { import: './src/index.js', layer: 'legacy' },
  },
  output: {
    filename: '[name].js',
    path: path.resolve(process.cwd(), 'dist'),
    environment: {
      arrowFunction: false,
      const: false,
      destructuring: false,
      dynamicImport: false,
      forOf: false,
      module: false,
      optionalChaining: false,
      templateLiteral: false,
    },
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        include: src,
        issuerLayer: 'modern',
        use: babel('last 2 chrome versions, last 2 firefox versions', false),
      },
      {
        test: /\.js$/,
        include: src,
        issuerLayer: 'legacy',
        use: babel('ie 11', 3),
      },
    ],
  },
};
```

An entry's `layer` is what `issuerLayer` matches for the entry module itself, and every module the entry imports inherits it, so one rule per layer covers the whole graph. One compilation emits both bundles, and the page lets the browser pick — a browser that understands `type="module"` ignores `nomodule`, and one that does not ignores the module script:

```html
<script type="module" src="/modern.js"></script>
<script nomodule defer src="/legacy.js"></script>
```

> [!TIP]
> Before webpack 5.102.0, layers had to be switched on with `experiments.layers: true`.

> [!WARNING]
> [`output.environment`](/docs/api/options#outputenvironment) belongs to the compilation, not to an entry, so both bundles share one runtime — set it to the oldest browser you support, as above. It constrains the code **webpack generates**, and never transpiles your own source; that is what the per-layer `babel-loader` is for.

### Two configurations, when the modern build has to be ESM

Layers cannot vary the output format, because [`output.module`](/docs/api/options#outputmodule) is compilation-wide for the same reason `output.environment` is. When the modern build should be real ECMAScript modules — `export` statements, `import()` for chunk loading — pass an array of configurations and let each one be its own compilation:

```js
import path from 'node:path';

const common = {
  mode: 'production',
  entry: { app: './src/index.js' },
};

export default [
  {
    ...common,
    name: 'modern',
    output: {
      path: path.resolve(process.cwd(), 'dist/modern'),
      filename: '[name].mjs',
      chunkFilename: '[name].chunk.mjs',
      module: true,
      chunkFormat: 'module',
      chunkLoading: 'import',
      library: { type: 'module' },
    },
  },
  {
    ...common,
    name: 'legacy',
    output: {
      path: path.resolve(process.cwd(), 'dist/legacy'),
      filename: '[name].js',
      chunkFilename: '[name].chunk.js',
      library: { type: 'var', name: 'App' },
      environment: {
        arrowFunction: false,
        const: false,
        destructuring: false,
        dynamicImport: false,
        forOf: false,
        module: false,
        optionalChaining: false,
        templateLiteral: false,
      },
    },
  },
];
```

The modern compilation emits `export` and loads its chunks with `import()`; the legacy one emits a `var` library and loads its chunks with an injected `<script>`, because `environment.dynamicImport` is `false`. Add the per-target `babel-loader` rules to each configuration's `module.rules` as usual — with two compilations there is nothing for `issuerLayer` to distinguish, so the layers are not needed here.

## Node built-ins

Node built-ins like `global`, `__dirname` and `__filename` can be handled directly from your configuration file with the [`node`](/docs/api/options#node) option, without the use of any special loaders or plugins. `process` and Node core modules such as `buffer` are not polyfilled by webpack 5; provide them with [`ProvidePlugin`](/docs/api/classes/ProvidePlugin) or [`resolve.fallback`](/docs/api/options#resolvefallback). See the [node configuration page](/docs/api/options#node) for more information and examples.

## Other utilities

A few other tools can help when dealing with legacy modules.

When a module has no AMD or CommonJS version and you want to include its `dist`, you can flag the module in [`noParse`](/docs/api/options#modulenoparse). This causes webpack to include the module without parsing it or resolving its `import` and `require()` statements. This practice can also improve build performance.

> [!WARNING]
> Any feature requiring the AST, such as `ProvidePlugin`, will not work.

Finally, some modules support multiple [module styles](/guides/getting-started/concepts/modules) (for example, a combination of AMD, CommonJS, and legacy). In most of these cases, they first check for `define` and then use some quirky code to export properties. In these cases, it can help to force the CommonJS path by prepending `var define = false;` to that file, with the same [add-imports example](https://github.com/webpack/webpack/tree/main/examples/add-imports) plugin used under [Granular shimming](#granular-shimming).

## Further reading

- [Reward modern browser users script](https://medium.com/hackernoon/10-things-i-learned-making-the-fastest-site-in-the-world-18a0e1cdf4a7)
- [`useBuiltIns` in babel-preset-env](https://babeljs.io/docs/en/babel-preset-env#usebuiltins)
