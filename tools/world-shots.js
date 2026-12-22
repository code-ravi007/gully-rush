module.exports = async (p, snap) => {
  await p.evaluate(() => { __g.tp(-1.5, 12, 0); __g.ticks(30); __g.keys.w = true; __g.keys.Shift = true; __g.ticks(60, 1 / 30); }); await snap('run');
  await p.evaluate(() => { __g.keys.w = false; __g.keys.Shift = false; __g.tp(5.8, 40, -1.0); __g.ticks(40); }); await snap('b');
  console.log(JSON.stringify(await p.evaluate(() => __g.renderer.info.render)));
};
