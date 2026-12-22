module.exports = async (p, snap) => {
  const cam = (x, y, z, tx, ty, tz, f) => p.evaluate((x, y, z, tx, ty, tz, f) => { const c = __g.camera; c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.fov = f || 45; c.updateProjectionMatrix(); __g.render(); }, x, y, z, tx, ty, tz, f);
  const hubs = await p.evaluate(() => JSON.stringify(__g.ACTIVITIES.delivery.site));
  console.log(hubs);
  await p.evaluate(() => { const s = __g.ACTIVITIES.delivery.site; __g.tp(s.x, s.z + 2, 0); __g.ticks(5, 1/30); __g.startActivity('delivery'); __g.keys.w = true; __g.ticks(40, 1/30); });
  const hp = await p.evaluate(() => [__g.hero.root.position.x, __g.hero.root.position.z]);
  await cam(hp[0] + 2.6, 1.5, hp[1] + 0.5, hp[0], 1.1, hp[1]); await snap('carry');
  const m = await p.evaluate(() => { __g.render(); const i = __g.renderer.info; return JSON.stringify({ calls: i.render.calls, tris: i.render.triangles, tier: TIER }); }); console.log(m);
};
