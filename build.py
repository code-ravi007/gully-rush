import re,pathlib
r=pathlib.Path(__file__).parent
css=(r/'src/style.css').read_text(); body=(r/'src/body.html').read_text()
three=(r/'vendor/three.min.js').read_text().replace('</script','<\\/script'); ext=(r/'vendor/ext.js').read_text().replace('</script','<\\/script')
js='\n'.join((r/'src'/f).read_text() for f in sorted(p.name for p in (r/'src').glob('0*.js')))
html=f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>Gully Rush</title><meta name="claude:search" content="Gully Rush is a 3D open-world game set in a fictional Indian neighbourhood. You walk, run and jump through lanes with shops, wires, stalls and rickshaws, and join activities such as gully cricket and a parcel delivery job. Realistic photo-textured look, third-person camera, similar to a small GTA-style sandbox."><style>{css}</style></head><body>{body}<script>{three}</script><script>{ext}</script><script>{js}</script></body></html>'''
d=r/'dist'; d.mkdir(exist_ok=True); (d/'index.html').write_text(html)
import shutil; shutil.copytree(r/'assets',d/'assets',dirs_exist_ok=True); print(len(html)//1024,'KB')
