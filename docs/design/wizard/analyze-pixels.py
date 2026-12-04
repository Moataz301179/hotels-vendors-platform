from PIL import Image, ImageChops
import json, os, sys

base = os.path.dirname(os.path.abspath(__file__))
shots = os.path.join(base, 'shots')
metrics = json.load(open(os.path.join(base, 'visual-metrics.json'), encoding='utf-8'))

result = {'checks': [], 'issues': []}

def ink_pixels(im, band):
    im = im.convert('RGB')
    x0, y0, x1, y1 = band
    x0 = max(0, x0); y0 = max(0, y0)
    x1 = min(im.width, x1); y1 = min(im.height, y1)
    px = im.load()
    xs = []
    count = 0
    labels = set()
    for y in range(y0, y1):
        for x in range(x0, x1):
            r, g, b = px[x, y]
            labels.add((r, g, b))
            if max(r, g, b) > 120:
                xs.append(x)
                count += 1
    return count, (min(xs) if xs else None), (max(xs) if xs else None), len(labels)

def diff_fraction(a, b):
    a = Image.open(a).convert('RGB')
    b = Image.open(b).convert('RGB')
    if a.size != b.size:
        return None
    d = ImageChops.difference(a, b)
    hist = d.convert('L').histogram()
    changed = sum(hist[16:])
    total = a.width * a.height
    return changed / total

# map mobile metrics
en = {(m['track'], m['screen']): m for m in metrics['screens'] if m['locale'] == 'en' and m['phone']['w'] <= 392}
ar = {(m['track'], m['screen']): m for m in metrics['screens'] if m['locale'] == 'ar' and m['phone']['w'] <= 392}

for track in ['supplier', 'hotel']:
    for screen in ['hook', 'name', 'role', 'approve', 'account', 'sms', 'verified']:
        suffix = '4-approve-no' if screen == 'approve' else f'{["hook","name","role","approve","account","sms","verified"].index(screen)+1}-{screen}'
        en_path = os.path.join(shots, f'mobile-{track}-{suffix}.png')
        ar_path = os.path.join(shots, f'rtl-mobile-{track}-{suffix}.png')
        for path in [en_path, ar_path]:
            if not os.path.exists(path):
                result['issues'].append('missing ' + path)
        if not os.path.exists(en_path) or not os.path.exists(ar_path):
            continue
        ien = Image.open(en_path)
        iar = Image.open(ar_path)
        rec = {'track': track, 'screen': screen, 'enSize': ien.size, 'arSize': iar.size}
        if ien.size != (390, 844) or iar.size != (390, 844):
            result['issues'].append(f'{track}/{screen}: unexpected size {ien.size} {iar.size}')
        # non-blank
        ec, ex0, ex1, ecolors = ink_pixels(ien, (0, 0, ien.width, ien.height))
        ac, ax0, ax1, acolors = ink_pixels(iar, (0, 0, iar.width, iar.height))
        rec['enInk'] = ec; rec['arInk'] = ac; rec['enColors'] = ecolors; rec['arColors'] = acolors
        if ac < 500:
            result['issues'].append(f'{track}/{screen}: Arabic screenshot nearly blank ({ac} ink px)')
        # h1 alignment
        me = en[(track, screen)]; ma = ar[(track, screen)]
        for tag, m, im in [('en', me, ien), ('ar', ma, iar)]:
            h = m['h1Rect']
            band = (m['phone']['x'], h['y'] - 2, m['phone']['x'] + m['phone']['w'], h['y'] + h['h'] + 2)
            count, mn, mx, colors = ink_pixels(im, band)
            rec[tag + 'H1Ink'] = count
            rec[tag + 'H1LeftMargin'] = None if mn is None else mn - m['phone']['x']
            rec[tag + 'H1RightMargin'] = None if mx is None else (m['phone']['x'] + m['phone']['w'] - 1 - mx)
            rec[tag + 'H1Align'] = m['h1Align']
            rec[tag + 'H1Direction'] = m['h1Direction']
            rec[tag + 'H1Font'] = m['h1Font']
            if count < 100:
                result['issues'].append(f'{track}/{screen}/{tag}: h1 band has little ink ({count})')
        if rec['enH1LeftMargin'] is None or rec['arH1RightMargin'] is None:
            result['issues'].append(f'{track}/{screen}: could not measure h1 ink margins')
        else:
            if rec['enH1LeftMargin'] > 44:
                result['issues'].append(f'{track}/{screen}: EN h1 not left-aligned, left margin {rec["enH1LeftMargin"]}')
            if rec['arH1RightMargin'] > 44:
                result['issues'].append(f'{track}/{screen}: AR h1 not right-aligned, right margin {rec["arH1RightMargin"]}')
        # en vs ar difference
        frac = diff_fraction(en_path, ar_path)
        rec['enArDiffFraction'] = round(frac, 4) if frac is not None else None
        if frac is not None and frac < 0.01:
            result['issues'].append(f'{track}/{screen}: EN and AR screenshots nearly identical ({frac:.4f}); Arabic may not be rendering')
        result['checks'].append(rec)

json.dump(result, open(os.path.join(base, 'pixel-audit.json'), 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
print('checks:', len(result['checks']), 'issues:', len(result['issues']))
for i in result['issues']:
    print('ISSUE', i)
for r in result['checks']:
    print(f"{r['track']}/{r['screen']}: enLeft={r.get('enH1LeftMargin')} arRight={r.get('arH1RightMargin')} enInk={r['enInk']} arInk={r['arInk']} diff={r.get('enArDiffFraction')} arFont={r.get('arH1Font')}")
