# Vendored DTCG 2025.10 schema

`dtcg-2025.10.json` is the official bundled JSON Schema for the Design Tokens Community Group (DTCG) Design Tokens Format Module, version **2025.10** (published 28 October 2025).

- Source: https://designtokens.org/schemas/2025.10/format.json (the official `format.json` entry schema from the DTCG schemas repo, bundled by the working group)
- Retrieved: 18 December 2026
- SHA-256: 32e93b780e4e4bca778d0780cb797a560deedc470c608af16576223f7e42915f
- Copyright: W3C Design Tokens Community Group contributors, W3C Software and Document License

Do not edit the schema. `_core/build/dtcg-schema.mjs` is a zero-dependency validator for the JSON Schema draft-07 keywords the schema uses; the build validates `_external/tokens/atlas-tokens.dtcg.json` against this file and fails on any error, and fails if this file's SHA-256 no longer matches the value above.

`fixtures/dtcg-good.json` must validate and `fixtures/dtcg-bad.json` must fail; `node _core/build/build.mjs` and CI check both.
