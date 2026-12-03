"""Create a web-sized derivative of the user-supplied Sketchfab GLB.

Usage: python optimize-earth.py SOURCE.glb assets/earth.glb
Preserves mesh, UVs, node transforms and attribution; resizes the embedded JPEG
and migrates its diffuse-only legacy spec/gloss material to core glTF PBR.
"""
import io
import json
import struct
import sys
from pathlib import Path
from PIL import Image

source, destination = map(Path, sys.argv[1:3])
raw = source.read_bytes()
magic, version, length = struct.unpack_from('<III', raw)
assert magic == 0x46546C67 and version == 2 and length == len(raw)
json_size, json_type = struct.unpack_from('<II', raw, 12)
assert json_type == 0x4E4F534A
doc = json.loads(raw[20:20 + json_size])
bin_size, bin_type = struct.unpack_from('<II', raw, 20 + json_size)
assert bin_type == 0x004E4942
binary = raw[28 + json_size:28 + json_size + bin_size]
image = doc['images'][0]
view = doc['bufferViews'][image['bufferView']]
offset = view.get('byteOffset', 0)
texture = Image.open(io.BytesIO(binary[offset:offset + view['byteLength']]))
original_size = texture.size
texture.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
output = io.BytesIO()
texture.convert('RGB').save(output, format='JPEG', quality=88, optimize=True)
chunks = []
cursor = 0
for index, current in enumerate(doc['bufferViews']):
    data = output.getvalue() if index == image['bufferView'] else binary[current.get('byteOffset', 0):current.get('byteOffset', 0) + current['byteLength']]
    current['byteOffset'] = cursor
    current['byteLength'] = len(data)
    padding = b'\0' * (-len(data) % 4)
    chunks.append(data + padding)
    cursor += len(data) + len(padding)
binary = b''.join(chunks)
doc['buffers'][0]['byteLength'] = len(binary)
for material in doc['materials']:
    legacy = material.get('extensions', {}).pop('KHR_materials_pbrSpecularGlossiness', None)
    if legacy:
        assert legacy.get('specularFactor') == [0, 0, 0]
        material['pbrMetallicRoughness'] = {'baseColorFactor': legacy['diffuseFactor'], 'baseColorTexture': legacy['diffuseTexture'], 'metallicFactor': 0, 'roughnessFactor': 1}
    if not material.get('extensions'):
        material.pop('extensions', None)
for field in ('extensionsRequired', 'extensionsUsed'):
    doc[field] = [v for v in doc.get(field, []) if v != 'KHR_materials_pbrSpecularGlossiness']
    if not doc[field]:
        doc.pop(field)
doc['asset'].setdefault('extras', {})['webAdaptation'] = 'Embedded JPEG resized to 2048px; diffuse-only material migrated to core glTF PBR. Geometry and UVs unchanged.'
encoded = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode()
encoded += b' ' * (-len(encoded) % 4)
result = struct.pack('<III', magic, version, 12 + 8 + len(encoded) + 8 + len(binary)) + struct.pack('<II', len(encoded), json_type) + encoded + struct.pack('<II', len(binary), bin_type) + binary
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_bytes(result)
print(json.dumps({'original_bytes': len(raw), 'web_bytes': len(result), 'original_texture': original_size, 'web_texture': texture.size}))
