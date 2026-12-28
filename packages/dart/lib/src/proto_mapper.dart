import 'dart:convert';
import 'diff.dart';

class _ProtoField {
  final int number;
  final int wire;
  final Object value;
  const _ProtoField(this.number, this.wire, this.value);
}

class _ProtoReader {
  final List<int> bytes;
  int offset = 0;
  _ProtoReader(this.bytes);

  BigInt _varint() {
    var value = BigInt.zero;
    var shift = 0;
    while (offset < bytes.length) {
      final byte = bytes[offset++];
      value |= BigInt.from(byte & 0x7f) << shift;
      if ((byte & 0x80) == 0) return value;
      shift += 7;
      if (shift > 70) throw const FormatException('Invalid protobuf varint');
    }
    throw const FormatException('Truncated protobuf varint');
  }

  List<_ProtoField> readFields() {
    final result = <_ProtoField>[];
    while (offset < bytes.length) {
      final tag = _varint().toInt();
      final number = tag >> 3, wire = tag & 7;
      if (number == 0) throw const FormatException('Invalid protobuf field number 0');
      if (wire == 0) {
        result.add(_ProtoField(number, wire, _varint()));
      } else if (wire == 2) {
        final length = _varint().toInt();
        if (length < 0 || offset + length > bytes.length) {
          throw const FormatException('Invalid protobuf length');
        }
        result.add(_ProtoField(number, wire, bytes.sublist(offset, offset += length)));
      } else if (wire == 1 || wire == 5) {
        final length = wire == 1 ? 8 : 4;
        if (offset + length > bytes.length) throw const FormatException('Truncated protobuf fixed field');
        result.add(_ProtoField(number, wire, bytes.sublist(offset, offset += length)));
      } else {
        throw FormatException('Unsupported protobuf wire type $wire');
      }
    }
    return result;
  }
}

List<_ProtoField> _fields(List<int> bytes) => _ProtoReader(bytes).readFields();
List<Object> _all(List<_ProtoField> fields, int number, [int wire = 2]) =>
    fields.where((f) => f.number == number && f.wire == wire).map((f) => f.value).toList();
Object? _one(List<_ProtoField> fields, int number, [int wire = 2]) {
  final values = _all(fields, number, wire);
  return values.isEmpty ? null : values.last;
}
String _string(List<_ProtoField> fields, int number, [String fallback = '']) {
  final value = _one(fields, number);
  return value == null ? fallback : utf8.decode(value as List<int>);
}
String _integer(List<_ProtoField> fields, int number) =>
    (_one(fields, number, 0) as BigInt? ?? BigInt.zero).toString();

abstract final class ProtoIndexMapper {
  /// Decodes the compressed payload's decompressed Mihon NetworkExtensionStore.
  /// The root message's ExtensionList is field 101; ExtensionList.extensions is field 1.
  static List<ExtensionSnapshot> decodeSnapshots(List<int> decompressedBytes) {
    if (decompressedBytes.isEmpty) return const [];
    final root = _fields(decompressedBytes);
    final listBytes = _one(root, 101) as List<int>?;
    if (listBytes == null) {
      throw const FormatException('Not a Mihon NetworkExtensionStore: missing extensionList field 101');
    }
    final list = _fields(listBytes);
    return _all(list, 1).map((raw) {
      final extension = _fields(raw as List<int>);
      return ExtensionSnapshot(
        name: _string(extension, 1),
        packageName: _string(extension, 2),
        versionCode: _integer(extension, 5),
        versionName: _string(extension, 6),
      );
    }).toList(growable: false);
  }
}
