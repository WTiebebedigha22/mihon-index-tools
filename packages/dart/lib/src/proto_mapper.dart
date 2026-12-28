import 'diff.dart';
abstract final class ProtoIndexMapper {
  static List<ExtensionSnapshot> decodeSnapshots(List<int> decompressedBytes) {
    if (decompressedBytes.isEmpty) return const [];
    throw UnsupportedError('Protobuf decoding is disabled until the exact upstream Mihon index schema and generated Dart bindings are included.');
  }
}
