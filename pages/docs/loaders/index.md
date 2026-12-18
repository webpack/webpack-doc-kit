---
title: Loaders
authors: ryzrr, samc4e
---

# Loaders

Loaders let webpack handle file types it does not understand on its own, by
transforming their contents into modules that webpack can add to the dependency
graph. See [Concepts: Loaders](/guides/getting-started/concepts/loaders) for how
they fit into a build.

## What needs no loader

Webpack handles these itself — install a loader only for what is _not_ on this list:

- **JavaScript**, ESM and CommonJS
- **JSON**
- **Images, fonts, media and text files** — [Asset Modules](/guides/core-workflows/asset-modules), which replace `file-loader`, `url-loader` and `raw-loader`
- **WebAssembly** — [`experiments.asyncWebAssembly`](/docs/api/options#experimentsasyncwebassembly)
- **CSS** — [`experiments.css`](/docs/api/options#experimentscss), stable and on by default; see [what it covers](/guides/modern-web/native-css#whats-built-in)
- **HTML** — [`experiments.html`](/docs/api/options#experimentshtml), stable and on by default; see [what it covers](/guides/modern-web/native-html#whats-built-in)
- **TypeScript** — [`experiments.typescript`](/docs/api/options#experimentstypescript), erases types (on Node.js 22.6+ before webpack 5.113.0, on any supported Node.js since), but does not type-check or handle JSX

Webpack enables use of [loaders](/guides/getting-started/concepts/loaders) to preprocess everything else. This allows you to bundle any static resource way beyond JavaScript. You can easily write your own loaders using Node.js.
Loaders are separate packages that extend webpack's capabilities and are maintained within the broader ecosystem.
Loaders are activated by using `loadername!` prefixes in `import .. from 'mod';`/`require()` statements, or are automatically applied via regex from your webpack configuration – see [configuration](/guides/getting-started/concepts/loaders#configuration).

## Files

- [`ref-loader`](https://www.npmjs.com/package/ref-loader) Create dependencies between any files manually

## JSON

- [`cson-loader`](https://github.com/awnist/cson-loader) Loads and transpiles a [CSON](https://github.com/bevry/cson#what-is-cson) file

## Transpiling

- [`babel-loader`](https://github.com/babel/babel-loader) Loads ES2015+ code and transpiles to ES5 using [Babel](https://babeljs.io/)
- [`esbuild-loader`](https://github.com/privatenumber/esbuild-loader) Loads ES2015+ code and transpiles to ES6+ using [esbuild](https://esbuild.github.io/)
- [`buble-loader`](https://github.com/sairion/buble-loader) Loads ES2015+ code and transpiles to ES5 using [Bublé](https://buble.surge.sh/guide/)
- [`traceur-loader`](https://github.com/jupl/traceur-loader) Loads ES2015+ code and transpiles to ES5 using [Traceur](https://github.com/google/traceur-compiler#readme)
- [`ts-loader`](https://github.com/TypeStrong/ts-loader) Loads [TypeScript](https://www.typescriptlang.org/) 2.0+ like JavaScript
- [`coffee-loader`](/docs/loaders/coffee-loader) Loads [CoffeeScript](https://coffeescript.org/) like JavaScript
- [`fengari-loader`](https://github.com/fengari-lua/fengari-loader/) Loads Lua code using [fengari](https://fengari.io/)
- [`elm-webpack-loader`](https://github.com/elm-community/elm-webpack-loader) Loads [Elm](https://elm-lang.org/) like JavaScript

## Templating

> [!TIP]
> HTML is built in ([`experiments.html`](/docs/api/options#experimentshtml), stable and on by default), so no loader is listed here for plain HTML — the [Native HTML](/guides/modern-web/native-html) guide covers [what is built in](/guides/modern-web/native-html#whats-built-in) and how to move an existing setup over. Template engines always keep their loader.

- [`pug-loader`](https://github.com/pugjs/pug-loader) Loads Pug and Jade templates and returns a function
- [`markdown-loader`](https://github.com/peerigon/markdown-loader) Compiles Markdown to HTML
- [`react-markdown-loader`](https://github.com/javiercf/react-markdown-loader) Compiles Markdown to a React Component using the markdown-parse parser
- [`posthtml-loader`](https://github.com/posthtml/posthtml-loader) Loads and transforms a HTML file using [PostHTML](https://github.com/posthtml/posthtml)
- [`handlebars-loader`](https://github.com/pcardune/handlebars-loader) Compiles Handlebars to HTML
- [`markup-inline-loader`](https://github.com/asnowwolf/markup-inline-loader) Inline SVG/MathML files to HTML. It’s useful when applying icon font or applying CSS animation to SVG.
- [`twig-loader`](https://github.com/zimmo-be/twig-loader) Compiles Twig templates and returns a function

## Styling

> [!TIP]
> CSS is built in ([`experiments.css`](/docs/api/options#experimentscss), stable and on by default), so no loader is listed here for plain CSS — the [Native CSS](/guides/modern-web/native-css) guide covers [what is built in](/guides/modern-web/native-css#whats-built-in) and how to move an existing setup over. Preprocessors always keep their loader.

- [`css-utility-loader`](https://github.com/SahilKhanWDC/css-utility-loader-webpack-.git) - Automatically parses and translates legacy CSS properties into modern utility classes (Tailwind) at build-time.
- [`less-loader`](/docs/loaders/less-loader) Loads and compiles a LESS file
- [`sass-loader`](/docs/loaders/sass-loader) Loads and compiles a SASS/SCSS file
- [`postcss-loader`](/docs/loaders/postcss-loader) Loads and transforms a CSS/SSS file using [PostCSS](https://postcss.org)
- [`stylus-loader`](/docs/loaders/stylus-loader) Loads and compiles a Stylus file

## Frameworks

- [`vue-loader`](https://github.com/vuejs/vue-loader) Loads and compiles [Vue Components](https://vuejs.org/v2/guide/components.html)
- [`angular2-template-loader`](https://github.com/TheLarkInn/angular2-template-loader) Loads and compiles [Angular](https://angular.io/) Components

## Awesome

For more third-party loaders, see the list from [awesome-webpack](https://webpack.js.org/awesome-webpack/#loaders).
