module.exports = async (p, snap) => {
  const cam = (x, y, z, tx, ty, tz, f) => p.evaluate((x, y, z, tx, ty, tz, f) => { const c = __g.camera; c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.fov = f || 45; c.updateProjectionMatrix(); __g.render(); }, x, y, z, tx, ty, tz, f);
  await p.evaluate(() => { __g.tp(0, 0, 0); __g.ticks(10, 1/30); });
  await cam(-5.5, 1.6, 2.5, -8, 1, 0); await snap('a1');
  await cam(-6.5, 2.2, -3.5, -8, .9, 0); await snap('a2');
};
