"""Erzeugt KI-Bilder kostenlos ueber Pollinations (image.pollinations.ai, kein Schluessel noetig).

Aufruf:  python erzeugen.py name1,name2 seed1,seed2
Die Namen stehen unten in jobs. Jede Kombination aus Name und Seed ergibt eine Datei name_seed.jpg.
Gleicher Prompt + gleicher Seed = (meist) gleiches Bild, deshalb Seeds der guten Bilder notieren.
Hinweis: Die freie Stufe nutzt derzeit nur das Modell "sana", liefert ca. 970 px und ist manchmal ausgelastet (Status 503).
"""
import urllib.parse, subprocess, time, sys, json
STYLE="dark gothic horror illustration, ink etching linework, crosshatching, desaturated charcoal grey palette with deep crimson red accents, grunge paper texture, eerie, no blood, no gore"
jobs={
 "paar":("comic book characters, full length from head to shoes, a young couple house hunting, man and woman around thirty walking side by side, casual modern clothes, woman in long coat holding a folder, man in jacket looking around uneasy, standing facing right, eye level view, long legs, thick black ink outlines, flat cel shading with hard black shadow shapes, muted desaturated colors with crimson red accents, gothic graphic novel comic style, hand drawn, no blood, isolated on plain white background, no scenery, no street, empty white backdrop",640,1024),
 "makl7":("comic book character, full length from head to high heels, tall slender female real estate agent with long legs, adult fashion proportions, dark fitted blazer, red tie, knee length pencil skirt, holding a tablet, nervous smile, standing facing right, eye level view, thick black ink outlines, flat cel shading with hard black shadow shapes, muted desaturated colors with crimson red accents, gothic graphic novel comic style, hand drawn, no blood, plain white background",640,1024),
 "kids7":("comic book characters, full length from head to sneakers, two kids on a dare, boy and girl about eleven in hoodies, one with a flashlight, nervous grins, standing facing right, eye level view, thick black ink outlines, flat cel shading with hard black shadow shapes, muted desaturated colors with crimson red accents, gothic graphic novel comic style, hand drawn, no blood, plain white background",640,1024),
 "maklerin3":("black ink drawing on white paper, full length figure from head to shoes, a frightened female real estate agent in black blazer, red tie and knee length skirt, black high heels visible, holding a clipboard, standing pose, small figure centered with white space around, bold etched lines, crosshatch shading, crimson red accents, white background, gothic horror comic illustration, no blood",640,1024),
 "geist3":("full length glowing white ghost of a victorian widow floating, head to trailing hem visible, tattered veil and long dress dissolving into mist at the bottom, arms raised reaching forward, hollow black eyes, small figure centered, pure black background, ink etching style, gothic horror illustration, no blood",640,1024),
 "raum":("wide interior of an abandoned victorian parlor seen straight from the front like a stage, peeling damask wallpaper, tall arched window with moonlight, dusty chandelier, empty wooden floor in the center, cobwebs, "+STYLE,1280,800),
 "maklerin2":("black ink drawing on white paper, full body, nervous real estate agent woman in blazer and skirt clutching a clipboard, frightened, facing right, bold etched lines, crosshatch shading, only small crimson red accents on tie and lips, white background, gothic horror comic illustration, no blood",640,1024),
 "maklerin":("full body character, a nervous female real estate agent in a dark blazer and pencil skirt holding a clipboard, startled pose, side view facing right, standing, isolated on plain white background, "+STYLE,640,1024),
 "jaeger":("full body character, a skinny young ghost hunter man with a flashlight and backpack, scared pose, facing right, standing, isolated on plain white background, "+STYLE,640,1024),
 "geist2":("glowing pale white ghost of a victorian widow floating in total darkness, pure black background, tattered mourning veil, long hair drifting, hollow black eyes, reaching hands, lower body fading into smoke, ink etching style, ghostly light, gothic horror illustration, no blood",640,1024),
 "jaeger2":("black ink drawing on white paper, full body, scared young ghost hunter boy with flashlight and backpack, facing right, bold etched lines, crosshatch shading, small crimson red accents on scarf, white background, gothic horror comic illustration, no blood",640,1024),
 "kandelaber2":("black ink drawing on white paper, ornate gothic iron candelabra with three dripping candles, single object centered, etched lines, crosshatch shading, white background, tattoo flash style",512,768),
 "portraet2":("black ink drawing on white paper, oval antique portrait frame with a stern pale victorian lady, single object centered, etched lines, crosshatch, red accent, white background, gothic illustration",512,640),
 "geist":("full body ghost of a victorian widow in a tattered mourning dress, translucent pale glowing body, long black hair floating, hollow dark eyes, arms reaching forward, lower body dissolving into mist, isolated on pure black background, "+STYLE,640,1024),
 "kandelaber":("single ornate wrought iron candelabra with three dripping candles, object only, centered, isolated on plain white background, "+STYLE,512,768),
 "portraet":("single oval antique portrait in a heavy carved frame, painting of a stern pale victorian woman with dark eyes, object only, isolated on plain white background, "+STYLE,512,640),
}
names=sys.argv[1].split(",") ; seeds=[int(s) for s in sys.argv[2].split(",")]
for n in names:
  p,w,h=jobs[n]
  for sd in seeds:
    url=f"https://image.pollinations.ai/prompt/{urllib.parse.quote(p)}?width={w}&height={h}&seed={sd}&nologo=true&model=flux"
    for a in range(8):
      r=subprocess.run(["curl","-sS","-m","180","-o",f"{n}_{sd}.jpg","-w","%{http_code}",url],capture_output=True,text=True)
      if r.stdout=="200": print(n,sd,"ok",flush=True); break
      time.sleep(12)
    else: print(n,sd,"FAIL",r.stdout,r.stderr[:100],flush=True)
