# Mihon Index Tools

Utilities for inspecting, validating and comparing Mihon/Tachiyomi extension-store indexes.

## Status and compatibility

The Node.js JSON/gzip tooling is implemented and tested. **Real-world `index.pb` compatibility is not yet certified.** `proto/index.proto` is a placeholder, not an authoritative upstream schema. Do not use it to decode production protobuf indexes. The Dart protobuf mapper intentionally reports unsupported until the exact upstream schema and generated bindings are added.

## Node.js

From the repository root:

```sh
npm install
npm test
npm run build
```

The Node package supports JSON index parsing, gzip-compressed JSON, validation, and snapshot diffs. It refuses to guess at binary protobuf schemas.

## Dart

```sh
cd packages/dart
dart pub get
dart test
```

Dart gzip/JSON parsing and snapshot diff utilities are included. Protobuf decoding remains unsupported pending verified schema bindings.

## License

MIT for original tooling in this repository. Any future upstream schema or generated bindings must retain their original license and attribution.
