---
title: Hot Module Replacement
authors: kryptokinght,SpaceK33z,sokra,GRardB,rouzbeh84,skipjack,avivkeller
---

# Hot Module Replacement

Hot Module Replacement (HMR) exchanges, adds, or removes [modules](/guides/getting-started/concepts/modules) while an application is running, without a full reload. It can significantly speed up development in several ways:

- It preserves application state that would otherwise be lost during a full reload.
- It saves valuable development time by updating only what changed.
- It updates the browser instantly when CSS or JavaScript source changes, which feels almost like editing styles directly in the browser's dev tools.

## How it works

Let's look at HMR from several different viewpoints to understand exactly how it works.

### In the application

The following steps allow modules to be swapped in and out of a running application:

1. The application asks the HMR runtime to check for updates.
2. The runtime asynchronously downloads the updates and notifies the application.
3. The application then asks the runtime to apply the updates.
4. The runtime applies the updates synchronously.

You can configure HMR so that this process happens automatically, or you can require user interaction before updates are applied.

### In the compiler

Beyond the usual assets, the compiler emits an "update" that allows moving from the previous version to the new one. An update has two parts:

1. The updated [manifest](/guides/getting-started/concepts/manifest) (JSON).
2. One or more updated chunks (JavaScript).

The manifest lists the ids of the updated chunks, the removed chunks and the removed modules. Each update chunk contains the new code for its updated modules; the update for the runtime chunk also carries the new compilation hash.

The compiler ensures that module IDs and chunk IDs are consistent between these builds. A watching compiler keeps them in memory, which is all a dev server needs. To keep them consistent across separate compiler runs — a build on one machine that has to produce updates applicable to a build from another — write them to a JSON file with [`recordsPath`](/docs/api/options#recordspath).

> [!TIP]
> The update files are emitted like any other asset, so under [webpack-dev-server](/docs/api/options#devserver) they live in memory and are served from there. Set [`devServer.devMiddleware.writeToDisk`](/docs/api/options#devserver) when something outside the server has to read them from `output.path`.

### In a module

HMR is an opt-in feature that only affects modules containing HMR code. Styling is one example: webpack's [built-in CSS support](/guides/modern-web/native-css) implements the HMR interface for you, so when a stylesheet update arrives it replaces the old styles with the new ones without a full reload.

Similarly, when implementing the HMR interface in a module, you can describe what should happen when the module is updated. However, in most cases, it's not mandatory to write HMR code in every module. If a module has no HMR handlers, the update bubbles up: webpack walks from the changed module through the modules that imported it until it finds one that accepts the change. A single handler placed high enough can therefore cover a whole subtree.

What that handler covers is worth being precise about, because it decides which of your code runs again. Given `top.js` → `middle.js` → `leaf.js`, where only `top.js` accepts `./middle.js`, editing `leaf.js` re-executes:

| Module                                              | Re-executed? | Why                                                  |
| --------------------------------------------------- | ------------ | ---------------------------------------------------- |
| `leaf.js`                                           | yes          | it is what changed                                   |
| `middle.js`                                         | yes          | it lies between the change and the handler           |
| a module `middle.js` imports but that didn't change | no           | it is still in the module cache, and is reused as-is |
| `top.js`                                            | **no**       | it is the module that accepted, so it keeps running  |

`top.js` is not re-executed and its `dispose` handler does not run — only its `accept` callback is invoked, by which point its imported bindings already point at the new versions. Its own state therefore survives the update, which is exactly what makes it the right place to re-render from or to swap a value into a long-lived object. A module that instead wants to be re-executed on its own changes says so with a self-accept, and then it _is_ disposed and re-run in place.

See the [HMR guide](/guides/core-workflows/development/hot-module-replacement) for details on using the `module.hot` interface, with worked examples.

### In the runtime

Here things get a bit more technical. If you're not interested in the internals, feel free to skip ahead to the [HMR guide](/guides/core-workflows/development/hot-module-replacement).

For the module system runtime, additional code is emitted to track each module's `parents` and `children`. On the management side, the runtime supports two methods: `check` and `apply`.

A `check` requests the update manifest. How it is fetched depends on the target — a browser build requests it over HTTP, a `target: 'node'` build reads it with `fs.readFile` — but the logic is the same: if the request fails, there is no update available. If it succeeds, the list of updated chunks is compared to the list of currently loaded chunks. For each loaded chunk, the corresponding update chunk is downloaded. All module updates are stored in the runtime. When all update chunks have been downloaded and are ready to be applied, the runtime switches into the `ready` state.

The `apply` method flags all updated modules as invalid. For each invalid module, there needs to be an update handler in the module or in its parent(s). Otherwise, the invalid flag bubbles up and invalidates parent(s) as well. Each bubble continues until the app's entry point or a module with an update handler is reached (whichever comes first). If it bubbles up from an entry point, the process fails — the update is aborted with a message naming the file that nobody accepted, and the application is left running its old code. This is what a dev server turns into a full page reload.

Afterward, all invalid modules are disposed (via their dispose handlers) and unloaded. The current hash is then updated and all `accept` handlers are called. The runtime switches back to the `idle` state, and everything continues as normal.

The runtime reports where it is in that sequence through [`status`](/guides/core-workflows/development/hot-module-replacement), which is how a custom HMR client knows when it is safe to ask for the next update.

### On the wire

An update is a pair of files next to your normal output, named by [`output.hotUpdateMainFilename`](/docs/api/options#outputhotupdatemainfilename) and [`output.hotUpdateChunkFilename`](/docs/api/options#outputhotupdatechunkfilename):

- `[runtime].[fullhash].hot-update.json` — the manifest, listing the chunks and modules the update touches.
- `[id].[fullhash].hot-update.js` — one per updated chunk, carrying the new module code.

The hash in those names is the hash of the build being updated **from**, not the one being updated to, which is what lets a client that has been idle ask for the update that follows the version it is actually running. A client whose build is too old to have a matching update file gets a failed request, falls back to a full reload, and picks up the current bundle.

## Get started

HMR can be used in development as a replacement for LiveReload. [webpack-dev-server](/docs/api/options#devserver) supports a `hot` mode in which it tries to update with HMR before falling back to reloading the whole page. See the [Hot Module Replacement guide](/guides/core-workflows/development/hot-module-replacement) for details.

> [!TIP]
> As with many other features, webpack's power lies in its customizability. There are _many_ ways to configure HMR depending on a project's needs. For most purposes, though, `webpack-dev-server` is a good fit and will get you started with HMR quickly.
