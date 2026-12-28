class ExtensionSnapshot {
  final String name, packageName, versionCode, versionName;
  const ExtensionSnapshot({required this.name, required this.packageName, required this.versionCode, required this.versionName});
}
class ExtensionVersionChange {
  final String packageName, name, fromVersion, toVersion, fromCode, toCode;
  const ExtensionVersionChange({required this.packageName, required this.name, required this.fromVersion, required this.toVersion, required this.fromCode, required this.toCode});
}
class IndexDiffResult {
  final List<ExtensionSnapshot> added, removed;
  final List<ExtensionVersionChange> updated;
  final int unchangedCount;
  const IndexDiffResult({required this.added, required this.removed, required this.updated, required this.unchangedCount});
}
IndexDiffResult diffExtensionIndexes(List<ExtensionSnapshot> previous, List<ExtensionSnapshot> next) {
  final oldMap = {for (final e in previous) e.packageName: e};
  final newMap = {for (final e in next) e.packageName: e};
  final added = <ExtensionSnapshot>[], removed = <ExtensionSnapshot>[];
  final updated = <ExtensionVersionChange>[];
  var unchanged = 0;
  for (final entry in newMap.entries) {
    final old = oldMap[entry.key], current = entry.value;
    if (old == null) { added.add(current); }
    else if (old.versionCode != current.versionCode || old.versionName != current.versionName) {
      updated.add(ExtensionVersionChange(packageName: entry.key, name: current.name, fromVersion: old.versionName, toVersion: current.versionName, fromCode: old.versionCode, toCode: current.versionCode));
    } else { unchanged++; }
  }
  for (final entry in oldMap.entries) { if (!newMap.containsKey(entry.key)) removed.add(entry.value); }
  return IndexDiffResult(added: added, removed: removed, updated: updated, unchangedCount: unchanged);
}
