---
title: Advanced entry
authors: EugeneHlushko,avivkeller
---

# Advanced entry

## Multiple file types per entry

When you use an array of values for [entry](/docs/api/options#entry), you can supply different types of files to produce separate bundles for CSS, JavaScript, and other assets. This is useful in applications that don't `import` styles from JavaScript, such as pre-Single-Page applications or projects structured for other reasons.

Consider an example. We have a PHP application with two page types: home and account. The home page has a different layout and JavaScript that isn't shared with the rest of the application (the account page). From our application files, we want to produce `home.js` and `home.css` for the home page, and `account.js` and `account.css` for the account page.

```js displayName="home.js"
console.log('home page type');
```

```scss displayName="home.scss"
// home page individual styles
```

```js displayName="account.js"
console.log('account page type');
```

```scss displayName="account.scss"
// account page individual styles
```

Webpack extracts CSS on its own, so `sass-loader` is the only loader needed — give the rule a [CSS module type](/guides/modern-web/native-css#css-module-types) and webpack takes it from there.

```js displayName="webpack.config.js"
export default {
  mode: process.env.NODE_ENV,
  entry: {
    home: ['./home.js', './home.scss'],
    account: ['./account.js', './account.scss'],
  },
  output: {
    filename: '[name].js',
    cssFilename: '[name].css',
  },
  module: {
    rules: [
      {
        test: /\.scss$/,
        use: ['sass-loader'],
        type: 'css/auto',
      },
    ],
  },
  experiments: {
    css: true,
  },
};
```

Running webpack with the configuration above outputs into `./dist`, since we did not specify a different output path. The `./dist` directory will then contain four files:

- `home.js`
- `home.css`
- `account.js`
- `account.css`
