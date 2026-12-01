# 0008 Svelte components: TypeScript without the TypeScript compiler

Status: Accepted (2026-11-30)

## Context

The webpack build preprocesses Svelte components with `svelte-preprocess`.
In its default mode it compiles `<script lang="ts">` with the `typescript`
package through the TypeScript JavaScript API (`transpileModule`).
`typescript` was a devDependency for this reason only. Mockup has no `tsc`
or `svelte-check` run.

TypeScript 7 is the native (Go) port of the compiler and has no JavaScript
API. `svelte-preprocess` 6 supports only TypeScript 5 and 6. After updating
to TypeScript 7, any component with `<script lang="ts">` would have broken
the build. No component used `lang="ts"` yet.

The Svelte 5 compiler strips TypeScript type annotations in
`<script lang="ts">` itself. It rejects TypeScript features which generate
code, like enums, decorators or constructor parameter properties.

## Decision

`svelte-preprocess` runs with `typescript: false` in `webpack.config.js`, and
the Svelte compiler strips the types. The `typescript` devDependency is
removed.

`svelte-preprocess` stays for other preprocessors like SCSS or PostCSS.

Runes-in-module files (`.svelte.ts`) are not affected. Their types are
stripped by `@babel/preset-typescript`, in webpack and in the Jest transformer
`tools/jest-svelte-module.cjs`.

## Consequences

- Svelte components can use `<script lang="ts">` with type annotations,
  independent of the TypeScript version.
- Enums, decorators and other code generating TypeScript features cannot be
  used in Svelte components. If they are needed, a script preprocessor with
  `@babel/preset-typescript` can be added.
- There is no type checking. Adding it later would need `typescript` (with a
  JavaScript API, or the native `tsc`) and possibly `svelte-check` again.
