module.exports = async (p) => {
  const r = await p.evaluate(() => { __g.tp(40, -28, 0); __g.ticks(5); __g.startActivity('cricket'); __g.ticks(20, 1/60); const o = [];
    const hz = __g.hero.root.position; o.push('hero ' + hz.x.toFixed(2) + ',' + hz.z.toFixed(2) + ' bat0 ' + __ck.bat.position.x.toFixed(2) + ',' + __ck.bat.position.y.toFixed(2) + ',' + __ck.bat.position.z.toFixed(2));
    __g.ACTIVITIES.cricket.input('action');
    for (let i = 0; i < 40; i++) { __g.ticks(1, 1/60); if (i % 3 == 0) { const b = __ck.bat.position; o.push(i + ': ' + b.x.toFixed(2) + ',' + b.y.toFixed(2) + ',' + b.z.toFixed(2)); } }
    return o; });
  console.log(r.join('\n'));
};
