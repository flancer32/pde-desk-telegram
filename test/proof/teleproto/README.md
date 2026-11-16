# Teleproto Browser Feasibility Proof

This disposable proof evaluates the currently resolved `teleproto` npm package without pinning its version or changing production dependencies. The project `.npmrc` keeps this fixture lockfile-free.

With the repository's normal dependencies installed, run from the repository root:

```sh
npm install --prefix test/proof/teleproto --no-package-lock
npm run --prefix test/proof/teleproto proof
```

The proof uses the installed project `esbuild` tool and headless Chromium. It bundles and imports the browser entry, initializes a client with synthetic credentials and a fake `localStorage`, maps synthetic Telegram records into the proposal shapes, and injects controlled failures into the package invocation loop. It does not connect a transport or access Telegram.

See the [issue #10 report](../../../ctx/assets/reports/issue-10-teleproto-feasibility.md) for the evidence, limits and decision.
