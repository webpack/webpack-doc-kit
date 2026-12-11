import assert from 'node:assert/strict';
import { test } from 'node:test';
import cleanupMarkdown, {
  stripBoilerplate,
} from '../scripts/markdown/sanitize.mjs';

test('preserves reference definitions used in remaining content when stripping boilerplate', () => {
  const input = `[![npm][npm]][npm-url]

Webpack discussion: [![discussion][discussion]][discussion-url]

PostCSS chat: [![chat-postcss][chat-postcss]][chat-postcss-url]

# postcss-loader

A loader to process CSS.

## Contributing

Please read [CONTRIBUTING](./CONTRIBUTING.md).

## License

[MIT](./LICENSE)

[npm]: https://img.shields.io/npm/v/postcss-loader.svg
[npm-url]: https://npmjs.com/package/postcss-loader
[discussion]: https://img.shields.io/github/discussions/webpack/webpack
[discussion-url]: https://github.com/webpack/webpack/discussions
[chat-postcss]: https://badges.gitter.im/postcss/postcss.svg
[chat-postcss-url]: https://gitter.im/postcss/postcss
[unused]: https://example.com/unused
`;

  const output = cleanupMarkdown(input);

  assert.match(
    output,
    /^\[discussion\]: https:\/\/img\.shields\.io\/github\/discussions\/webpack\/webpack$/m
  );
  assert.match(
    output,
    /^\[discussion-url\]: https:\/\/github\.com\/webpack\/webpack\/discussions$/m
  );
  assert.match(
    output,
    /^\[chat-postcss\]: https:\/\/badges\.gitter\.im\/postcss\/postcss\.svg$/m
  );
  assert.match(
    output,
    /^\[chat-postcss-url\]: https:\/\/gitter\.im\/postcss\/postcss$/m
  );
  assert.doesNotMatch(output, /## Contributing|## License/);
  assert.doesNotMatch(output, /^\[npm\]:|^\[npm-url\]:|^\[unused\]:/m);
});

test('stripBoilerplate removes trailing sections when no reference definitions are needed', () => {
  const input = `# Title\n\nBody text.\n\n## License\n\nMIT\n`;
  assert.equal(stripBoilerplate(input), '# Title\n\nBody text.\n');
});
