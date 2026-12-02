#!/usr/bin/env python3
"""Build or verify Favorable's Adaptive F graphics on macOS (Python 3 + sips)."""
import argparse
from pathlib import Path
import re
import struct
import subprocess
import tempfile
import xml.etree.ElementTree as ET
import zlib

ROOT = Path(__file__).resolve().parents[1]
BRAND = ROOT / 'brand/adaptive-f'
ASSETS = 'ios/App/App/Assets.xcassets'
NS = '{http://www.w3.org/2000/svg}'


def svg(view, body, size=None):
    dimensions = f' width="{size}" height="{size}"' if size else ''
    return f'<svg xmlns="{NS[1:-1]}"{dimensions} viewBox="{view}">{body}</svg>'


def path(element, extra=''):
    return f'<path{extra} d="{element.attrib["d"]}" fill="{element.attrib["fill"]}"/>'


def group(element, inner):
    return f'<g transform="{element.attrib["transform"]}">{inner}</g>'


def chunk(kind, body):
    return struct.pack('>I', len(body)) + kind + body + struct.pack('>I', zlib.crc32(kind + body))


def raster(body, view, size, temp):
    # sips renders SVG to top-down sRGB BGRA BMP. Check the format and opacity
    # before dropping alpha, so iOS and PWA exports have actual RGB PNG data.
    source, bmp = temp / 'source.svg', temp / 'raster.bmp'
    source.write_text(svg(view, body, size), encoding='utf-8')
    bmp.unlink(missing_ok=True)
    subprocess.run(['/usr/bin/sips', '-s', 'format', 'bmp', str(source), '--out', str(bmp)],
                   check=True, stdout=subprocess.DEVNULL)
    data = bmp.read_bytes()
    start, header, width, height, planes, bits, compression = struct.unpack_from('<IIiiHHI', data, 10)
    masks = struct.unpack_from('<4I', data, 54)
    if (data[:2], header, width, height, planes, bits, compression, masks, data[70:74]) != (
        b'BM', 124, size, -size, 1, 32, 3, (0xff0000, 0xff00, 0xff, 0xff000000), b'BGRs'
    ):
        raise ValueError('Unexpected sips BMP format')
    pixels = data[start: start + size * size * 4]
    if len(pixels) != size * size * 4 or pixels[3::4] != b'\xff' * (size * size):
        raise ValueError(f'Incomplete or transparent {size}px raster: {len(pixels)} bytes, '
                         f'{pixels[3::4].count(255)} opaque pixels')
    raw = bytearray()
    for row_start in range(0, len(pixels), size * 4):
        row = pixels[row_start: row_start + size * 4]
        rgb = bytearray(size * 3)
        rgb[0::3], rgb[1::3], rgb[2::3] = row[2::4], row[1::4], row[0::4]
        raw.extend(b'\0' + rgb)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
            + chunk(b'sRGB', b'\0') + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def ico(frames):
    header = struct.pack('<HHH', 0, 1, len(frames))
    offset = len(header) + 16 * len(frames)
    for size, data in frames:
        header += struct.pack('<BBBBHHII', size, size, 0, 0, 1, 24, len(data), offset)
        offset += len(data)
    return header + b''.join(data for _, data in frames)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='compare generated output without writing')
    args = parser.parse_args()
    concept = list(ET.parse(BRAND / 'approved-concept.svg').getroot())
    # Select named visual regions of the approved, retained concept board.
    by_transform = {node.get('transform'): node for node in concept if node.get('transform')}
    lockup = by_transform['translate(35 167) scale(0.64583333)']
    word = by_transform['translate(71 190) scale(0.33000000)']
    tile, icon = by_transform['translate(212 148) scale(0.73000000)']
    master = ''.join(map(path, icon))
    if [p.attrib for p in icon] != [p.attrib for p in lockup]:
        raise ValueError('The lockup and tile do not use the same approved mark')
    tiny = {}
    for theme, transform in [('light', 'translate(368 178) scale(1.00000000)'),
                             ('dark', 'translate(779 178) scale(1.00000000)')]:
        elements = ET.parse(BRAND / f'favicon-{theme}.svg').getroot().findall(f'{NS}path')
        if [p.attrib for p in elements] != [p.attrib for p in by_transform[transform]]:
            raise ValueError(f'The {theme} favicon differs from the approved geometry/palette')
        tiny[theme] = ''.join(map(path, elements))

    art = group(lockup, path(lockup[0]) + path(lockup[1], ' class="logo-beat"'))
    art += group(word, path(word))
    header = ('<div class="logo"><span class="logo-label">Favorable</span>'
              '<svg class="logo-art" viewBox="38 163 174 34" width="174" height="34" '
              f'aria-hidden="true" focusable="false">{art}</svg></div>')
    original_html = (ROOT / 'index.html').read_bytes()
    if original_html.count(b'<div class="logo">') != 1:
        raise ValueError('Expected exactly one Home logo')
    html = re.sub(rb'<div class="logo">.*?</div>', header.encode(), original_html, count=1, flags=re.S)
    # Only a tracked fixture is part of this checkout's build contract.
    mirror = 'tests/fixtures/friday_app_2026-07-12.html'
    dest = ROOT / mirror
    if not args.check and dest.exists() and dest.read_bytes() not in (original_html, html):
        raise ValueError(f'HTML mirror differs from the original and generated HTML: {dest}')
    outputs = {'index.html': html, mirror: html}

    def background(color, extent=100):
        return f'<rect width="{extent}" height="{extent}" fill="{color}"/>'

    sage = background(tile.attrib['fill'])
    square = sage + group(icon, master)
    # Fit the mark entirely inside the central 40%-radius safe circle, even
    # using the corners of its full path bounding box (8,6)…(42,42).
    maskable = sage + f'<g transform="translate(26 26)">{master}</g>'
    rounded = f'<path d="{tile.attrib["d"]}" fill="{tile.attrib["fill"]}"/>' + group(icon, master)
    splash = background('#0B0F1A', 2732) + f'<g transform="translate(1110 1110) scale(5.12)">{rounded}</g>'

    with tempfile.TemporaryDirectory(prefix='favorable-adaptive-f-') as tmp:
        temp = Path(tmp)
        for name, size in [('apple-touch-icon', 180), ('icon-192', 192), ('icon-512', 512)]:
            outputs[f'icons/{name}.png'] = raster(square, '0 0 100 100', size, temp)
        outputs['icons/icon-maskable-512.png'] = raster(maskable, '0 0 100 100', 512, temp)
        outputs[f'{ASSETS}/AppIcon.appiconset/AppIcon-512@2x.png'] = raster(square, '0 0 100 100', 1024, temp)
        splash_png = raster(splash, '0 0 2732 2732', 2732, temp)
        for suffix in ('', '-1', '-2'):
            outputs[f'{ASSETS}/Splash.imageset/splash-2732x2732{suffix}.png'] = splash_png
        # Neutral opaque tile keeps the dedicated 16px glyph legible on either
        # browser-chrome theme; larger frames use the approved full mark.
        frames = [(16, raster(background(tile.attrib['fill'], 16) + tiny['light'], '0 0 16 16', 16, temp))]
        frames += [(size, raster(square, '0 0 100 100', size, temp)) for size in (32, 48)]
        outputs['icons/favicon.ico'] = ico(frames)

    mismatches = []
    for name, data in outputs.items():
        dest = ROOT / name
        if args.check:
            if not dest.is_file() or dest.read_bytes() != data:
                mismatches.append(name)
        else:
            dest.write_bytes(data)
    if mismatches:
        raise SystemExit('Generated bytes differ: ' + ', '.join(mismatches))
    print(f'{"Verified" if args.check else "Generated"} {len(outputs)} Adaptive F outputs')


if __name__ == '__main__':
    main()
