/* L'usine des genres de conversations : kind({ conversations, file, level, head, fixed }) rend le module d'un
   genre (tools/content/kinds/scenarios.js, scenarios-a2.js), qui coupe, vérifie et fond ses conversations
   (tools/content/lib/kit.js). Sa source n'est pas un élément du cours mais une conversation à venir (sourceOf) :
   une ligne est un scénario entier, que le rédacteur écrit d'après la situation de conversations. Dans le code
   c'est un scénario ; l'apprenant et le glossaire disent « conversation ».
   Une ligne écrite porte six champs :
     icon    un ou deux caractères hors ASCII (un pictogramme)
     title, place, blurb, outro   chacun { fr, en }
     steps   les étapes, dans l'ordre. Une étape est { them: { nl, fr, en, be } } (l'autre parle, en
             audio) ou { you: { ask: { fr, en }, choices: [...], hint: null | { fr, en } } } ; un
             choix est { nl, fr, en, reply: null | { nl, fr, en, be }, note: null | { fr, en } }
   Une conversation de conversations est { id, unit, n, track, place, situation }. Le scénario n'a ni unité ni
   filtre (D22) : unit et n disent au rédacteur dans quel vocabulaire puiser, et rien ne le vérifie. file est le
   fichier que Merge récrit entier, level le niveau écrit sur chaque scénario, head les lignes françaises
   d'en-tête, fixed (facultatif) les fichiers de src/content/ dont un refus peut citer le nom. Le genre est
   passé aux fonctions en paramètre K, jamais en état du module. Merge n'écrit aucune table : son write récrit
   file entier, depuis conversations et les lignes prises. L'empreinte ne couvre rien que Merge écrive :
   relancée, elle récrit le même fichier. Les lignes imprimées sont en anglais, comme celles du kit. */
const fs = require('fs'), path = require('path');
const spelling = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'spelling'));
const { literal: lit } = require('./table');
const { oneLine, sig, quotes, strayQuotes, hasU, uTag, vouvoie, hoeLang } = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'text'));
const { dutchWords, courseWords } = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'dutch'));
const { names, foreignQuotes, bareDutch, htmlTokens, QUOTE_OK } = require(path.join(__dirname, '..', '..', '..', 'test', 'lib', 'quoted'));
const { bareOf } = require('../kinds/examples');

const TOKENS = ['naam', 'stad', 'bedrijf'];

/* La source d'une ligne : sa conversation, dont nl est l'id (l'empreinte la lit), et fr et en la consigne
   de lieu (l'outil de lecture les montre ; l'empreinte ne les lit pas). La conversation n'est pas encore
   dans le cours quand Split coupe ; elle y est après Merge, et l'empreinte ne change pas. */
const sourceOf = (K, C, id) => {
  const c = K.conversations.find(x => x.id === id);
  return c ? { id: c.id, nl: c.id, fr: c.place, en: c.place, unit: c.unit, n: c.n, track: c.track, setting: c.place, situation: c.situation } : undefined;
};

/* Les ids que K.file écrit : ceux de ce genre. Un id du cours qui n'y est pas est écrit à la main ou par
   un autre genre, et les conversations de K ne peuvent pas le reprendre. */
const own = (K, repo) => {
  const f = path.join(repo, 'src', 'content', K.file);
  return new Set(fs.existsSync(f) ? (fs.readFileSync(f, 'utf8').match(/^ {4}id: '[^']+'/gm) || []).map(l => l.slice(l.indexOf('\'') + 1, -1)) : []);
};
/* Le fichier de K.fixed qui écrit l'id, trouvé à ses lignes id: '…' ; '' quand K.fixed n'en a pas ou n'en trouve pas. */
const holder = (K, repo, id) => {
  const f = K.fixed.find(x => fs.existsSync(path.join(repo, 'src', 'content', x)) &&
    Array.from(fs.readFileSync(path.join(repo, 'src', 'content', x), 'utf8').matchAll(/\bid:\s*'([^']+)'/g), m => m[1]).indexOf(id) >= 0);
  return f ? ', written by src/content/' + f : '';
};
function refuseRepeats(K, C, repo) {
  const mine = own(K, repo), seen = new Set();
  K.conversations.forEach(c => {
    const had = C.RAW.scenarios.find(s => s.id === c.id);
    if (had && !mine.has(c.id)) {
      throw new Error('CONVERSATIONS id « ' + c.id + ' » is the id of the course\'s scenario « ' + c.id + ' » (' + had.title.en + ')' + holder(K, repo, c.id) + ': a conversation never repeats an existing scenario\'s id');
    }
    if (seen.has(c.id)) throw new Error('CONVERSATIONS names « ' + c.id + ' » twice');
    seen.add(c.id);
  });
}

/* Split : un lot par conversation de CONVERSATIONS que le cours n'a pas encore, une ligne par lot (le
   lot porte l'id de la conversation). Après Merge, les conversations fondues sont dans le cours : un
   second Split ne coupe rien pour elles, même nommé. Ce genre ignore ctx.ids, et le kit refuse un id
   qu'il ne coupe pas. */
function split(K, C, ctx) {
  refuseRepeats(K, C, ctx.repo);
  const have = new Set(C.RAW.scenarios.map(s => s.id));
  return K.conversations.filter(c => !have.has(c.id)).map(c => ({
    batch: c.id,
    rows: [{ id: c.id, unit: c.unit, n: c.n, track: c.track, setting: c.place, situation: c.situation }]
  }));
}

/* Le cours, son orthographe, son néerlandais et les noms par défaut (pour les citations et le néerlandais nu,
   test/lib/quoted.js), lus une fois par lecture d'un lot. */
const memo = new WeakMap();
function tools(ctx) {
  if (!memo.has(ctx)) {
    const C = ctx.course(), NL = C.NL;
    memo.set(ctx, { NL, S: spelling.open(ctx.repo, NL), dutch: dutchWords(NL), named: names(NL), bare: bareOf(C, ctx.repo) });
  }
  return memo.get(ctx);
}

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const keysOf = (v, want) => isObj(v) && Object.keys(v).sort().join() === want.slice().sort().join();
/* Les bornes des conversations du cours, mesurées : 2 à 4 étapes « them », 3 ou 4 « you », 2 ou
   3 choix par étape « you ». */
const THEM = [2, 4], YOU = [3, 4], CHOICES = [2, 3], LANGS = ['fr', 'en'];
const within = (n, r) => n >= r[0] && n <= r[1];
/* Les champs de prose que le français adresse à l'apprenant : ils tutoient (test/content.js §6, #135). */
const TUTOIE = ['blurb', 'outro', 'ask', 'hint', 'note'];

function check(row, input, ctx) {
  const why = [], T = tools(ctx), S = T.S;
  const say = (where, m) => why.push(where + ': ' + m);
  /* bad : les mots néerlandais que l'orthographe ne connaît pas. mine : le néerlandais de la ligne (nl et be),
     qui n'est pas encore dans le cours. prose : les textes { fr, en } que l'écran cite ou montre, lus plus bas. */
  const bad = new Set(), mine = new Set(), prose = [];
  /* Un texte d'une langue : sur une ligne, sans guillemet droit, guillemets de sa langue seulement et appariés,
     et pas d'autre {jeton} que ceux du cours. */
  const text = (where, s, l) => {
    if (!oneLine(s)) return say(where, 'is a text on one line with no space at either end'), false;
    if (hoeLang(s)) why.push(where + ' writes « hoe lang »: the course writes the duration « hoelang » (#128)');
    const stray = l === 'nl' ? '' : strayQuotes(s, l, ['"']);
    if (stray) say(where, stray);
    else if (l !== 'nl') { const q = quotes(s, l); if (q.why) say(where, q.why); }
    if (l === 'nl' && /["«»“”]/.test(s)) say(where, 'writes no quotation mark');
    if ((l === 'nl' || l === 'fr') && /'/.test(s)) say(where, 'writes a straight apostrophe « \' »: write « ’ »');
    (s.match(/\{[^}]*\}/g) || []).forEach(t => { if (TOKENS.indexOf(t.slice(1, -1)) < 0) say(where, 'the token ' + t + ' is not one of {naam}, {stad}, {bedrijf}'); });
    if (l === 'nl') {
      spelling.tokens(s).filter(t => !S.known(t)).forEach(t => bad.add(t)); courseWords(s).forEach(w => mine.add(w));
      /* Ce que test/lang.js 6d.3 et 6d.4 refuseraient à Merge : un mot de QUOTE_OK ou un mot que la prose plus ancienne
         écrit nu, qui deviendrait du néerlandais du cours. Un mot que le cours enseigne déjà n'est pas refusé. */
      new Set(courseWords(s)).forEach(w => {
        if (T.bare.dutch.has(w)) return;
        if (QUOTE_OK[w]) say(where, '« ' + w + ' » would become Dutch of the course, and test/lang.js 6d.3 then refuses its QUOTE_OK exception (test/lib/quoted.js)');
        else if (T.bare.bare.has(w)) say(where, '« ' + w + ' » would become Dutch of the course, and ' + T.bare.bare.get(w) + ' writes it bare in French and in English (test/lang.js 6d.4)');
      });
    }
    return true;
  };
  /* { fr, en } : les deux sens, avec les mêmes chiffres et les mêmes {jetons}. f est le champ, que 6d lit. */
  const pair = (where, v, f) => {
    if (!keysOf(v, ['fr', 'en'])) return say(where, 'is { fr, en } and nothing else');
    const a = text(where + '.fr', v.fr, 'fr'), b = text(where + '.en', v.en, 'en');
    if (a && b && sig(v.fr) !== sig(v.en)) say(where, 'fr and en hold different digits or {…} tokens');
    if (a && b) prose.push({ where, f, v });
  };
  /* { nl, fr, en } (+ be) : une réplique de l'autre, ou un choix. */
  const line = (where, v, extra) => {
    const keys = ['nl', 'fr', 'en'].concat(extra);
    if (!keysOf(v, keys)) return say(where, 'is { ' + keys.join(', ') + ' } and nothing else');
    const a = text(where + '.nl', v.nl, 'nl'), b = text(where + '.fr', v.fr, 'fr'), c = text(where + '.en', v.en, 'en');
    if (extra.indexOf('be') >= 0) text(where + '.be', v.be, 'nl');
    if (b && c && sig(v.fr) !== sig(v.en)) say(where, 'fr and en hold different digits or {…} tokens');
    if (a && b && c && hasU(v.nl) && /\((formal|informal)/.test(v.en) && v.en.indexOf(uTag(v.fr)) < 0) {
      say(where + '.en', '« ' + v.nl + ' » says u and its English carries a register label: the label must be « ' + uTag(v.fr) + ' »');
    }
    return a;
  };

  if (typeof row.icon !== 'string' || !/^[^\x00-\x7f]+$/.test(row.icon) || Array.from(row.icon).length > 2) say('icon', 'is one or two non-ASCII characters, a pictogram');
  ['title', 'place', 'blurb', 'outro'].forEach(f => pair(f, row[f], f));
  if (!Array.isArray(row.steps)) say('steps', 'is a list');
  else {
    const them = row.steps.filter(s => isObj(s) && 'them' in s).length, you = row.steps.filter(s => isObj(s) && 'you' in s).length;
    if (!within(them, THEM)) say('steps', 'holds ' + THEM[0] + ' to ' + THEM[1] + ' steps of theirs (them), like the conversations of the course: ' + them + ' here');
    if (!within(you, YOU)) say('steps', 'holds ' + YOU[0] + ' to ' + YOU[1] + ' steps of yours (you), like the conversations of the course: ' + you + ' here');
    row.steps.forEach((st, i) => {
      const at = 'steps[' + i + ']';
      if (!isObj(st) || Object.keys(st).length !== 1 || (!('them' in st) && !('you' in st))) return say(at, 'is { them: … } or { you: … } and nothing else');
      if (i === 0 && !st.them) say(at, 'the first step is theirs (them): the other speaks first');
      if (i > 0 && st.them && row.steps[i - 1] && row.steps[i - 1].them) say(at, 'two steps of theirs in a row: the learner answers in between');
      if (st.them) return line(at + '.them', st.them, ['be']);
      const y = st.you, w = at + '.you';
      if (!keysOf(y, ['ask', 'choices', 'hint'])) return say(w, 'is { ask, choices, hint } and nothing else');
      pair(w + '.ask', y.ask, 'ask');
      if (y.hint !== null) pair(w + '.hint', y.hint, 'hint');
      if (!Array.isArray(y.choices) || !within(y.choices.length, CHOICES)) return say(w + '.choices', 'holds ' + CHOICES[0] + ' or ' + CHOICES[1] + ' choices, like the conversations of the course');
      const seenNl = new Set();
      y.choices.forEach((c, k) => {
        const cw = w + '.choices[' + k + ']';
        if (!keysOf(c, ['nl', 'fr', 'en', 'reply', 'note'])) return say(cw, 'is { nl, fr, en, reply, note } and nothing else: reply and note are null when absent');
        line(cw, { nl: c.nl, fr: c.fr, en: c.en }, []);
        if (oneLine(c.nl) && seenNl.has(c.nl)) say(cw, 'says what another choice of the step says');
        seenNl.add(c.nl);
        if (c.reply !== null) line(cw + '.reply', c.reply, ['be']);
        if (c.note !== null) pair(cw + '.note', c.note, 'note');
      });
    });
  }
  /* Ce que test/lang.js 6d refuserait à Merge (lu champ par champ comme lui : ni les répliques, ni les choix, ni
     les réponses, que l'écran ne cite pas). title et place ne citent rien. Ailleurs, ce qu'une prose cite est du
     néerlandais du cours (ou de la ligne), et une traduction va entre parenthèses ; et un mot du néerlandais du
     cours que le français et l'anglais écrivent tous deux nu se cite. place ne montre pas de mot nu : {stad} y
     entre. Le texte de l'apprenant n'entre pas dans title, que l'écran montre en HTML (6d.7) : place, échappé, le
     garde. */
  const dutch = new Set(T.dutch);
  mine.forEach(w => dutch.add(w));
  const fill = s => T.NL.content.fill(s), list = a => a.map(t => '« ' + t + ' »').join(', ');
  prose.forEach(({ where, f, v }) => {
    if (TUTOIE.indexOf(f) >= 0 && vouvoie(v.fr)) say(where + '.fr', 'vouvoie the learner (« vous », « votre », « vos », « dites », « faites » or an imperative in -ez): the conversations say « tu » (#135)');
    LANGS.forEach(l => {
      htmlTokens(f, v[l]).forEach(t => say(where + '.' + l, t + ' is the learner\'s text, and ' + f + ' is shown as HTML: write no token there'));
      if (f === 'title' || f === 'place') { if (/[«»“”]/.test(v[l])) say(where + '.' + l, 'carries no quotation marks: the screen cites nothing there'); return; }
      const r = foreignQuotes(T.NL, fill(v[l]), dutch);
      if (!r.paired && !why.some(w => w.indexOf(where + '.' + l + ': ') === 0)) say(where + '.' + l, 'has a quote mark with no partner, or an empty quote');
      r.foreign.forEach(q => say(where + '.' + l, 'quotes « ' + q + ' », which is not Dutch of the course: a translation goes in parentheses, with no quotes'));
    });
    if (f === 'place') return;
    const r = bareDutch(T.NL, dutch, T.named, f, fill(v.fr), fill(v.en));
    if (r.bare.length) say(where, list(r.bare) + ' is Dutch of the course, written bare in fr and in en: quote it, or use the French or English word');
  });
  if (bad.size) {
    why.push(list(Array.from(bad)) + ' is not Dutch that OpenTaal or flemish.tsv knows: pick another word');
  }
  return why;
}

/* Le texte du fichier : l'en-tête, puis chaque conversation de CONVERSATIONS qui a une ligne prise, dans
   l'ordre. Les chaînes s'écrivent entre apostrophes droites, échappées ; l'icône en séquence \u{…}, comme
   le fichier écrit à la main. */
const pairLit = g => '{ fr: ' + lit(g.fr) + ', en: ' + lit(g.en) + ' }';
const icon = s => '\'' + Array.from(s).map(c => '\\u{' + c.codePointAt(0).toString(16).toUpperCase() + '}').join('') + '\'';
function scenarios(K, list) {
  const lines = K.head.slice();
  list.forEach(({ c, row }) => {
    lines.push('', '  S({',
      '    id: ' + lit(c.id) + ', track: ' + lit(c.track) + ', level: \'' + K.level + '\', icon: ' + icon(row.icon) + ',',
      '    title: ' + pairLit(row.title) + ', place: ' + pairLit(row.place) + ',',
      '    blurb: ' + pairLit(row.blurb) + ',',
      '    steps: [');
    row.steps.forEach((st, i) => {
      const comma = i < row.steps.length - 1 ? ',' : '';
      if (st.them) {
        lines.push('      T(' + lit(st.them.nl) + ', ' + pairLit(st.them) + ', ' + lit(st.them.be) + ')' + comma);
        return;
      }
      const y = st.you;
      lines.push('      Y(' + pairLit(y.ask) + ', [');
      y.choices.forEach((ch, k) => {
        const args = [lit(ch.nl), pairLit(ch)];
        if (ch.reply !== null || ch.note !== null) args.push(ch.reply === null ? 'null' : '{ nl: ' + lit(ch.reply.nl) + ', fr: ' + lit(ch.reply.fr) + ', en: ' + lit(ch.reply.en) + ', be: ' + lit(ch.reply.be) + ' }');
        if (ch.note !== null) args.push(pairLit(ch.note));
        lines.push('        C(' + args.join(', ') + ')' + (k < y.choices.length - 1 ? ',' : ''));
      });
      lines.push('      ]' + (y.hint !== null ? ', ' + pairLit(y.hint) : '') + ')' + comma);
    });
    lines.push('    ],', '    outro: ' + pairLit(row.outro), '  });');
  });
  lines.push('})();');
  return lines;
}

/* Merge : refuse un id de conversations que le cours a écrit à la main (le cours a pu bouger depuis
   Split), avant d'écrire ; puis récrit le fichier entier, dans l'ordre de conversations. Le fichier peut
   déjà tenir ces conversations (Merge relancée) : il est récrit à l'identique. Une conversation qu'il tient
   et qu'aucune ligne prise n'écrit serait perdue : Merge la refuse. */
function write(K, taken, ctx) {
  const C = ctx.course();
  refuseRepeats(K, C, ctx.repo);
  const by = new Map(taken.map(x => [x.id, x]));
  own(K, ctx.repo).forEach(id => {
    if (!by.has(id)) throw new Error(K.file + ' holds the conversation ' + id + ', and no taken row writes it: Merge rewrites the file whole');
  });
  const list = K.conversations.filter(c => by.has(c.id)).map(c => ({ c, row: by.get(c.id).row }));
  const file = path.join(ctx.repo, 'src', 'content', K.file), old = fs.readFileSync(file, 'utf8'), eol = /\r\n/.test(old) ? '\r\n' : '\n';
  fs.writeFileSync(file, scenarios(K, list).map(l => l + eol).join(''));
  return ['ok ' + K.file + ' ' + list.length + ' scenarios'];
}

function kind(o) {
  const K = { conversations: o.conversations, file: o.file, level: o.level, head: o.head, fixed: o.fixed || [] };
  return {
    stamp: [c => c.track, c => c.setting, c => c.situation],
    fields: ['icon', 'title', 'place', 'blurb', 'steps', 'outro'],
    tables: [],
    sourceOf: (C, id) => sourceOf(K, C, id),
    split: (C, ctx) => split(K, C, ctx),
    check,
    forMaintainer: () => '',
    readWhole: () => 'course-written',
    merge: () => ({}),
    write: (taken, ctx) => write(K, taken, ctx),
    CONVERSATIONS: o.conversations,
    scenarios: list => scenarios(K, list)
  };
}

module.exports = { kind };
