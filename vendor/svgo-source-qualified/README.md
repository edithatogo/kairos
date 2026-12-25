# Private SVGO source-qualified repair

This is an unpublished local repair for Kairos's existing Astro documentation
consumer. The package retains the name `svgo`, uses explicit build metadata
`4.1.0+kairos.1`, declares `private: true`, and preserves the MIT licence. It is
not an official SVGO release.

## Source and scope

The source is official SVGO v4.1.0 at
`5765cbe4e0a930dca648c6b81d335b1522cd7375`. The three-file dependency and bundle
change from [SVGO #2357](https://github.com/svg/svgo/pull/2357), commit
`6fb9776992e1a480b88db8a13713317662fe470c`, is applied to that release. Unrelated
post-release source changes present on the PR's base are excluded.

`source-qualified.patch` also pins `source-map-js` 1.2.2 in the build graph. The
upstream build lock still selected 1.2.1: an actual production-graph audit found
GHSA-68fv-2mgg-jv7q there even when the installed website graph was clean. Rebuilding
both distributions with 1.2.2 prevents retaining this older implementation inside
the browser bundle. No advisory waiver or parser alias is used.

The ESM source, CommonJS distribution, browser distribution and TypeScript
declarations are built from the same frozen graph. The package includes
`KAIROS-PROVENANCE.json` and licence notices for every runtime source dependency.
The final archive has 156 regular files, is 410,762 bytes, and has SHA-256
`34f8f2e9b37f3f40b6fe79a613398abd7dca4fb9696ac53caaa8e4e6b459f769`.

## Installation

Place the archive at `vendor/svgo-4.1.0+kairos.1.tgz`. Keep this recipe, its
provenance and inputs under `vendor/svgo-source-qualified/`. The website manifest
uses the direct dependency `svgo: file:../vendor/svgo-4.1.0+kairos.1.tgz` and the
override `svgo: $svgo`. This makes Astro resolve the same source-qualified
package. Generate the lock normally, then require a fresh `npm ci` and real
audit. The private archive has its own checked integrity; registry dependencies
still require normal signature/attestation verification.

## Reproduction

Use qualified Node 26.13.1 and its bundled npm 11.20.0. The recipe installs pinned
pnpm 10.34.5 through its checked package lock, fetches the exact source commit,
checks every local input hash, applies the patch, installs the frozen build graph
without lifecycle scripts, requires a clean production-graph audit, and builds
and packs the archive without publication. It then compares the complete archive
to the qualified SHA-256. Commands have bounded timeouts; stdout, stderr and
failure/timeout receipts remain in the new scratch directory.

```bash
python3 vendor/svgo-source-qualified/rebuild.py \
  --work-dir /absolute/path/to/new-empty-scratch \
  --node /absolute/path/to/node-v26.13.1/bin/node \
  --npm-cli /absolute/path/to/node-v26.13.1/lib/node_modules/npm/bin/npm-cli.js
```

Normal network proxy and CA configuration can be inherited. The recipe does not
change TLS validation, branch rules or security thresholds. It does not overwrite
the checked-in archive: a changed result requires review and qualification.

## Runtime gates

`scripts/validate_svgo_runtime.mjs` verifies the archive, the build inputs, all
156 installed payload hashes, package identity, compiled-export provenance and
the actual installed css-select, css-what and source-map-js resolutions.

`tests/svgo-runtime.test.mjs` verifies normal CSS selectors and SVG optimization
through ESM, CommonJS and the browser module, rejects an edited distribution, and
uses the existing documentation Puppeteer installation and launch configuration
for a real browser test. Its normal invocation fails if the browser is missing.
Run it after the existing documentation browser installation:

```bash
node --test tests/svgo-runtime.test.mjs
```

The isolated prototype passed normal website install, audit, registry signature
verification, `check:all` and `check:sota`, plus the source style/XAST tests and
Node export contracts. Local Chromium execution was blocked by the executor's
Unix-socket restriction; browser acceptance therefore requires the hosted test.
Node-only receipts must not be labelled browser qualification.

## Removal condition

This temporary repair belongs to the existing documentation/dependency owner and
issue #57 / PR #492 work. Replace it with a qualified official SVGO release once
that release fixes the same graph and built distributions. Re-run the real Astro
and export checks, audit and installed-identity checks, then remove this archive,
local dependency/override, recipe and obsolete guards together. Historical
qualification receipts remain evidence; the private fork is not a permanent
second optimizer implementation.
