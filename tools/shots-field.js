module.exports = async (p, snap) => {
  const cam = (x, y, z, tx, ty, tz) => p.evaluate((x, y, z, tx, ty, tz) => { const c = __g.camera; c.position.set(x, y, z); c.lookAt(tx, ty, tz); c.fov = 45; c.updateProjectionMatrix(); __g.render(); }, x, y, z, tx, ty, tz);
  await p.evaluate(() => { __g.tp(40, -28, 0); __g.ticks(5); __g.startActivity('cricket'); __g.ticks(1, 1/60); });
  await p.evaluate(() => { for (let i = 0; i < 100; i++) { __g.ticks(1, 1/60); if (__ck.st.phase === 'run') break; } __g.ticks(30, 1/60); });
  const z = await p.evaluate(() => [__ck.st.phase, __ck.ball.position.z]);
  console.log(z);
  await cam(44.5, 1.7, -30, 42, 1.0, -36); await snap('bowler');
  await p.evaluate(() => { __g.ticks(40, 1/60); });
  await cam(46.5, 1.7, -28, 42, 1.0, -33); await snap('release');
  const info = await p.evaluate(() => { __g.render(); const i = __g.renderer.info; return { calls: i.render.calls, tris: i.render.triangles }; }); console.log(JSON.stringify(info));
};
