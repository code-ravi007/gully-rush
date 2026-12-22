import re,pathlib
r=pathlib.Path(__file__).parent
css=(r/'src/style.css').read_text(); body=(r/'src/body.html').read_text()
three=(r/'vendor/three.min.js').read_text().replace('</script','<\\/script')
js='\n'.join((r/'src'/f).read_text() for f in sorted(p.name for p in (r/'src').glob('0*.js')))
html=f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>Gajju Gully Rush</title><meta name="claude:search" content="Gajju Gully Rush is a 3D endless runner. You steer a small elephant mascot through a festive Indian street with three lanes, jumping crates, sliding under beams, dodging trains and collecting coins. Colourful low-poly look, endless runner genre, similar to classic lane runners."><meta name="theme-color" content="#ffd9bd"><style>{css}</style></head><body>{body}<script>{three}</script><script>{js}</script></body></html>'''
(r/'dist').mkdir(exist_ok=True); (r/'dist/index.html').write_text(html); print(len(html)//1024,'KB')
