import hashlib
import json
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
products = json.loads((root/'src/data/products.json').read_text())
complete, missing, invalid = [], [], []
for product in products:
    refs = product.get('images', [])
    hashes = []
    for ref in refs:
        try:
            path = root/'public'/ref.lstrip('/')
            with Image.open(path) as image:
                image.load()
                decoded = image.convert('RGBA')
                hashes.append(hashlib.sha256(decoded.tobytes()).hexdigest())
        except Exception as error:
            invalid.append({'id':product['id'], 'file':ref, 'error':str(error)})
    if len(set(refs)) >= 2 and len(set(hashes)) >= 2:
        complete.append(product['id'])
    else:
        missing.append({'id':product['id'], 'title':product['title']})
report = {'total':len(products), 'complete':len(complete), 'missing':missing,
          'invalid':invalid, 'method':'Pillow decode and decoded-pixel SHA-256'}
(root/'media-audit.json').write_text(json.dumps(report, indent=2)+'\n')
print(json.dumps(report, indent=2))
if invalid or ('--strict' in sys.argv and missing):
    sys.exit(1)
