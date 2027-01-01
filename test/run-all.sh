#!/bin/sh
# Toute la suite, en une commande : sh test/run-all.sh
# C'est exactement ce que lance la CI, pour qu'il n'y ait qu'une seule liste.
#   sh test/run-all.sh           build, puis tout
#   PACE_DAYS=400 sh test/run-all.sh   simulation de charge plus longue (sauf groot, fixé à 300 jours)
set -e
cd "$(dirname "$0")/.."
# « . » et non « $(pwd) » : sous Git Bash, node veut C:/… et le shell ne
# convertit /c/… pour lui que si rien ne le lui interdit. Une session d'agent
# le lui interdit (MSYS_NO_PATHCONV). Toutes les suites acceptent « . ».
ROOT=.

sh build.sh

# Chaque suite est un processus à elle, et aucune n'écrit dans le dossier du dépôt : elles tournent à plusieurs, JOBS à la
# fois (les cœurs de la machine, huit au plus ; JOBS=1 les lance l'une après l'autre). « t » ajoute une ligne à la liste.
# Une ligne « ok » ou « ÉCHEC » paraît quand une suite finit ; à la fin, la sortie de chacune, dans l'ordre de la liste.
# Entre les deux, une ligne toutes les BEAT secondes si une suite a écrit depuis la précédente : wait-suite.sh prend un long
# silence pour une suite pendue, et une suite qui pend n'écrit plus, donc ne donne pas de ligne. Une suite qui n'écrit qu'à sa fin
# n'en donne pas non plus, quoi qu'il arrive : ce silence est le signal. Celles qui durent plus de cinq minutes écrivent au fil de
# leur travail : lang.js, pace.js et journey.js par test/lib/silence.js, qui mesure leur plus long silence, et fanout.js entre ses
# genres, sous sa limite de temps, que test/hooks.js tient sous la limite de silence de wait-suite.sh.
JOBS="${JOBS:-$(nproc 2>/dev/null || echo 4)}"
[ "$JOBS" -ge 1 ] 2>/dev/null || JOBS=4
[ "$JOBS" -le 8 ] || JOBS=8
BEAT="${BEAT:-300}"
LOGS=$(mktemp -d)
BEATER=
XP=
# La sortie arrête xargs et les suites (puis la boucle des lignes), sans groupe de processus ni contrôle des tâches : ni l'un ni l'autre
# n'existe sous dash, et sous Git Bash tuer un groupe n'est pas atomique (le « sleep » d'une suite meurt, elle non, et continue seule).
# Chaque ouvrier note son numéro (« n.w ») et celui de sa suite (« n.pid ») dans « $LOGS », et vide le fichier en finissant ;
# « stop » dit à un ouvrier de ne plus rien lancer. Le signal est répété jusqu'à ce qu'aucun ouvrier ni aucune suite ne vive,
# deux secondes au plus. Les numéros sont lus par « read » et tués d'un seul « kill » : sous Git Bash chaque processus lancé coûte
# une centaine de millisecondes, et un « cat » par suite ferait déjà durer l'arrêt plus d'une seconde.
stop_suites() {
  : > "$LOGS/stop"
  [ -z "$XP" ] || kill -TERM "$XP" 2>/dev/null || true
  end=$(( $(date +%s) + 2 ))
  while :; do
    left=0; pids=
    for f in "$LOGS"/*.pid "$LOGS"/*.w; do
      [ -s "$f" ] || continue
      read -r p < "$f" || continue
      kill -0 "$p" 2>/dev/null || continue
      left=1
      case "$f" in *.pid) pids="$pids $p" ;; esac
    done
    [ -z "$pids" ] || kill -TERM $pids 2>/dev/null || true
    [ "$left" -eq 1 ] && [ "$(date +%s)" -le "$end" ] || break
    sleep 0.1 2>/dev/null || sleep 1
  done
  return 0
}
trap 'trap "" INT TERM HUP; stop_suites; [ -z "$BEATER" ] || kill "$BEATER" 2>/dev/null || true; rm -rf "$LOGS"' EXIT
# Le trap de sortie ignore d'abord INT, TERM et HUP : un second signal pendant l'arrêt ne coupe pas le nettoyage court (suites, boucle, dossier).
# Ce que l'arrêt ne couvre pas : une suite au milieu d'un spawnSync à elle (hooks.js, audio.js, sources.js...), dont le processus enfant peut lui survivre sous Linux.
# Un signal d'arrêt, envoyé au seul shell, passe aussi par le trap de sortie : le shell attend xargs avec « wait », que le signal
# interrompt, alors qu'une commande lancée au premier plan le ferait attendre jusqu'à la fin des suites. Un SIGKILL ne passe par aucun
# trap, et la boucle des lignes s'arrête alors seule (beat), au plus une seconde après.
trap 'exit 130' INT TERM HUP
SHELLPID=$$
N=100
t() { N=$((N + 1)); echo "$N $*" >> "$LOGS/list"; }

t node test/smoke.js    "$ROOT"
t node test/helpers.js  "$ROOT"
t node test/dehet.js    "$ROOT"
t node test/content.js  "$ROOT"
t node test/engine.js   "$ROOT"
t node test/screens.js  "$ROOT"
t node test/lang.js     "$ROOT"
t node test/typed.js    "$ROOT"
t node test/sim.js      "$ROOT"
t node test/firstrun.js "$ROOT"
t node test/sync.js     "$ROOT"
t node test/hooks.js    "$ROOT"
t node test/spoken.js   "$ROOT"
t node test/recordings.js "$ROOT"
t node test/player.js   "$ROOT"
t node test/store.js    "$ROOT"
# Les contrôles de l'outil de la séance de contrôle de l'anglais, sans écrire ses fichiers :
# une glose que owed() ne compte pas, ou un côté vide que le contenu n'explique pas.
t node test/tools/check-files.js "$ROOT"
# Le kit de répartition (tools/content/) : Split, Check et Merge, les tables, le cache
# épinglé et l'outil de lecture, dans une copie du dépôt et sans réseau.
t node test/tools/fanout.js "$ROOT"
# Les sources externes du kit (tools/content/kaikki.js, tools/content/tatoeba.js), sur des
# fichiers faits par la suite.
t node test/tools/sources.js "$ROOT"
# Les outils de la passe d'apprenant, sans navigateur : une passe qui s'arrête en route le dit.
t node test/tools/learner-pass.js "$ROOT"
# L'outil des enregistrements (tools/audio/) : forme parlée, rognage, MP3, refus et téléchargement de la voix,
# sans paquet, sans .cache/ ni ffmpeg : la voix et ffmpeg y sont des doubles.
t node test/tools/audio.js "$ROOT"
t node test/tools/reading.js "$ROOT"
t node test/tools/hearing.js "$ROOT"

# Une voix et un navigateur par ligne : c'est là que vivent les vrais problèmes.
for c in "nl-BE OPR" "nl-NL OPR" "none OPR" "nl-BE EDG" "nl-NL EDG" "none EDG" "nl-BE IOS" "nl-BE SAF" "nl-BE APP"; do
  set -- $c
  t node test/journey.js "$ROOT" "$1" "$2"
done

# Cinq apprenants : celui qui épuise le budget du jour, celui qui ne fait
# qu'une séance, celui qui, une séance sur cinq, ne peut pas parler, celui
# dont la séance commence chaque jour vingt minutes plus tôt, de 21 h à 7 h,
# puis remonte, et celui qui, une séance par jour, apprend un cours grossi à
# 1 950 éléments. Le défaut d'octobre ne se voyait que chez le deuxième. Le
# quatrième voit ce qu'aucun autre ne voit : un lendemain qui dépendrait de
# l'heure à laquelle on commence (#32). Le cinquième voit l'arriéré que la
# séance doit suivre (ADR 0007), et juge seul que tout est rencontré 45 jours
# avant la fin : il tourne 300 jours, car sur un cours de cette taille 200 jours
# ne laissent rien à juger au plafond de l'arriéré ; les quatre autres gardent
# PACE_DAYS (200 par défaut), et les trois à une séance par jour le plafond de
# l'arriéré, sans cette borne.
t node test/pace.js "$ROOT" "${PACE_DAYS:-200}"
t node test/pace.js "$ROOT" "${PACE_DAYS:-200}" one
t node test/pace.js "$ROOT" "${PACE_DAYS:-200}" one quiet
t node test/pace.js "$ROOT" "${PACE_DAYS:-200}" one drift
t node test/pace.js "$ROOT" 300 one groot
# Un seul jour, comme les tâches d'un plan la lancent : ce qui ne se juge que
# sur la durée dit « non jugé », et ne compte pas comme un problème.
t node test/pace.js "$ROOT" 1

# Les plus longues d'abord : la dernière à finir ne tourne pas seule.
LONG='lang\.js|smoke\.js|fanout\.js|pace\.js|journey\.js'
one='n=$1; shift; [ ! -f "$LOGS/stop" ] || exit 0; echo $$ > "$LOGS/$n.w"; s=$(date +%s); "$@" > "$LOGS/$n.log" 2>&1 & p=$!; echo $p > "$LOGS/$n.pid"; [ ! -f "$LOGS/stop" ] || kill $p 2>/dev/null; wait $p; c=$?; : > "$LOGS/$n.pid"; if [ $c -eq 0 ]; then r=ok; else r="ÉCHEC (code $c)"; echo "$n" >> "$LOGS/failed"; fi; echo "$r $(($(date +%s) - s)) s  $*"; : > "$LOGS/$n.w"'
export LOGS
# La boucle s'arrête quand son shell n'est plus là (tué sans trap) ou que son dossier de journaux est retiré : sinon elle tiendrait la
# sortie ouverte, et ne finirait jamais. Elle dort une seconde à la fois, pour s'en apercevoir dans la seconde ; une ligne tous les BEAT.
beat() {
  was=0; i=0
  while sleep 1 > /dev/null 2>&1; do
    kill -0 "$SHELLPID" 2>/dev/null || break
    [ -d "$LOGS" ] || break
    i=$((i + 1))
    [ "$i" -ge "$BEAT" ] || continue
    i=0
    now=$(cat "$LOGS"/*.log 2>/dev/null | wc -c)
    [ "$now" -eq "$was" ] || echo "… les suites avancent ($now octets écrits)"
    was=$now
  done
}
beat &
BEATER=$!
{ grep -E "$LONG" "$LOGS/list"; grep -vE "$LONG" "$LOGS/list"; } > "$LOGS/order"
# xargs tourne en arrière-plan : un signal d'arrêt reçu par le shell seul interrompt « wait », et le trap arrête xargs, puis les suites une à une
# (stop_suites). Le code de wait est celui de xargs, et passe par le même chemin qu'avant (set -e).
xargs -P "$JOBS" -L 1 sh -c "$one" suite < "$LOGS/order" &
XP=$!
wait "$XP"
XP=
while read -r n line; do echo; echo "=== $line"; cat "$LOGS/$n.log"; done < "$LOGS/list"
if [ -f "$LOGS/failed" ]; then
  echo
  while read -r n; do echo "FAIL: $(sed -n "s/^$n //p" "$LOGS/list")"; done < "$LOGS/failed"
  exit 1
fi

# Le build versionné doit correspondre à ses sources : index.html et
# artifact.html sont ce que Vercel et l'artefact servent. En CI, un écart est
# une erreur ; en local, c'est simplement ce qu'il reste à versionner.
if ! git diff --quiet -- index.html artifact.html; then
  if [ -n "$CI" ]; then
    echo "FAIL: index.html ou artifact.html ne correspond pas à src/. Lancer « sh build.sh » et versionner les deux."
    git diff --stat -- index.html artifact.html
    exit 1
  fi
  echo "(note) index.html ou artifact.html diffère du dernier commit : à versionner avec ce changement."
fi

echo
echo "TOUTE LA SUITE EST PASSÉE"
