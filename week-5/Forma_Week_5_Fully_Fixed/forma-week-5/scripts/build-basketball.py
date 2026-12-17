import base64
import json
import math
import struct
from pathlib import Path

positions, normals, colors, indices = [], [], [], []
rows, columns = 64, 96
for row in range(rows + 1):
    phi = math.pi * row / rows
    for col in range(columns + 1):
        theta = 2 * math.pi * col / columns
        x, y, z = math.sin(phi)*math.cos(theta), math.cos(phi), math.sin(phi)*math.sin(theta)
        positions.extend([x, y, z])
        normals.extend([x, y, z])
        seam = min(abs(x), abs(y), abs(z), abs(x + z) / math.sqrt(2)) < 0.022
        colors.extend([0.025, 0.018, 0.014] if seam else [0.62, 0.22, 0.055])
for row in range(rows):
    for col in range(columns):
        a = row * (columns + 1) + col
        b = a + columns + 1
        indices.extend([a, a+1, b, a+1, b+1, b])
buffer = bytearray()
views, accessors = [], []
for values, fmt, kind, dimension in [
    (positions, 'f', 5126, 'VEC3'), (normals, 'f', 5126, 'VEC3'),
    (colors, 'f', 5126, 'VEC3'), (indices, 'H', 5123, 'SCALAR')
]:
    start = len(buffer)
    buffer.extend(struct.pack('<' + fmt * len(values), *values))
    views.append({'buffer': 0, 'byteOffset': start, 'byteLength': len(buffer)-start})
    accessors.append({'bufferView': len(views)-1, 'componentType': kind,
                      'count': len(values)//(3 if dimension == 'VEC3' else 1),
                      'type': dimension})
accessors[0].update(min=[-1,-1,-1], max=[1,1,1])
model = {
    'asset': {'version':'2.0', 'generator':'Forma original basketball mesh'},
    'scene':0, 'scenes':[{'nodes':[0]}], 'nodes':[{'mesh':0}],
    'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2},
                             'indices':3,'material':0}]}],
    'materials':[{'pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':0.9}}],
    'buffers':[{'byteLength':len(buffer), 'uri':'data:application/octet-stream;base64,'+
                base64.b64encode(buffer).decode()}],
    'bufferViews':views, 'accessors':accessors
}
root = Path(__file__).resolve().parents[1]
(root/'public/models/basketball.gltf').write_text(json.dumps(model,separators=(',',':')))
