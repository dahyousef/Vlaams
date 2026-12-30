/* Lezen : le texte de chaque unité (D34–D38). La liste dit lequel est ouvert et lequel attend ; un
   texte se lit phrase à phrase, chaque mot se touche pour son sens, chaque phrase pour sa traduction,
   et se fait lire quand la page a ses enregistrements ou l'appareil une voix néerlandaise. Rien n'est noté, rien n'est écrit (D37) :
   ce qui est déplié (le mot touché, les traductions) tient au texte ouvert, en mémoire seulement. Il
   reste quand on revient au même texte sans passer par la liste, et tombe quand un autre s'ouvre. */
(function () {
  const U = NL.util, esc = U.esc, ICON = NL.ex.ICON;
  /* Le mot touché ({ s: phrase, w: mot }) et les phrases dont la traduction est montrée, pour le texte ouvert. */
  let open = null, word = null, shown = {};
  const voice = () => { if (NL.recordings.on()) return true; const q = NL.speech.canSpeak() ? NL.speech.voiceInfo().quality : 'none'; return q === 'be' || q === 'nl'; };

  /* Le sens d'un mot : celui de l'élément du cours qu'il nomme, ou la glose du texte. Un mot qui nomme une
     phrase la montre d'abord, le mot touché en gras (« comme dans « Ik ben … » »), puis le sens de la phrase :
     le sens seul serait celui de la phrase entière, pas du mot. Chaque occurrence du mot dans la phrase est en
     gras (« Mag ik <b>het</b> in <b>het</b> Nederlands proberen? ») : rien ne dit laquelle le texte prend. */
  function sense(ref, nl) {
    const x = typeof ref === 'string' ? NL.content.byId(ref) : ref;
    if (!x) return '';
    const mean = '<i' + NL.gloss.langAttr(x) + '>' + esc(NL.gloss.of(x)) + '</i>';
    if (x.kind !== 'phrase') return mean;
    const low = nl.toLowerCase();
    const phraseHtml = NL.content.textParts(x.nl).map(p => typeof p === 'string' ? esc(p) : p.nl.toLowerCase() === low ? '<b>' + esc(p.nl) + '</b>' : esc(p.nl)).join('');
    return NL.t.readAsIn('<span' + NL.gloss.attr('nl') + '>' + phraseHtml + '</span>') + ' ' + mean;
  }

  function sentence(s, k, say) {
    let w = -1;
    const body = s.parts.map(p => {
      if (typeof p === 'string') return esc(p);
      w++;
      const on = !!word && word.s === k && word.w === w;
      return '<button class="lz-w' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="word" data-s="' + k + '" data-w="' + w + '">' + esc(p.nl) + '</button>';
    }).join('');
    const tapped = word && word.s === k ? s.parts.filter(p => typeof p !== 'string')[word.w] : null;
    return '<div class="lz-s">' +
      '<p class="lz-nl"' + NL.gloss.attr('nl') + '>' + body + '</p>' +
      (tapped ? '<p class="lz-gloss"><b' + NL.gloss.attr('nl') + '>' + esc(tapped.nl) + '</b>' + (tapped.ref ? ' ' + sense(tapped.ref, tapped.nl) : '') + '</p>' : '') +
      '<div class="lz-tools">' +
      (say ? '<button class="speaker tiny" data-say="' + esc(s.nl) + '" aria-label="' + NL.t.listen + '">' + ICON.speaker(17) + '</button>' : '') +
      '<button class="lz-tr" aria-expanded="' + !!shown[k] + '" data-act="tr" data-s="' + k + '">' + (shown[k] ? NL.t.readHide : NL.t.readShow) + '</button>' +
      '</div>' +
      (shown[k] ? '<p class="lz-trans"' + NL.gloss.langAttr(s) + '>' + esc(NL.gloss.of(s)) + '</p>' : '') +
      '</div>';
  }

  NL.screens.lezen = {
    render(id) {
      const all = NL.content.texts(), units = NL.content.units;
      const names = new Map(units.map(u => [u.id, u.name])), name = uid => NL.gloss.of(names.get(uid));
      if (id !== open) { open = id || null; word = null; shown = {}; }
      const t = id && NL.content.textOpen(id) ? all.find(x => x.unit === id) : null;
      if (t) {
        const say = voice();
        return '<div class="wrap">' +
          '<button class="backlink" data-go="lezen">' + NL.ui.I.back + ' ' + NL.t.readAll + '</button>' +
          '<section class="card lead slim"><span class="eyebrow">' + NL.t.readUnit(t.n) + '</span>' +
          '<h1>' + esc(name(t.unit)) + '</h1><p>' + NL.t.readHow + '</p></section>' +
          '<section class="card lz-text">' + t.sentences.map((s, k) => sentence(s, k, say)).join('') + '</section>' +
          '</div>';
      }
      const f = NL.content.frontier(), n = NL.content.textsOpen(f), last = units.length;
      return '<div class="wrap">' +
        '<section class="card lead slim"><span class="eyebrow">' + NL.t.readEyebrow + '</span>' +
        '<h1>' + NL.t.readTitle + '</h1>' +
        '<p>' + NL.t.readBody + '</p><p class="lz-count"><b>' + NL.t.readOpen(n) + '</b></p></section>' +
        '<div class="cards">' + all.map(x => {
          const on = NL.content.textOpen(x.unit, f);
          return '<button class="tile-card' + (on ? '' : ' lz-locked') + '"' + (on ? ' data-unit="' + x.unit + '"' : ' disabled') + '>' +
            '<span class="tc-icon">' + (on ? '\u{1F4D6}' : '\u{1F512}') + '</span>' +
            '<span class="tc-body"><b>' + NL.t.readUnit(x.n) + ' · ' + esc(name(x.unit)) + '</b>' +
            (on ? '' : '<i>' + (x.n < last ? NL.t.readLocked(x.n + 1) : NL.t.readLockedLast(x.n)) + '</i>') + '</span>' +
            (on ? '<span class="tc-cta">' + NL.t.open + '</span>' : '') + '</button>';
        }).join('') + '</div></div>';
    },
    click(el, d) {
      if (d.unit) { NL.ui.go('lezen', d.unit); return; }
      if (d.act === 'word') { const s = +d.s, w = +d.w; word = word && word.s === s && word.w === w ? null : { s, w }; NL.ui.render(); return; }
      if (d.act === 'tr') { shown[d.s] = !shown[d.s]; NL.ui.render(); }
    }
  };
})();
