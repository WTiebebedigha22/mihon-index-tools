# Mihon Index Tools

Utilities for inspecting, validating and comparing Mihon/Tachiyomi extension-store indexes.

## Compatibility

- Legacy JSON indexes
- Mihon v2 JSON indexes
- Gzip-compressed Mihon protobuf `index.pb` files, using field numbers from Mihon's upstream `NetworkExtensionStore.kt` model

The schema mirror is in `proto/index.proto`. Field numbers are sourced from upstream `@ProtoNumber` annotations.

Upstream model: https://github.com/mihonapp/mihon/blob/2c2122124d5d33981833919a424ca022a1afdfce/data/src/main/java/mihon/data/extension/model/NetworkExtensionStore.kt

## Node.js

```sh
npm install
npm test
npm run build
```

CLI commands: `mihon-index inspect ./index.pb`, `mihon-index to-json ./index.pb`, `mihon-index validate ./index.pb`, and `mihon-index diff ./old.json ./new.pb`.

## Dart

```sh
cd packages/dart
dart pub get
dart test
```

Pass decompressed Mihon store bytes to `ProtoIndexMapper.decodeSnapshots`; use `IndexLoader.gunzipIfNeeded` for gzip data.

## License

Original tooling retains the repository's existing license. The schema mirror is attributed to Mihon's upstream model; consult the upstream project for applicable license notices.


## Real-world integration fixture

The Node test suite includes a snapshot of `marbou92/MHRepo/index.pb` to verify decoding against an actual published Mihon protobuf index, in addition to generated unit fixtures. The snapshot is stored under `packages/node/test/fixtures/`; its provenance and upstream Apache-2.0 license notice are included alongside it. The test is offline and deterministic; refresh the fixture deliberately when testing future schema changes.

Upstream fixture source: https://github.com/marbou92/MHRepo/blob/main/index.pb
