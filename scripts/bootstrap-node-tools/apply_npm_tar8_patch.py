"""Apply the pinned, private npm/pacote/libnpmdiff tar8 source adaptations.

This module is used only after the existing official npm integrity and parser
repacking checks. Patch sources, original files, licences and package contracts
are checked before producing a deterministic archive. No network request occurs.
"""
from __future__ import annotations

import base64
import gzip
import hashlib
import io
import json
from pathlib import Path
import tarfile

REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
SOURCE_DIR = REPOSITORY_ROOT / "vendor/npm-tar8"
MANIFEST_SHA256 = "914b5a26e437947fbfc199e1c7e8edb0a350cff722425033d5267cd845b98bea"


def _hash(data):
    return hashlib.sha256(data).hexdigest()


def _read_checked(root, relative, expected):
    if not relative or "\\" in relative or any(part in {"", ".", ".."} for part in relative.split("/")):
        raise RuntimeError("noncanonical tar8 source path")
    path = root / relative
    current = root
    for component in Path(relative).parts:
        current = current / component
        if current.is_symlink():
            raise RuntimeError("symlink tar8 source component: " + relative)
        if current != path and not current.is_dir():
            raise RuntimeError("missing tar8 source directory: " + relative)
    if not path.is_file():
        raise RuntimeError("missing tar8 source: " + relative)
    if not path.resolve().is_relative_to(root.resolve()):
        raise RuntimeError("tar8 source escapes its approved directory")
    data = path.read_bytes()
    if _hash(data) != expected:
        raise RuntimeError("tar8 source digest mismatch: " + relative)
    return data


def patch_sources():
    root = SOURCE_DIR
    for directory in (REPOSITORY_ROOT, REPOSITORY_ROOT / "vendor", root):
        if directory.is_symlink() or not directory.is_dir():
            raise RuntimeError("tar8 source ancestry must contain real directories")
    if not root.resolve().is_relative_to(REPOSITORY_ROOT.resolve()):
        raise RuntimeError("tar8 source root escapes its repository")
    manifest_data = _read_checked(root, "manifest.json", MANIFEST_SHA256)
    manifest = json.loads(manifest_data)
    files = {
        record["asset"]: _read_checked(root, record["asset"], record["after_sha256"])
        for record in manifest["patches"]
    }
    files["pacote/package.json"] = _read_checked(
        root, "pacote/package.json", manifest["pacote_manifest_sha256"]
    )
    source = manifest["pacote_source"]
    files[source["archive"]] = _read_checked(root, source["archive"], source["sha256"])
    integrity = "sha512-" + base64.b64encode(
        hashlib.sha512(files[source["archive"]]).digest()
    ).decode("ascii")
    if integrity != source["integrity"]:
        raise RuntimeError("pacote registry archive SRI mismatch")
    for name, expected in manifest["licenses"].items():
        _read_checked(root, name, expected)
    return manifest, files


def _members(data):
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as source:
        result = {}
        for member in source.getmembers():
            if member.name in result:
                raise RuntimeError("duplicate archive member: " + member.name)
            content = source.extractfile(member).read() if member.isfile() else None
            result[member.name] = (member, content)
        return result


def _package_name(path, index):
    name = path[index + 1]
    if name.startswith("@") and index + 2 < len(path):
        name += "/" + path[index + 2]
    return name


def apply_tar8_patch(data):
    manifest, files = patch_sources()
    if _hash(data) != manifest["base_repacked_npm_sha256"]:
        raise RuntimeError("tar8 patch requires the exact reviewed npm repack")
    original = _members(data)
    pacote = _members(files[manifest["pacote_source"]["archive"]])
    official_pacote = json.loads(pacote["package/package.json"][1])
    patched_pacote = json.loads(files["pacote/package.json"])
    if official_pacote["version"] != "22.0.2" or patched_pacote["version"] != "22.0.2":
        raise RuntimeError("pacote package identity drifted")
    for key in official_pacote.keys() | patched_pacote.keys():
        if key != "dependencies" and official_pacote.get(key) != patched_pacote.get(key):
            raise RuntimeError("unexpected pacote manifest change: " + key)
    before = official_pacote["dependencies"]
    after = patched_pacote["dependencies"]
    if ({k:v for k,v in before.items() if k != "tar"} !=
            {k:v for k,v in after.items() if k != "tar"} or after["tar"] != "^8.1.6"):
        raise RuntimeError("unexpected pacote dependency contract change")
    exposed = {name: after[name] for name in (
        "@npmcli/package-json", "@npmcli/run-script", "cacache",
        "npm-packlist", "npm-registry-fetch",
    )}
    exposed.update({"tar": "^8.1.6", "node-gyp": "^13.2.0"})

    def removed(path):
        parts = path.rstrip("/").split("/")
        return any(part == "node_modules" and index + 1 < len(parts)
                   and _package_name(parts, index) in exposed
                   for index, part in enumerate(parts))

    output = {name: value for name, value in original.items()
              if not removed(name) and not name.startswith("package/node_modules/pacote/")
              and name != "package/node_modules/pacote"}

    def put(path, content, mode=0o644):
        info = tarfile.TarInfo(path)
        info.mode = mode
        info.size = len(content)
        output[path] = (info, content)

    for path, (info, content) in pacote.items():
        if info.isfile():
            put("package/node_modules/pacote/" + path.removeprefix("package/"), content, info.mode)
    for record in manifest["patches"]:
        target = "package/" + record["target"]
        if target not in output or output[target][1] is None:
            raise RuntimeError("missing original tar8 consumer source: " + target)
        if _hash(output[target][1]) != record["before_sha256"]:
            raise RuntimeError("tar8 consumer source drift: " + target)
        put(target, files[record["asset"]], output[target][0].mode)
    put("package/node_modules/pacote/package.json", files["pacote/package.json"])

    npm = json.loads(output["package/package.json"][1])
    if (npm.get("name"), npm.get("version")) != ("npm", "12.2.3"):
        raise RuntimeError("npm patch identity drift")
    npm["dependencies"].update(exposed)
    npm["dependencies"]["pacote"] = "^22.0.2"
    npm["bundleDependencies"] = [name for name in npm["bundleDependencies"] if name not in exposed]
    npm["kairosSourcePatch"] = {
        "scope": "Private source-qualified tar8 prototype; not an upstream release",
        "npmUpstreamVersion": "12.2.3",
        "npmTar8AdaptationCommit": "37ea4301ec684c531363f013af1e1ecb686361c9",
        "pacoteTar8AdaptationCommit": "b38a5220a17314701be05f2f10590aa82911f9ea",
    }
    put("package/package.json", (json.dumps(npm, indent=2) + "\n").encode())
    diff = json.loads(output["package/node_modules/libnpmdiff/package.json"][1])
    if (diff.get("name"), diff.get("version")) != ("libnpmdiff", "9.0.5"):
        raise RuntimeError("libnpmdiff patch identity drift")
    diff["dependencies"].update(tar="^8.1.6", pacote="^22.0.2")
    put("package/node_modules/libnpmdiff/package.json", (json.dumps(diff, indent=2) + "\n").encode())
    # Provenance records shipped inside the private bundle are themselves pinned
    # as part of the final archive integrity and installed-source validation.
    put("package/KAIROS_SOURCE_PATCHES.json", (json.dumps(manifest["archive_provenance"], indent=2) + "\n").encode())
    if any(removed(path) or "/node_modules/tar/" in path for path in output):
        raise RuntimeError("patched npm still embeds replaced dependencies")
    buffer = io.BytesIO()
    with gzip.GzipFile(fileobj=buffer, mode="wb", mtime=0, compresslevel=9) as gz:
        with tarfile.open(fileobj=gz, mode="w", format=tarfile.PAX_FORMAT) as target:
            for path, (original_info, content) in sorted(output.items()):
                info = tarfile.TarInfo(path)
                info.mode, info.type, info.linkname = original_info.mode, original_info.type, original_info.linkname
                info.size = len(content) if content is not None else original_info.size
                target.addfile(info, io.BytesIO(content) if content is not None else None)
    return buffer.getvalue()
