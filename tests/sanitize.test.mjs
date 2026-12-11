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

test('preserves definitions with and without whitespace after the colon', () => {
  const input = `[spaced][spaced] and [compact][compact]

## License

[spaced]: https://example.com/spaced
[compact]:https://example.com/compact
`;

  const output = stripBoilerplate(input);
  assert.match(output, /^\[spaced\]: https:\/\/example\.com\/spaced$/m);
  assert.match(output, /^\[compact\]:https:\/\/example\.com\/compact$/m);
});

test('preserves complete multiline reference definitions with multiline titles', () => {
  const input = `See [guide][multiline].

## Contributing

[multiline]: https://example.com/guide "first
second"
`;

  const output = stripBoilerplate(input);
  assert.match(
    output,
    /^\[multiline\]: https:\/\/example\.com\/guide "first\nsecond"$/m
  );
});

test('cleanupMarkdown keeps absolute angle-bracket URLs unchanged and resolves relative ones', () => {
  const input = `[abs]: <https://example.com/guide>
[rel]: <./docs/guide.md>
[inline-abs](<https://example.com/inline>)
[inline-rel](<./docs/inline.md>)
`;

  const output = cleanupMarkdown(
    input,
    target => `https://github.com/webpack/repo/blob/main/${target}`
  );

  assert.match(output, /^\[abs\]: <https:\/\/example\.com\/guide>$/m);
  assert.match(
    output,
    /^\[rel\]: <https:\/\/github\.com\/webpack\/repo\/blob\/main\/docs\/guide\.md>$/m
  );
  assert.match(output, /^\[inline-abs\]\(<https:\/\/example\.com\/inline>\)$/m);
  assert.match(
    output,
    /^\[inline-rel\]\(<https:\/\/github\.com\/webpack\/repo\/blob\/main\/docs\/inline\.md>\)$/m
  );
});

test('matches reference labels with case and whitespace normalization', () => {
  const input = `Read the [guide][Foo Bar].

## License

[foo  bar]: https://example.com/foo-bar
`;

  const output = stripBoilerplate(input);
  assert.match(output, /^\[foo {2}bar\]: https:\/\/example\.com\/foo-bar$/m);
});

test('ignores reference-like syntax inside inline code and fenced code blocks', () => {
  const input = `Inline \`[in-code]\` and prose [plain].

\`\`\`md
[in-fence]
\`\`\`

Real [shortcut] and ![alt][img-ref].

## License

[in-code]: https://example.com/in-code
[in-fence]: https://example.com/in-fence
[plain]: https://example.com/plain-unused
[shortcut]: https://example.com/shortcut
[img-ref]: https://example.com/img.png
`;

  // Note: [plain] IS a real shortcut reference in the body, so it should be kept,
  // while [in-code] and [in-fence] are inside code and must NOT be kept.
  const output = stripBoilerplate(input);
  assert.doesNotMatch(output, /^\[in-code\]:/m);
  assert.doesNotMatch(output, /^\[in-fence\]:/m);
  assert.match(output, /^\[plain\]: https:\/\/example\.com\/plain-unused$/m);
  assert.match(output, /^\[shortcut\]: https:\/\/example\.com\/shortcut$/m);
  assert.match(output, /^\[img-ref\]: https:\/\/example\.com\/img\.png$/m);
});
