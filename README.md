# webpack.js.org

Automated TypeScript API documentation generator for [webpack](https://github.com/webpack/webpack). Extracts type definitions from webpack's `types.d.ts` and produces Markdown and HTML documentation, deployed to GitHub Pages.

## How It Works

1. **TypeDoc** reads webpack's TypeScript type definitions
2. Custom plugins process the output (namespace merging, type mapping, themed rendering)
3. **doc-kit** converts Markdown to HTML
4. GitHub Actions deploys the result to GitHub Pages

### Webpack Versions

Generation expects a `versions.json` file at the project root with the webpack release tags to generate, for example:

```json
["v5.1.0"]
```

Each tag is fetched from the webpack npm package and generated into `pages/api/v[Major].x`. Creating or updating `versions.json` is handled outside this project.

## Project Structure

```
├── scripts/
│   ├── prepare/              # Fetches every webpack release listed in versions.json
│   ├── markdown/             # TypeDoc → Markdown for a single webpack source path
│   ├── html/                 # doc-kit HTML generation
│   └── vercel/               # Vercel install/build entry points
├── plugins/
│   ├── processor/            # Namespace merging + type-map generation
│   └── theme/                # Custom doc-kit theme
├── versions.json             # Webpack release tags to generate
├── .github/workflows/
│   └── ci.yml                # Lint + format check
└── package.json
```

The pipeline is split into three stages: `prepare` fetches each webpack tag into `.cache/webpack/<version>/`, `markdown` is invoked once per source directory to emit Markdown under `pages/api/v<major>.x`, and `html` runs doc-kit over the result.

## Scripts

| Script                  | Description                                                           |
| ----------------------- | --------------------------------------------------------------------- |
| `npm run build:prepare` | Fetch the webpack versions listed in `versions.json`                  |
| `npm run build:md`      | Generate Markdown for the API, configuration, READMEs, and governance |
| `npm run build:data`    | Generate the blog data and the sponsors image                         |
| `npm run build:html`    | Generate HTML and the sitemap index                                   |
| `npm run build`         | Run the full site build                                               |
| `npm run lint`          | Run the JavaScript and CSS linters                                    |
| `npm run format:check`  | Check Prettier formatting                                             |

To generate Markdown for the configured webpack versions, run the following
commands from a fresh checkout. If you are reusing a checkout, remove the
generated `.cache/webpack/` directory first so older cached versions are
excluded.

```sh
npm run build:prepare
npm run build:md
```

## Sponsors

Thank you to everyone who supports webpack through [Open Collective](https://opencollective.com/webpack).

[![webpack sponsors and backers](https://webpack.js.org/assets/sponsors.svg)](https://opencollective.com/webpack)

## Contributing

See the [contributing guide](CONTRIBUTING.md) for setup instructions, project conventions, and guidance on where issues belong (this repository, [doc-kit](https://github.com/nodejs/doc-kit), or [webpack](https://github.com/webpack/webpack)).

When making changes to documentation generation (plugins, `scripts/markdown/`, `tsconfig.json`), ensure the docs can still be generated successfully. CI will verify this on every pull request.

## License

Code in this repository is licensed under [MIT](LICENSE). Documentation content in `pages/` is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
