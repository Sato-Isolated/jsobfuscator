# JSObfuscator

A custom JavaScript obfuscation build pipeline.

## Features

- Automatic build from `src/` to `dist/`.
- Non-JavaScript asset copying.
- Comment removal through AST regeneration.
- Local and top-level binding renaming, while preserving imports and exports.
- String, template literal, and static property access encoding.
- Control-flow protection:
  - opaque predicates;
  - conservative flattening for safe linear statement sequences.
- Poisoning layer:
  - numeric and boolean literal mixing;
  - unreachable dead branches;
  - helper call indirection;
  - less predictable generated names.
- Dynamic seeds by default, so repeated builds produce different output.

## Installation

```bash
npm install
```

## Usage

```bash
npm run build
```

The build process:

1. reads `obfuscator.config.json`;
2. cleans `dist/` when `clean` is enabled;
3. recursively scans `src/`;
4. obfuscates `.js` files;
5. copies non-JavaScript files when `copyNonJavaScript` is enabled.

Run the demo:

```bash
node src/index.js
npm run build
node dist/index.js
```

`dist/` is generated output and is ignored by Git.

## Configuration

The main configuration file is `obfuscator.config.json`.

```json
{
  "inputDir": "src",
  "outputDir": "dist",
  "clean": true,
  "compact": true,
  "copyNonJavaScript": true,
  "mangle": {
    "enabled": true,
    "topLevel": true,
    "reservedNames": []
  },
  "strings": {
    "enabled": true,
    "minLength": 4,
    "encoding": "base64"
  },
  "controlFlow": {
    "enabled": true,
    "intensity": "moderate",
    "seed": "dynamic",
    "opaquePredicates": {
      "enabled": true
    },
    "flattening": {
      "enabled": true,
      "minStatements": 3
    }
  },
  "poisoning": {
    "enabled": true,
    "intensity": "moderate",
    "seed": "dynamic",
    "deadBranches": {
      "enabled": true
    },
    "literalMixing": {
      "enabled": true
    },
    "helperIndirection": {
      "enabled": true
    },
    "nameNoise": {
      "enabled": true
    }
  }
}
```

### Seeds

`seed` accepts:

- a non-negative integer for reproducible output;
- `"dynamic"` to generate a different obfuscated output on each build.

Reproducible example:

```json
{
  "controlFlow": {
    "seed": 1337
  },
  "poisoning": {
    "seed": 4242
  }
}
```

## Architecture

The engine is organized as a pass pipeline:

```text
lib/
  core/       parsing, generation, pipeline, context
  config/     defaults, strict validation, config loading
  passes/     AST transformations
  rules/      transformation safety rules
  utils/      PRNG, name generation, expression helpers
```

Current pipeline order:

```text
name-noise
mangle-bindings
string-encoding
literal-poisoning
opaque-predicates
dead-branch-injection
control-flow-flattening
helper-indirection
runtime-helpers
```

## Tests

```bash
npm test
```

The test suite covers:

- strict config validation;
- pass order and feature toggles;
- runtime behavior preservation;
- transformation safety rules;
- dynamic and numeric seeds;
- `src/` to `dist/` build behavior.

## Current Limits

- Control-flow flattening is intentionally limited to safe linear statement sequences.
- Imports, exports, sensitive declarations, `await`, `yield`, `super`, `throw`, `break`, and `continue` are excluded from risky transformations.
- Obfuscation increases reverse-engineering cost, but it is not a security boundary.
