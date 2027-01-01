/* Woordenboek, Spiekbriefjes, the register table, and the sounds reference. */
(function () {
  'use strict';
  const U = NL.util, esc = U.esc, ICON = NL.ex.ICON;
  let query = '', filter = 'alles', adding = false;
  /* Ce qu'une recherche dessine au plus : chaque touche redessine la page, et elle lit tout le cours. */
  const SEARCH_MAX = 60;

  /* L'étiquette « pour qui » d'une section de référence, d'après NL.content.anchors. */
  const anchor = k => {
    const a = NL.content.anchors[k];
    return '<span class="muted anchor" data-anchor="' + a + '">' + NL.t[{ fr: 'anchorFr', en: 'anchorEn', all: 'anchorAll' }[a]] + '</span>';
  };

  const pips = s => {
    let h = '<span class="pips sm">';
    for (let i = 0; i < NL.srs.MAX_STAGE; i++) h += '<i class="' + (i <= s ? 'on' : '') + '"></i>';
    return h + '</span>';
  };

  /* ---------------------------------------------------- Woordenboek */
  NL.screens.woorden = {
    render() {
      const all = NL.content.allItems();
      /* Your own words show from the moment you add them; the rest appear once met. The title counts the course's words
         met, as Plus and Aujourd'hui do: an own word is listed, and not counted. */
      const seen = all.filter(it => NL.srs.stageOf(it) >= 0 || it.unit === 'eigen');
      const q = U.norm(query);
      /* « Fragile » veut dire raté, pas récent : un mot rencontré hier est sur un
         échelon bas et n'a rien de fragile. */
      const missed = new Set(NL.srs.mistakes().map(x => x.item.id));
      let list = (filter === 'eigen' ? all.filter(it => it.unit === 'eigen')
        : filter === 'zwak' ? seen.filter(it => missed.has(it.id))
          : filter === 'sterk' ? all.filter(it => it.unit !== 'eigen' && NL.content.produced(it))   // l'ensemble et le prédicat du compteur « produits »
            : seen);
      let more = 0;
      if (q) {
        list = all.filter(it => [it.nl, it.be, NL.gloss.of(it, 'fr'), NL.gloss.of(it, 'en')].some(s => !!s && U.norm(s).indexOf(q) >= 0));
        more = Math.max(0, list.length - SEARCH_MAX);
        list = list.slice(0, SEARCH_MAX);
      }

      const groups = {};
      list.forEach(it => { (groups[it.unit] = groups[it.unit] || []).push(it); });

      let html = '<div class="wrap">' +
        '<section class="card lead slim"><span class="eyebrow">' + NL.t.wordsEyebrow + '</span>' +
        '<h1>' + NL.t.wordsTitle(NL.content.courseProgress().met) + '</h1>' +
        '<p>' + NL.t.wordsBody + '</p>' +
        '<button class="btn btn-blue" data-act="addform">' + NL.t.wordsAdd + '</button></section>';

      if (adding) {
        html += '<section class="card add-form">' +
          '<label>' + NL.t.wordsNl + '<input class="textin" id="add-nl" placeholder="' + NL.t.wordsPhNl + '"></label>' +
          '<label>' + NL.t.wordsGloss + '<input class="textin" id="add-gloss" placeholder="' + NL.t.wordsPhGloss + '"></label>' +
          '<label>' + NL.t.wordsBe + ' <span class="muted">' + NL.t.wordsOptional + '</span><input class="textin" id="add-be" placeholder=""></label>' +
          '<div class="row"><button class="btn btn-good" data-act="addsave">' + NL.t.save + '</button>' +
          '<button class="btn btn-ghost" data-act="addcancel">' + NL.t.cancel + '</button></div></section>';
      }

      html += '<div class="filters">' +
        '<input class="search" id="wsearch" type="search" placeholder="' + NL.t.wordsSearch + '" value="' + esc(query) + '">' +
        [['alles', NL.t.wordsAll], ['zwak', NL.t.wordsWeak], ['sterk', NL.t.wordsStrong], ['eigen', NL.t.wordsMine]].map(([id, label]) =>
          '<button class="fchip' + (filter === id && !query ? ' on' : '') + '" data-act="filter" data-f="' + id + '">' + label + '</button>').join('') +
        '</div>';

      if (!list.length) {
        /* « Mes mots » ne se remplit pas en faisant des séances : seulement par le bouton. */
        html += '<p class="empty">' + (query ? NL.t.wordsNoResult : filter === 'eigen' ? NL.t.wordsMineNone : NL.t.wordsNothing) + '</p>';
      } else {
        Object.keys(groups).forEach(uid => {
          const u = NL.content.unit(uid);
          html += '<div class="voc-head">' + esc(u ? NL.gloss.of(u.name) : NL.t.wordsMineGroup) + '</div>';
          groups[uid].forEach(it => {
            const s = NL.srs.stageOf(it);
            html += '<div class="vrow">' +
              '<button class="speaker tiny" data-say="' + esc(U.bare(it.nl)) + '" aria-label="' + NL.t.listen + '">' + ICON.speaker(17) + '</button>' +
              '<span class="v-nl"><span' + NL.gloss.attr('nl') + '>' + (it.art ? '<span class="art ' + it.art + '">' + it.art + '</span>' : '') +
              esc(U.bare(it.nl)) + '</span>' +
              (it.be && NL.state.meta().showFlemish !== false ? '<span class="v-be">' + NL.t.wordsHere + ' <span' + NL.gloss.attr('nl') + '>' + esc(it.be) + '</span></span>' : '') +
              '</span>' +
              '<span class="v-en"' + NL.gloss.langAttr(it) + '>' + esc(NL.gloss.bare(it)) + '</span>' +
              pips(s) +
              (it.unit === 'eigen' ? '<button class="iconbtn tiny" data-del="' + it.id + '" aria-label="' + NL.t.del + '">' + NL.ui.I.x + '</button>' : '') +
              '</div>';
          });
        });
        if (more) html += '<p class="empty">' + NL.t.wordsMore(more) + '</p>';
      }
      return html + '</div>';
    },
    click(el, d) {
      if (d.act === 'addform') { adding = true; NL.ui.render(); return; }
      if (d.act === 'addcancel') { adding = false; NL.ui.render(); return; }
      if (d.act === 'filter') { filter = el.dataset.f; query = ''; NL.ui.render(); return; }
      if (d.act === 'addsave') {
        const nl = (document.getElementById('add-nl') || {}).value || '';
        const gloss = (document.getElementById('add-gloss') || {}).value || '';
        const be = (document.getElementById('add-be') || {}).value || '';
        if (!nl.trim() || !gloss.trim()) { NL.ui.toast(NL.t.wordsNeedBoth); return; }
        NL.state.addCustom({ nl: nl.trim(), [NL.lang.current()]: gloss.trim(), be: be.trim() || null, kind: nl.trim().split(/\s+/).length > 2 ? 'phrase' : 'word' });
        NL.content.refresh(); adding = false; NL.ui.render(); NL.ui.toast(NL.t.wordsAdded);
        return;
      }
      if (d.del) { NL.state.delCustom(d.del); NL.content.refresh(); NL.ui.render(); return; }
    },
    input(el) { if (el.id === 'wsearch') { query = el.value; NL.ui.render(); const s = document.getElementById('wsearch'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } } }
  };

  /* ---------------------------------------------------- Spiekbriefjes */
  NL.screens.spiek = {
    render(id) {
      const sheets = NL.content.sheets;
      if (id) {
        const s = sheets.find(x => x.id === id);
        if (s) {
          return '<div class="wrap">' +
            '<button class="backlink" data-go="spiek">' + NL.ui.I.back + ' ' + NL.t.sheetsAll + '</button>' +
            '<section class="card lead slim"><span class="eyebrow">' + NL.t.sheetsEyebrow + '</span> ' + anchor('sheets') +
            '<h1>' + s.icon + ' ' + NL.gloss.prose(NL.gloss.of(s.title)) + '</h1><p>' + NL.gloss.quoted(s.blurb) + '</p></section>' +
            s.groups.map(g => '<div class="sheet-group"><h4>' + NL.gloss.prose(NL.gloss.of(g.h)) + '</h4>' +
              g.rows.map(r => '<button class="sheet-row" data-say="' + esc(r.nl) + '">' +
                '<span class="sr-say">' + ICON.speaker(16) + '</span>' +
                '<span class="sr-body"><b' + NL.gloss.attr('nl') + '>' + esc(r.nl) + '</b><i' + NL.gloss.langAttr(r) + '>' + esc(NL.gloss.of(r)) + '</i>' +
                NL.ui.ifProse(r.note, 'em') + '</span></button>').join('') +
              '</div>').join('') +
            '</div>';
        }
      }
      return '<div class="wrap">' +
        '<section class="card lead slim"><span class="eyebrow">' + NL.t.sheetsEyebrow + '</span>' +
        '<h1>' + NL.t.sheetsTitle + '</h1>' +
        '<p>' + NL.t.sheetsBody + '</p></section>' +
        '<div class="cards">' + sheets.map(s =>
          '<button class="tile-card" data-sheetid="' + s.id + '">' +
          '<span class="tc-icon">' + s.icon + '</span>' +
          '<span class="tc-body"><b>' + NL.gloss.prose(NL.gloss.of(s.title)) + '</b><i>' + NL.gloss.quoted(s.blurb) + '</i></span>' +
          '<span class="tc-cta">' + NL.t.open + '</span></button>').join('') + '</div></div>';
    },
    click(el, d) { if (d.sheetid) NL.ui.go('spiek', d.sheetid); }
  };

  /* ---------------------------------------------------- Register */
  NL.screens.register = {
    render() {
      return '<div class="wrap">' +
        '<section class="card lead slim"><span class="eyebrow">' + NL.t.regEyebrow + '</span> ' + anchor('register') +
        '<h1>' + NL.t.regTitle + '</h1>' +
        '<p>' + NL.t.regBody + '</p></section>' +
        '<div class="reg-table"><div class="reg-head"><span>' + NL.t.regStd + '</span><span>' + NL.t.regBe + '</span></div>' +
        NL.content.register.map(r =>
          '<div class="reg-row">' +
          '<button class="reg-cell std"' + NL.gloss.attr('nl') + ' data-say="' + esc(r.std) + '">' + esc(r.std) + '</button>' +
          '<button class="reg-cell be" data-say="' + esc(r.be) + '">' + '<span' + NL.gloss.attr('nl') + '>' + esc(r.be) + '</span>' +
          NL.ui.ifProse(r.note, 'em') + '</button>' +
          '</div>').join('') +
        '</div>' +

        '<h3 class="sec">' + NL.t.loansTitle + ' ' + anchor('loans') + '</h3>' +
        '<section class="card lead slim"><p>' + NL.t.loansBody + '</p></section>' +
        '<div class="reg-table"><div class="reg-head"><span>' + NL.t.loansColBe + '</span><span>' + NL.t.loansColFr + '</span></div>' +
        NL.content.loans.map(r =>
          '<div class="reg-row">' +
          '<button class="reg-cell be"' + NL.gloss.attr('nl') + ' data-say="' + esc(r.nl) + '">' + esc(r.nl) + '</button>' +
          '<span class="reg-cell std"' + NL.gloss.langAttr(r) + '>' + esc(NL.gloss.of(r)) +
          NL.ui.ifProse(r.note, 'em') + '</span>' +
          '</div>').join('') +
        '</div>' +

        '<h3 class="sec">' + NL.t.fauxTitle + ' ' + anchor('faux') + '</h3>' +
        '<section class="card lead slim"><p>' + NL.t.fauxBody + '</p></section>' +
        '<div class="reg-table"><div class="reg-head"><span>' + NL.t.fauxColNl + '</span><span>' + NL.t.fauxColMeaning + '</span></div>' +
        NL.content.faux.map(r =>
          '<div class="reg-row">' +
          '<button class="reg-cell be"' + NL.gloss.attr('nl') + ' data-say="' + esc(r.nl) + '">' + esc(r.nl) + '</button>' +
          '<span class="reg-cell std"' + NL.gloss.langAttr(r) + '>' + esc(NL.gloss.of(r)) + '<em>' + NL.gloss.quoted(r.trap) + '</em></span>' +
          '</div>').join('') +
        '</div>' +

        '<h3 class="sec">' + NL.t.fauxEnTitle + ' ' + anchor('fauxEn') + '</h3>' +
        '<section class="card lead slim"><p>' + NL.t.fauxEnBody + '</p></section>' +
        '<div class="reg-table"><div class="reg-head"><span>' + NL.t.fauxColNl + '</span><span>' + NL.t.fauxColMeaning + '</span></div>' +
        /* r.en, et non NL.gloss.of(r) : les faux amis d'un anglophone sont en anglais dans les
           deux affichages (src/content/reference.js). */
        NL.content.fauxEn.map(r =>
          '<div class="reg-row">' +
          '<button class="reg-cell be"' + NL.gloss.attr('nl') + ' data-say="' + esc(r.nl) + '">' + esc(r.nl) + '</button>' +
          '<span class="reg-cell std"' + NL.gloss.attr('en') + '>' + esc(r.en) + '<em>' + NL.gloss.quoted(r.trap) + '</em></span>' +
          '</div>').join('') +
        '</div></div>';
    }
  };

  /* ---------------------------------------------------- de / het */
  NL.screens.dehet = {
    render() {
      /* .sec empile ses enfants : le titre tient dans un seul, sinon le mot néerlandais passe à la ligne. */
      const col = (title, rules, a) =>
        '<h3 class="sec"><span>' + NL.gloss.prose(title) + '</span> ' + anchor(a) + '</h3>' +
        rules.map(r => '<div class="rule-row">' +
          '<b>' + NL.gloss.quoted(r.rule) + (r.sure ? ' <span class="sure-tag">' + NL.t.dehetSure + '</span>' : '') + '</b>' +
          '<button class="rule-ex"' + NL.gloss.attr('nl') + ' data-say="' + esc(r.ex) + '">' + esc(r.ex) + '</button></div>').join('');
      return '<div class="wrap">' +
        '<section class="card lead slim"><span class="eyebrow"' + NL.gloss.attr('nl') + '>' + 'de / het' + '</span>' +
        '<h1>' + NL.gloss.prose(NL.t.dehetTitle) + '</h1><p>' + NL.gloss.prose(NL.t.dehetBody) + '</p></section>' +
        col(NL.t.dehetHet, NL.content.hetRules, 'hetRules') +
        col(NL.t.dehetDe, NL.content.deRules, 'deRules') +
        '</div>';
    }
  };

  /* ---------------------------------------------------- Klanken */
  NL.screens.klanken = {
    render() {
      return '<div class="wrap">' +
        '<section class="card lead slim"><span class="eyebrow">' + NL.t.soundsEyebrow + '</span> ' + anchor('sounds') +
        '<h1>' + NL.t.soundsTitle + '</h1>' +
        '<p>' + NL.t.soundsBody + '</p></section>' +
        NL.content.sounds.map(s =>
          '<div class="snd-row' + (s.good ? ' good' : s.warn ? ' warn' : '') + '"><div class="snd-head"><b' + NL.gloss.langAttr(s.g) + '>' + NL.gloss.prose(s.g) + '</b><code>' + esc(s.ipa) + '</code>' +
          (s.good ? '<span class="snd-tag good">' + NL.t.soundsEasy + '</span>' : s.warn ? '<span class="snd-tag warn">' + NL.t.soundsWatch + '</span>' : '') + '</div>' +
          '<p' + NL.gloss.langAttr(s.say) + '>' + NL.gloss.prose(s.say) + '</p></div>').join('') +
        '</div>';
    }
  };
})();
