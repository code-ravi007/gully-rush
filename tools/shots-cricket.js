module.exports = async (p, snap) => {
  const cam = (x, y, z, tx, ty, tz) => p.evaluate((x, y, z, tx, ty, tz) => { const c = __g.camera; c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.fov = 38; c.updateProjectionMatrix(); __g.render(); }, x, y, z, tx, ty, tz);
  await p.evaluate(() => { __g.tp(40, -28, 0); __g.ticks(5); __g.startActivity('cricket'); __g.ticks(30, 1/30); });
  const hp = await p.evaluate(() => [__g.hero.root.position.x, __g.hero.root.position.y, __g.hero.root.position.z]);
  await cam(hp[0] - 2.6, 1.3, hp[2] + .6, hp[0], 1.0, hp[2]); await snap('stance');
  await cam(hp[0] + 1.5, 1.4, hp[2] + 2.8, hp[0], 1.0, hp[2] - .5); await snap('stance2');
  // swing
  await p.evaluate(() => { __g.ACTIVITIES.cricket.input('action'); __g.ticks(1, 1/30); });
  await p.evaluate(() => { });
  for (let i = 0; i < 4; i++) { await p.evaluate(() => __g.ticks(3, 1/60)); await cam(hp[0] - 0.5, 3.2, hp[2] + 1.0, hp[0], 0.9, hp[2]-0.3); await snap('swing' + i); }
};
