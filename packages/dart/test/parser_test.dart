import 'package:mihon_index/mihon_index.dart';
import 'package:test/test.dart';

List<int> _varint(int value) {
  var n = value;
  final out = <int>[];
  while (n > 127) { out.add((n & 127) | 128); n >>= 7; }
  out.add(n);
  return out;
}
List<int> _v(int field, int value) => [..._varint(field << 3), ..._varint(value)];
List<int> _b(int field, List<int> bytes) => [..._varint((field << 3) | 2), ..._varint(bytes.length), ...bytes];
List<int> _s(int field, String value) => _b(field, value.codeUnits);

void main() {
  test('gzip helper passes through ordinary bytes', () { expect(IndexLoader.gunzipIfNeeded([1, 2, 3]), [1, 2, 3]); });
  test('decodes Mihon NetworkExtensionStore protobuf snapshots', () {
    final extension = [
      ..._s(1, 'Example Extension'), ..._s(2, 'eu.example.extension'),
      ..._s(4, '1.0'), ..._v(5, 42), ..._s(6, '1.2.3'),
    ];
    final payload = [..._b(101, _b(1, extension))];
    final decoded = ProtoIndexMapper.decodeSnapshots(payload);
    expect(decoded.single.packageName, 'eu.example.extension');
    expect(decoded.single.versionCode, '42');
    expect(decoded.single.versionName, '1.2.3');
  });
  test('snapshot diff classifies changes', () {
    const old = [ExtensionSnapshot(name: 'A', packageName: 'a', versionCode: '1', versionName: '1')];
    const next = [ExtensionSnapshot(name: 'A', packageName: 'a', versionCode: '2', versionName: '2'), ExtensionSnapshot(name: 'B', packageName: 'b', versionCode: '1', versionName: '1')];
    final result = diffExtensionIndexes(old, next);
    expect(result.updated.length, 1); expect(result.added.length, 1); expect(result.removed, isEmpty);
  });
  test('rejects payloads that are not Mihon store protobuf', () {
    expect(() => ProtoIndexMapper.decodeSnapshots([8, 1]), throwsFormatException);
  });
}
