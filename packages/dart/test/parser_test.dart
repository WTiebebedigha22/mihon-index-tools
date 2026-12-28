import 'package:mihon_index/mihon_index.dart';
import 'package:test/test.dart';
void main() {
  test('gzip helper passes through ordinary bytes', () { expect(IndexLoader.gunzipIfNeeded([1, 2, 3]), [1, 2, 3]); });
  test('snapshot diff classifies changes', () {
    const old = [ExtensionSnapshot(name: 'A', packageName: 'a', versionCode: '1', versionName: '1')];
    const next = [ExtensionSnapshot(name: 'A', packageName: 'a', versionCode: '2', versionName: '2'), ExtensionSnapshot(name: 'B', packageName: 'b', versionCode: '1', versionName: '1')];
    final result = diffExtensionIndexes(old, next);
    expect(result.updated.length, 1); expect(result.added.length, 1); expect(result.removed, isEmpty);
  });
  test('protobuf decoder fails clearly instead of guessing', () { expect(() => ProtoIndexMapper.decodeSnapshots([1]), throwsUnsupportedError); });
}
