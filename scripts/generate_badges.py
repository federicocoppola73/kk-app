#!/usr/bin/env python3
"""Genera i PNG 360x360 dei badge a livelli (bronzo, argento, oro) in stile "mix":
scudo dritto, contorno blu scuro sottile, ombra netta, icona a tratto. Serve rsvg-convert.
Uso: python3 scripts/generate_badges.py   (scrive in assets/ui/badges/)"""
import math, subprocess, sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'ui' / 'badges'
TIERS = {'bronze': '#C98A4B', 'silver': '#C7CED6', 'gold': '#FFD21F'}
NAVY, BG = '#011630', '#012047'
OUTER = 'M60 6 L108 30 V74 C108 96 84 112 60 118 C36 112 12 96 12 74 V30 Z'
INNER = 'M60 16 L99 36 V73 C99 90 80 103 60 109 C40 103 21 90 21 73 V36 Z'


def star(cx, cy, r, inner=0.45):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rad = r if i % 2 == 0 else r * inner
        pts.append(f'{cx + rad * math.cos(a):.1f} {cy + rad * math.sin(a):.1f}')
    return 'M' + ' L'.join(pts) + ' Z'


PODIUM = 'M38 84 V64 H53 V52 H67 V68 H82 V84 Z M53 64 V84 M67 68 V84'
ICONS = {
    # Player ID: busto di giocatore
    'scout': '<circle cx="60" cy="48" r="9"/><path d="M42 84 C42 66 78 66 78 84"/>',
    # Club ID: stemma con stella
    'president': f'<path d="M46 40 H74 V62 C74 72 67 79 60 83 C53 79 46 72 46 62 Z"/><path d="{star(60, 58, 8)}"/>',
    # Stadium ID: stadio visto dall'alto
    'groundhopper': '<path d="M36 56 V68 C36 79 84 79 84 68 V56"/><ellipse cx="60" cy="56" rx="24" ry="10"/><ellipse cx="60" cy="56" rx="11" ry="4"/>',
    # Career Path: percorso con tappa finale
    'detective': '<circle cx="44" cy="78" r="4"/><path d="M44 72 C44 58 76 66 76 52"/><circle cx="76" cy="44" r="5"/>',
    # Cup ID: coppa
    'cupking': '<path d="M48 40 H72 V54 C72 64 66 69 60 69 C54 69 48 64 48 54 Z"/><path d="M48 45 H41 V52 C41 57 45 59 49 59"/><path d="M72 45 H79 V52 C79 57 75 59 71 59"/><path d="M60 69 V77"/><path d="M51 82 H69"/>',
    # Chrono Player: cronometro
    'timekeeper': '<circle cx="60" cy="64" r="19"/><path d="M60 64 V53 M54 38 H66 M60 38 V45"/>',
    # Chrono Club & Stadium: clessidra
    'historian': '<path d="M46 40 H74 M46 84 H74"/><path d="M50 40 V46 C50 54 60 58 60 62 C60 66 50 70 50 78 V84 M70 40 V46 C70 54 60 58 60 62 C60 66 70 70 70 78 V84"/>',
    # Tornei: podio, con il sole (weekend) o la stella (settimana)
    'weekendpodium': f'<path d="{PODIUM}"/><circle cx="60" cy="39" r="5"/>',
    'weekpodium': f'<path d="{PODIUM}"/><path d="{star(60, 39, 7.5)}"/>',
}


def svg(icon: str, color: str) -> str:
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="-8 -8 136 136">
<path d="{OUTER}" transform="translate(4 4)" fill="{NAVY}"/>
<path d="{OUTER}" stroke="{NAVY}" stroke-width="3" stroke-linejoin="round" fill="{color}"/>
<path d="{INNER}" fill="{BG}"/>
<g fill="none" stroke="{color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">{icon}</g>
</svg>'''


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for badge, icon in ICONS.items():
        for tier, color in TIERS.items():
            target = OUT / f'badge_{badge}_{tier}.png'
            subprocess.run(['rsvg-convert', '-w', '360', '-h', '360', '-o', str(target)], input=svg(icon, color).encode(), check=True)
            print('ok', target.name)


if __name__ == '__main__':
    sys.exit(main())
