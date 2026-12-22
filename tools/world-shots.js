module.exports = async (p, snap) => {
  await p.evaluate(() => { __g.tp(-1.5, 12, 0); __g.ticks(10); __g.keys.w = true; __g.ticks(40, 1 / 30); __g.keys.w = false; __g.ticks(20, 1/30); }); await snap('h1');
  const m = await p.evaluate(() => { __g.render(); const i = __g.renderer.info; return { calls: i.render.calls, tris: i.render.triangles }; }); console.log(JSON.stringify(m));
};
