# Private npm tar 8 source adaptation

This directory supports the existing deterministic npm bootstrap repack. It is
local source maintenance, not an upstream npm or pacote release. Nothing here
publishes a package. Original package names, licences, dependency contracts and
provenance are retained; the security gate still requires an actual zero-finding
registry audit.

The starting npm archive is the integrity-pinned official 12.2.3 release. The
existing HCS and parser adaptations run first and must produce the exact reviewed
intermediate archive before this additional patch can apply.

## Source provenance

The complete official pacote 22.0.2 archive is retained with its registry SRI and
SHA-256. Its six changed runtime files come from the immutable upstream tar 8
proposal at `npm/pacote@b38a5220a17314701be05f2f10590aa82911f9ea`
([PR 561](https://github.com/npm/pacote/pull/561)). This proposal was still
unmerged when selected. Its manifest changes only the tar dependency from the
published 22.0.2 manifest; all other declared dependencies are preserved.

Four npm/libnpmdiff runtime adaptations come from
`fabenejr/cli@37ea4301ec684c531363f013af1e1ecb686361c9`, the reference source
linked in [npm CLI issue 10404](https://github.com/npm/cli/issues/10404).
Only the tar API adaptations are imported. Other changes on that branch are
excluded.

The pinned manifest records original and replacement source hashes and immutable
URLs for every patch. The helper checks each source and licence, rejects missing
or changed files and symlink paths, and writes provenance into the generated
private npm archive. Existing parser rejection cases remain separate and intact.

## Dependency and behavior boundaries

The patched npm, pacote and libnpmdiff consumers declare tar `^8.1.6`; released
node-gyp 13.2.0 declares tar `^8.0.2`. The reviewed normal resolver selects one
external tar 8.1.10. All replaced bundled tar copies are removed. The patch also
exposes pacote's compatible package-json, run-script, cacache, npm-packlist and
npm-registry-fetch requirements to the ordinary lock resolver, rather than leaving
older embedded versions below its declared contract.

Tar 8 uses web streams and asynchronous entry readers. The source changes cover
package creation/extraction, integrity and cache completion, npm package content
inspection and stage download, and libnpmdiff archive creation/reading. A version
override alone would not preserve these behaviors.

The lock, generated npm archive and installed source identities must be updated
and qualified together. Consumer evidence must cover real native build/load,
npm install/ci/pack/diff and pacote directory, file, registry/cache and Git paths.
Upstream CI is supporting evidence and does not replace installed Kairos consumer
checks, the strict audit or protected repository checks.

## Removal condition

Track the supported upstream consumer transition in
[npm CLI issue 10401](https://github.com/npm/cli/issues/10401), pacote PR 561 and
the canonical [repository-standards issue 57](https://github.com/edithatogo/repository-standards/issues/57).
Once a released npm bundle contains the qualified tar 8 consumers, replace this
private patch with that integrity-pinned release, rerun the consumer and security
gates, and remove these patch assets. Do not carry two permanent npm implementations.
