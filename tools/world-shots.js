module.exports = async (p, snap) => {
  const cam = (x, y, z, tx, ty, tz) => p.evaluate((x, y, z, tx, ty, tz) => { const c = __g.camera; c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.fov = 40; c.updateProjectionMatrix(); __g.render(); }, x, y, z, tx, ty, tz);
  console.log(await p.evaluate(() => { __g.tp(-1.5, 12, 0); __g.ticks(10); return JSON.stringify({ rb: typeof RB !== 'undefined' && RB.ok, cls: __g.hero.constructor.name }); }));
  await p.evaluate(() => { __g.ticks(30, 1/30); });
  let hp = await p.evaluate(() => [__g.hero.root.position.x, __g.hero.root.position.z, __g.P.heading]);
  await cam(hp[0] + 2.4, 1.4, hp[1] - 2.4, hp[0], 1.0, hp[1]); await snap('idle');
  await p.evaluate(() => { __g.keys.w = true; __g.ticks(40, 1 / 30); }); hp = await p.evaluate(() => [__g.hero.root.position.x, __g.hero.root.position.z]);
  await cam(hp[0] + 3.2, 1.3, hp[1] + 0, hp[0], 0.9, hp[1]); await snap('walk');
  await p.evaluate(() => { __g.keys.Shift = true; __g.ticks(50, 1 / 30); }); hp = await p.evaluate(() => [__g.hero.root.position.x, __g.hero.root.position.z]);
  await cam(hp[0] + 3.2, 1.3, hp[1] + 0, hp[0], 0.9, hp[1]); await snap('run');
  await p.evaluate(() => { __g.keys[' '] = true; __g.ticks(3, 1 / 30); __g.keys[' '] = false; __g.ticks(6, 1/30); }); hp = await p.evaluate(() => [__g.hero.root.position.x, __g.hero.root.position.z]);
  await cam(hp[0] + 3.2, 1.3, hp[1] + 0, hp[0], 0.9, hp[1]); await snap('jump');
};
