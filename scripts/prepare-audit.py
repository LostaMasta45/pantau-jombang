"""Import the existing public-camera audit; never infer missing map positions."""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
raw = json.loads((ROOT / 'data/audit.json').read_text(encoding='utf-8'))
frames = ROOT.parent / 'Pojok-Aqiqah/.local/cctv-jombang/frames'
output = []
for camera in raw['cameras']:
    mid = camera['monitor']
    entries = [e for e in raw['v2Entries'] if e['monitor'] == mid]
    points = sorted({(float(e['lat']), float(e['lng'])) for e in entries})
    status = 'source' if len(points) == 1 else 'conflict' if points else 'missing'
    name = camera.get('nameV1') or camera['namesV2'][0]
    name = name.replace('Playgorund', 'Playground').replace('Dimpang', 'Simpang').replace('Sealatan', 'Selatan').replace('Alun2', 'Alun-alun').replace('Sma ', 'SMA ')
    if camera.get('groupV1') == 'Alun-Alun Jombang': name = 'Alun-alun · ' + name
    category = camera.get('categoryV2') or ('Jalan Perkotaan' if camera.get('groupV1') == 'Jalan Wachid Hasyim' else 'Area Publik')
    captured = camera['probe']['checkedAt']
    if mid == 96: captured = raw['qualityProbes']['hd96']['checkedAt']
    if mid == 98: captured = raw['qualityProbes']['width1920_98']['checkedAt']
    snapshot = None
    source = frames / f'{mid}.jpg'
    if camera['observedStatus'] == 'scene_received' and source.exists():
        img = Image.open(source).convert('RGB')
        img.thumbnail((1280, 960))
        img.save(ROOT / f'public/snapshots/{mid}.webp', 'WEBP', quality=82, method=6)
        snapshot = {'url': f'/snapshots/{mid}.webp', 'capturedAt': captured, 'width': img.width, 'height': img.height}
    output.append({'id': mid, 'name': name, 'aliases': camera['namesV2'], 'category': category,
                   'resolution': camera['deliveredResolution'], 'auditStatus': camera['observedStatus'],
                   'auditDate': camera['probe']['checkedAt'], 'positionStatus': status,
                   'position': {'lat': points[0][0], 'lng': points[0][1]} if status == 'source' else None,
                   'positionCandidates': [{'lat': lat, 'lng': lng} for lat, lng in points], 'snapshot': snapshot})
(ROOT / 'data/cameras.json').write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps({'cameras': len(output), 'mapped': sum(c['positionStatus'] == 'source' for c in output),
                  'conflicts': sum(c['positionStatus'] == 'conflict' for c in output),
                  'missing': sum(c['positionStatus'] == 'missing' for c in output),
                  'snapshots': sum(c['snapshot'] is not None for c in output)}))
