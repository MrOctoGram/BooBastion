# Erzeugt drei Icon-Entwürfe als SVG (512x512)
INK = "#0e0a10"
BONE = "#ece4d4"
RED = "#c0182f"
DEFS = f"""
<defs>
 <radialGradient id="sky" cx="68%" cy="28%" r="85%">
  <stop offset="0" stop-color="#4a3a58"/><stop offset=".45" stop-color="#231a2c"/><stop offset="1" stop-color="#0b090e"/>
 </radialGradient>
 <radialGradient id="moon" cx="40%" cy="38%" r="65%">
  <stop offset="0" stop-color="#fbf5e6"/><stop offset="1" stop-color="#cfc3a8"/>
 </radialGradient>
 <radialGradient id="moonglow" cx="50%" cy="50%" r="50%">
  <stop offset="0" stop-color="#e8dcc0" stop-opacity=".35"/><stop offset="1" stop-color="#e8dcc0" stop-opacity="0"/>
 </radialGradient>
 <radialGradient id="redglow" cx="50%" cy="50%" r="50%">
  <stop offset="0" stop-color="#ff3b4e" stop-opacity=".75"/><stop offset="1" stop-color="#ff3b4e" stop-opacity="0"/>
 </radialGradient>
 <radialGradient id="goldglow" cx="50%" cy="50%" r="50%">
  <stop offset="0" stop-color="#f2c76b" stop-opacity=".55"/><stop offset="1" stop-color="#f2c76b" stop-opacity="0"/>
 </radialGradient>
 <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#3b3046"/><stop offset=".7" stop-color="#2a2132"/><stop offset="1" stop-color="#1b1520"/>
 </linearGradient>
 <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#211a27"/><stop offset="1" stop-color="#140f18"/>
 </linearGradient>
 <radialGradient id="glass" cx="45%" cy="35%" r="75%">
  <stop offset="0" stop-color="#5d6b80"/><stop offset=".6" stop-color="#2b3344"/><stop offset="1" stop-color="#151a24"/>
 </radialGradient>
 <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#c9a45c"/><stop offset=".5" stop-color="#8a6a32"/><stop offset="1" stop-color="#4d3a1a"/>
 </linearGradient>
 <radialGradient id="face" cx="45%" cy="35%" r="70%">
  <stop offset="0" stop-color="#f4f1ea"/><stop offset=".7" stop-color="#c9d3de"/><stop offset="1" stop-color="#8e9cb0"/>
 </radialGradient>
 <radialGradient id="ghostaura" cx="50%" cy="45%" r="50%">
  <stop offset="0" stop-color="#bcd2ea" stop-opacity=".45"/><stop offset="1" stop-color="#bcd2ea" stop-opacity="0"/>
 </radialGradient>
 <radialGradient id="eyeglow" cx="50%" cy="50%" r="50%">
  <stop offset="0" stop-color="#c8f4ff" stop-opacity=".9"/><stop offset="1" stop-color="#7fd6ff" stop-opacity="0"/>
 </radialGradient>
 <radialGradient id="vign" cx="50%" cy="50%" r="72%">
  <stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/>
 </radialGradient>
</defs>"""

def win(x, y, w, h, kind="dark"):
    """Spitzbogenfenster; kind: dark, gold, red"""
    fill = {"dark": "#120e16", "gold": "#f0c66a", "red": "#ff4a55"}[kind]
    r = w / 2
    s = ""
    if kind != "dark":
        g = "goldglow" if kind == "gold" else "redglow"
        s += f'<ellipse cx="{x+r}" cy="{y+h/2}" rx="{w*1.9}" ry="{h*1.2}" fill="url(#{g})"/>'
    s += (f'<path d="M{x} {y+h} V{y+r} Q{x} {y} {x+r} {y-r*0.5} Q{x+w} {y} {x+w} {y+r} V{y+h} Z" '
          f'fill="{fill}" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>')
    if kind != "dark":
        s += f'<path d="M{x+r} {y-r*0.3} V{y+h} M{x} {y+h*0.55} H{x+w}" stroke="{INK}" stroke-width="3.5"/>'
    return s

def villa(t="", lit_red=True):
    """Herrenhaus mit Turm; in 512er Koordinaten, Boden bei y=440"""
    s = f'<g transform="{t}" stroke-linejoin="round">'
    # Seitenflügel rechts
    s += f'<path d="M330 300 L420 300 L420 440 L330 440 Z" fill="url(#wall)" stroke="{INK}" stroke-width="9"/>'
    s += f'<path d="M318 304 L375 245 L432 304 Z" fill="url(#roof)" stroke="{INK}" stroke-width="9"/>'
    s += win(358, 330, 34, 60, "dark")
    # Hauptbau
    s += f'<path d="M170 270 L345 270 L345 440 L170 440 Z" fill="url(#wall)" stroke="{INK}" stroke-width="9"/>'
    s += f'<path d="M155 276 L257 178 L360 276 Z" fill="url(#roof)" stroke="{INK}" stroke-width="9"/>'
    s += f'<circle cx="257" cy="236" r="17" fill="#f0c66a" stroke="{INK}" stroke-width="6"/>'
    s += f'<path d="M257 219 V253 M240 236 H274" stroke="{INK}" stroke-width="3.5"/>'
    s += win(196, 300, 34, 56, "gold") + win(286, 300, 34, 56, "dark")
    # Tür
    s += f'<path d="M232 440 V392 Q232 362 257 362 Q282 362 282 392 V440 Z" fill="#120e16" stroke="{INK}" stroke-width="7"/>'
    s += f'<path d="M222 440 H292 V448 H222 Z" fill="#3b3046" stroke="{INK}" stroke-width="5"/>'
    # Turm links
    s += f'<path d="M88 200 L160 200 L160 440 L88 440 Z" fill="url(#wall)" stroke="{INK}" stroke-width="9"/>'
    s += f'<path d="M76 206 L124 92 L172 206 Z" fill="url(#roof)" stroke="{INK}" stroke-width="9"/>'
    s += f'<path d="M124 92 V62" stroke="{INK}" stroke-width="6"/><path d="M124 64 L146 72 L124 80 Z" fill="{RED}" stroke="{INK}" stroke-width="4"/>'
    s += win(108, 226, 32, 54, "red" if lit_red else "gold")
    s += win(108, 320, 32, 54, "dark")
    # Steinkanten (Schraffur)
    for y in (300, 340, 380, 420):
        s += f'<path d="M92 {y} h10 M150 {y+12} h8 M174 {y+8} h10 M334 {y} h8 M410 {y+14} h8" stroke="#0e0a10" stroke-width="3" opacity=".7"/>'
    # Randlicht vom Mond rechts
    s += f'<path d="M345 276 V440 M420 304 V440 M160 206 V440" stroke="#9c8fb0" stroke-width="3" opacity=".8"/>'
    s += f'<path d="M174 276 H341 V292 H174 Z M92 206 H156 V220 H92 Z M334 304 H416 V316 H334 Z" fill="#0e0a10" opacity=".55"/>'
    for i in range(7):
        s += f'<path d="M{176+i*4} {300+i*18} l14 -10" stroke="#0e0a10" stroke-width="3" opacity=".5"/>'
    s += '</g>'
    return s

def bg(moon=(370, 128, 62)):
    mx, my, mr = moon
    return (f'<rect width="512" height="512" fill="url(#sky)"/>'
            f'<circle cx="{mx}" cy="{my}" r="{mr*2.2}" fill="url(#moonglow)"/>'
            f'<circle cx="{mx}" cy="{my}" r="{mr}" fill="url(#moon)" stroke="{INK}" stroke-width="5"/>'
            f'<ellipse cx="{mx-mr*0.3}" cy="{my-mr*0.2}" rx="{mr*0.22}" ry="{mr*0.17}" fill="#c9bc9c" opacity=".7"/>'
            f'<ellipse cx="{mx+mr*0.32}" cy="{my+mr*0.3}" rx="{mr*0.14}" ry="{mr*0.11}" fill="#c9bc9c" opacity=".7"/>'
            f'<ellipse cx="{mx+mr*0.1}" cy="{my-mr*0.5}" rx="{mr*0.09}" ry="{mr*0.07}" fill="#c9bc9c" opacity=".6"/>')

def ground():
    return (f'<path d="M0 452 Q130 420 256 438 Q390 452 512 428 V512 H0 Z" fill="#120d16" stroke="{INK}" stroke-width="6"/>'
            # kahler Baum rechts
            f'<path d="M470 440 C468 380 474 340 462 300 M466 360 C486 340 494 318 504 300 M464 330 C446 312 444 292 432 282 M462 300 C470 280 466 262 474 246" '
            f'fill="none" stroke="{INK}" stroke-width="9" stroke-linecap="round"/>')

def graefin(t="", aura=True, eyes=True):
    """Büste der Gräfin (Tusche-Stil, harte Schatten), Kopf um x=256,y~200"""
    s = f'<g transform="{t}" stroke-linejoin="round" stroke-linecap="round">'
    if aura:
        s += '<ellipse cx="256" cy="250" rx="210" ry="240" fill="url(#ghostaura)"/>'
    # Haar hinten: voluminös, hochgesteckt
    s += f'<path d="M168 236 C140 170 168 92 256 84 C344 92 372 170 344 236 C336 256 322 268 312 272 L200 272 C190 268 176 256 168 236 Z" fill="#1a1520" stroke="{INK}" stroke-width="9"/>'
    s += f'<path d="M206 70 C206 30 306 30 306 70 C306 96 206 96 206 70 Z" fill="#1a1520" stroke="{INK}" stroke-width="9"/>'
    # graue Strähne + Glanz
    s += f'<path d="M232 50 C250 40 276 42 290 56" fill="none" stroke="#6d6480" stroke-width="5"/>'
    s += f'<path d="M190 200 C184 160 196 124 226 106" fill="none" stroke="#5c5370" stroke-width="5"/>'
    # Haarschmuck: Kamm mit Rubin
    s += f'<path d="M286 84 L300 66 L312 86 Z" fill="{RED}" stroke="{INK}" stroke-width="4"/>'
    # Kleid / Schultern mit Puffärmeln
    s += f'<path d="M92 512 C92 430 120 384 176 366 C196 352 220 348 256 348 C292 348 316 352 336 366 C392 384 420 430 420 512 Z" fill="#251e2e" stroke="{INK}" stroke-width="9"/>'
    s += f'<path d="M106 470 C112 418 140 392 176 380 M406 470 C400 418 372 392 336 380" fill="none" stroke="#5a4e6e" stroke-width="5"/>'
    # Schatten rechte Körperseite (Schraffur)
    for i in range(6):
        s += f'<path d="M{330+i*12} {392+i*6} l-14 40" stroke="{INK}" stroke-width="3.5" opacity=".85"/>'
    # hoher Spitzenkragen bis unters Kinn
    s += (f'<path d="M212 268 C214 300 212 330 196 360 C220 372 292 372 316 360 C300 330 298 300 300 268 '
          f'C286 286 226 286 212 268 Z" fill="{BONE}" stroke="{INK}" stroke-width="7"/>')
    s += f'<path d="M270 282 C276 310 284 336 300 358 L316 360 C300 330 298 300 300 268 C292 276 282 280 270 282 Z" fill="#9b93a6"/>'
    for y in (300, 326):
        s += f'<path d="M{214 if y==300 else 208} {y} Q236 {y+10} 256 {y+6} Q278 {y+10} {298 if y==300 else 304} {y}" fill="none" stroke="{INK}" stroke-width="3"/>'
    for x in range(204, 312, 13):
        s += f'<path d="M{x} 362 q6 10 12 0" fill="{BONE}" stroke="{INK}" stroke-width="3"/>'
    # Brosche am Kragen
    s += f'<path d="M256 330 L272 348 L256 372 L240 348 Z" fill="{RED}" stroke="{INK}" stroke-width="5"/>'
    s += f'<path d="M250 344 L256 338 L260 344" fill="none" stroke="#ff9aa2" stroke-width="3"/>'
    # Gesicht: schmal, streng
    s += f'<path d="M204 190 C204 146 226 120 256 120 C286 120 308 146 308 190 C308 236 290 274 256 286 C222 274 204 236 204 190 Z" fill="url(#face)" stroke="{INK}" stroke-width="8"/>'
    # harter Schatten rechte Gesichtshälfte
    s += f'<path d="M270 128 C292 138 308 160 308 192 C308 236 290 274 256 286 C274 268 282 244 280 220 C292 214 290 196 282 186 C286 164 282 142 270 128 Z" fill="#55607a" opacity=".9"/>'
    for i in range(4):
        s += f'<path d="M{276-i*3} {200+i*18} l-10 6" stroke="{INK}" stroke-width="2.5" opacity=".7"/>'
    # Haaransatz Mittelscheitel, seitlich tief
    s += f'<path d="M204 196 C200 138 236 112 256 120 C276 112 312 138 308 196 C298 160 280 140 256 142 C232 140 214 160 204 196 Z" fill="#1a1520" stroke="{INK}" stroke-width="6"/>'
    # tiefe Augenhöhlen
    s += f'<path d="M216 196 C222 180 246 180 250 196 C244 212 222 212 216 196 Z M262 196 C266 180 290 180 296 196 C290 212 268 212 262 196 Z" fill="#3c4458"/>'
    # Brauen streng
    s += f'<path d="M214 180 C226 172 240 172 250 182 M262 182 C272 172 286 172 298 180" fill="none" stroke="{INK}" stroke-width="6"/>'
    if eyes:
        s += '<ellipse cx="233" cy="197" rx="20" ry="13" fill="url(#eyeglow)"/><ellipse cx="279" cy="197" rx="20" ry="13" fill="url(#eyeglow)"/>'
        s += f'<path d="M222 197 C228 190 240 190 245 197 C240 203 228 203 222 197 Z M267 197 C272 190 284 190 290 197 C284 203 272 203 267 197 Z" fill="#e9fbff" stroke="{INK}" stroke-width="2.5"/>'
    # Nase, Mund
    s += f'<path d="M256 204 C254 222 250 234 260 238" fill="none" stroke="{INK}" stroke-width="4"/>'
    s += f'<path d="M238 258 C248 253 264 253 274 258 C264 264 248 264 238 258 Z" fill="#4a1a26" stroke="{INK}" stroke-width="3.5"/>'
    s += f'<path d="M232 252 L238 258 M280 252 L274 258" stroke="{INK}" stroke-width="3"/>'
    # Ohrringe
    s += f'<path d="M206 206 v18 M306 206 v18" stroke="{INK}" stroke-width="3"/><path d="M206 222 l7 9 l-7 9 l-7 -9 Z M306 222 l7 9 l-7 9 l-7 -9 Z" fill="{RED}" stroke="{INK}" stroke-width="3"/>'
    s += '</g>'
    return s

def svg(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{DEFS}{body}<rect width="512" height="512" fill="url(#vign)"/></svg>'

# A: Villa
A = svg(bg() + villa() + ground())

# B: Gräfin im Spiegel
B_body = '<rect width="512" height="512" fill="url(#sky)"/>'
B_body += '<defs><clipPath id="mir"><ellipse cx="256" cy="268" rx="164" ry="214"/></clipPath></defs>'
B_body += f'<ellipse cx="256" cy="268" rx="190" ry="240" fill="url(#brass)" stroke="{INK}" stroke-width="9"/>'
# Ornament am Rahmen
for ang in range(0, 360, 30):
    import math
    a = math.radians(ang)
    x = 256 + 178 * math.cos(a); y = 268 + 227 * math.sin(a)
    B_body += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7" fill="#e0c07a" stroke="{INK}" stroke-width="4"/>'
B_body += f'<path d="M256 22 C232 22 222 40 236 50 C222 34 290 34 276 50 C290 40 280 22 256 22 Z" fill="url(#brass)" stroke="{INK}" stroke-width="6"/>'
B_body += f'<ellipse cx="256" cy="268" rx="164" ry="214" fill="url(#glass)" stroke="{INK}" stroke-width="8"/>'
B_body += f'<g clip-path="url(#mir)">{graefin("translate(0 34) scale(1)")}'
# Riss
B_body += (f'<path d="M388 140 L344 182 L360 204 L316 240 M344 182 L310 170 L286 190 M360 204 L398 230" fill="none" stroke="#f4f8ff" stroke-width="4" opacity=".95"/>'
           f'<path d="M388 140 L344 182 L360 204 L316 240 M344 182 L310 170 L286 190 M360 204 L398 230" fill="none" stroke="{INK}" stroke-width="1.5" transform="translate(2 2)" opacity=".6"/>')
B_body += f'<path d="M140 120 C160 90 190 74 220 68" fill="none" stroke="#fff" stroke-width="8" opacity=".25"/></g>'
B = svg(B_body)

# C: Gräfin vor der Villa
C_body = bg((390, 110, 52))
C_body += villa("translate(250 120) scale(0.56)") 
C_body += '<path d="M0 470 Q200 440 512 452 V512 H0 Z" fill="#120d16"/>'
C_body += graefin("translate(-60 70) scale(0.95)")
C = svg(C_body)

import sys
out = sys.argv[1]
for n, s in (("A-villa", A), ("B-graefin-spiegel", B), ("C-graefin-vor-villa", C)):
    open(f"{out}/{n}.svg", "w").write(s)
