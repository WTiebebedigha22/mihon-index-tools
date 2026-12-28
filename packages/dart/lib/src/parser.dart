import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
class IndexLoader {
  static Future<List<int>> loadBytes(String source) async {
    final uri = Uri.tryParse(source);
    if (uri != null && (uri.scheme == 'http' || uri.scheme == 'https')) {
      final response = await http.get(uri);
      if (response.statusCode != 200) throw HttpException('Fetch failed: ${response.statusCode} ${response.reasonPhrase}');
      return response.bodyBytes;
    }
    return File(source).readAsBytes();
  }
  static List<int> gunzipIfNeeded(List<int> bytes) => bytes.length >= 2 && bytes[0] == 0x1f && bytes[1] == 0x8b ? gzip.decode(bytes) : bytes;
  static dynamic decodeJson(List<int> bytes) => jsonDecode(utf8.decode(gunzipIfNeeded(bytes)));
}
