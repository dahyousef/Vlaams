/* Les lots d'un genre qui range ses lignes par unité (tools/content/kinds/examples.js, lib/phrases.js).

     const { cut } = require('./batches');
     cut(groups, max)   groups = [{ unit, rows }] : des unités entières, dans l'ordre du cours, autant de lots qu'il en
                        faut pour que chacun tienne à peu près max lignes, et le plus gros le plus petit possible. Un lot
                        porte le nom de sa première unité, et de sa dernière quand il en a plusieurs. */

function cut(groups, max) {
  const total = groups.reduce((n, g) => n + g.rows.length, 0);
  if (!total) return [];
  const want = Math.ceil(total / max);
  const pack = cap => groups.reduce((out, g) => {
    const last = out[out.length - 1];
    if (last && last.n + g.rows.length <= cap) { last.units.push(g); last.n += g.rows.length; } else out.push({ units: [g], n: g.rows.length });
    return out;
  }, []);
  let cap = Math.max.apply(null, [Math.ceil(total / want)].concat(groups.map(g => g.rows.length)));
  while (pack(cap).length > want) cap++;
  return pack(cap).map(p => ({
    batch: p.units[0].unit + (p.units.length > 1 ? '-' + p.units[p.units.length - 1].unit : ''),
    rows: [].concat.apply([], p.units.map(g => g.rows))
  }));
}

module.exports = { cut };
