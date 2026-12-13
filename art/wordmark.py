from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from pathlib import Path
f=TTFont('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',fontNumber=2)
c=f.getBestCmap()
g=f.getGlyphSet()
defs=[]
for i,char in enumerate("云端数字跑酷"):
 p=SVGPathPen(g);g[c[ord(char)]].draw(p)
 defs.append(f'<path id="g{i}" d="{p.getCommands()}"/>')
paths=''.join(f'<use href="#g{i}" x="{i*983 if i<2 else (i-2)*976}" y="{0 if i<2 else -979}"/>' for i in range(6))
outline='<g id="all">'+paths+'</g>'
faces=''.join(f'<use href="#g{i}" x="{i*983 if i<2 else (i-2)*976}" y="{0 if i<2 else -979}" fill="url(#{"amber" if i>3 else "ice"})" stroke="url(#{"amber" if i>3 else "ice"})" stroke-width="14"/>' for i in range(6))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="528" height="260" viewBox="0 0 528 260">
<defs>
<linearGradient id="ice" x1="0" y1="1" x2=".06" y2="0"><stop stop-color="#fff"/><stop offset=".58" stop-color="#fff"/><stop offset="1" stop-color="#b2eaff"/></linearGradient>
<linearGradient id="amber" x1=".3" y1="1" x2=".35" y2="0"><stop stop-color="#fff38c"/><stop offset=".38" stop-color="#ffe14c"/><stop offset="1" stop-color="#ff9a05"/></linearGradient>
<linearGradient id="edge" x2="0" y2="1"><stop stop-color="#3389fb"/><stop offset="1" stop-color="#003296"/></linearGradient>
{''.join(defs)}{outline}
</defs>
<g transform="rotate(-3 264 130)" stroke-linejoin="round">
<path d="M8 179l120 -16 -6 21z M12 210l123 -9 3 11z M34 76l84 -10 -13 17z" fill="#44ccff"/>
<path d="M5 187h104l-8 8z M16 222l74 -6 -5 6z M6 89l93 -4 -1 6z" fill="white"/>
<g transform="translate(83 101) skewX(-14) scale(.108 -.103)">
<use href="#all" y="-95" stroke="#041743" stroke-width="155" fill="#061e54"/>
<use href="#all" y="-40" stroke="#092861" stroke-width="170" fill="#072962"/>
<use href="#all" y="-10" stroke="#2b88ef" stroke-width="132" fill="#1269cf"/>
<use href="#all" stroke="#0e3f95" stroke-width="96" fill="#08449c"/>
<use href="#all" y="-24" stroke="#57affb" stroke-width="16" fill="#3c92fb"/>
<use href="#g4" x="1952" y="-1006" fill="#dd5500" stroke="#de5800" stroke-width="15"/>
<use href="#g5" x="2928" y="-1006" fill="#dd5500" stroke="#de5800" stroke-width="15"/>
{faces}
</g>
<path d="M290 102l27-37h21l-27 37z M322 102l27-37h21l-27 37z M354 102l27-37h21l-27 37z" fill="#08286b" stroke="#08286b" stroke-width="10"/>
<path d="M290 98l27-37h21l-27 37z" fill="#ffb219"/><path d="M322 98l27-37h21l-27 37z" fill="#fff"/><path d="M354 98l27-37h21l-27 37z" fill="#60ddff"/>
</g></svg>'''
Path('dist/assets/title.svg').write_text(svg)
