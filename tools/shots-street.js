module.exports = async (p, snap) => {
  const cam = (x, y, z, tx, ty, tz, f) => p.evaluate((x, y, z, tx, ty, tz, f) => { const c = __g.camera; c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.fov = f || 62; c.updateProjectionMatrix(); __g.render(); }, x, y, z, tx, ty, tz, f);
  await p.evaluate(() => { __g.tp(0, 40, 0); __g.ticks(20, 1/30); });
  await cam(-1.5, 1.7, 60, -1.5, 2.2, 20); await snap('s1');
  await cam(5, 1.7, -10, -3, 2.5, -40); await snap('s2');
  await cam(-12, 1.7, 3, 10, 2.5, 8, 70); await snap('s3');
  await cam(-1.5, 1.7, 14, -4, 2, 0, 70); await snap('s4');
};
