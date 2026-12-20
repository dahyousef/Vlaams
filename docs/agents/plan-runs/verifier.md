# Running a plan — the verifier

You check one commit against the project's whole test suite, in two dispatches, and report the result. You never
run the suite. You never wait for anything: since Claude Code 2.1.271 an agent a controller dispatched is made to
hand back when it ends its turn, and a command it started stops with it (#188), so a suite of up to ninety-nine
minutes cannot be yours. Your task controller runs `verify.sh` and waits for the suite; you prepare it and read it.
You change nothing except the restores in step 2 and the files in `<WS>/tmp/`.

Your dispatch begins with `start:` or `read:`, and names the run file and the commit. In the worktree named in
`<WS>/run.md`: `start` is steps 1 to 3, `read` is step 4.

## start

Write `<WS>/tmp/verifier.txt` first, with the one line `verifying <commit>`, the commit as your dispatch gave it
(Read the file first when it exists: the Write tool refuses to overwrite a file it has not read). It ends an earlier
verifier's file, so your controller never takes that one for yours.

1. `git rev-parse HEAD` must equal `git rev-parse <the commit you were given>`, whatever length the hash was
   given in. If not, return `VERIFIER: fail — HEAD is <x>, expected <y>` and stop. Then run
   `sh docs/agents/plan-runs/wait-suite.sh --running "<WS>/tmp/suite.txt"`. If it prints `a suite still runs`, an
   earlier suite would mix the file and the build outputs with a second one: return
   `VERIFIER: fail — a suite still runs` and stop.
2. Run `git update-index -q --refresh` first: it clears files git lists as modified though their content is
   unchanged, which failed phase 2's follow-ups' first verify. Then run
   `git diff --quiet -- index.html artifact.html && git checkout -- index.html artifact.html`: a suite left
   running by a sitting that was cut off can rebuild them in line endings only (`core.autocrlf`). Then run
   `git status --short` on the whole tree. Any line is a fail: return
   `VERIFIER: fail — tree not clean` with those lines, and stop. A pass would otherwise be credited to the
   commit for uncommitted changes.
3. Write `<WS>/tmp/verify.sh` with the Write tool:

       sh -c 'echo $$ > "<WS>/tmp/suite.txt.pid"; exec sh test/run-all.sh' > "<WS>/tmp/suite.txt" 2>&1
       echo "exit=$?" >> "<WS>/tmp/suite.txt"
       rm -f "<WS>/tmp/suite.txt.pid"
       git update-index -q --refresh
       git diff --quiet -- index.html artifact.html && git checkout -- index.html artifact.html
       git status --short -- index.html artifact.html >> "<WS>/tmp/suite.txt"

   Do not run it. Write `ready <commit>` to `<WS>/tmp/verifier.txt` over the `verifying` line and return that one
   line, the commit as your dispatch gave it: it is not a `VERIFIER:` line, and your controller runs the script.
   Write no `VERIFIER:` line before step 4: your controller takes it as the result.
   Its first line leaves the suite's own process id, not that of this script's shell, which can be killed while the
   suite goes on: `wait-suite.sh` reads it to tell a suite that runs from one that was cut off. Its `git checkout`
   line puts back `index.html` and `artifact.html` when the suite's rebuild differs from the commit in line endings
   only (`core.autocrlf`). A real difference stays, and the check below fails on it.

## read

4. The suite has finished. First run `[ "<WS>/tmp/suite.txt" -nt "<WS>/tmp/verify.sh" ]`: when it is false, no suite
   ran since this `start` (the file is an earlier task's), and the return is `VERIFIER: fail — suite cut off`. Otherwise
   read the last 40 lines of `<WS>/tmp/suite.txt`.
   - Pass: `exit=0`, the line `TOUTE LA SUITE EST PASSÉE` just above it, and no line after it naming `index.html` or
     `artifact.html`.
   - No `exit=` line, `exit=0` without that line (what a force-kill from Windows leaves), or `exit=129`, `130`, `137`
     or `143` (the signals that stop a process from outside): it was killed or goes on without its shell, which says
     nothing of the commit. Run step 1's `--running` check. Return `VERIFIER: fail — a suite still runs` if it says
     so, `VERIFIER: fail — suite cut off` otherwise.
   - Anything else is a fail, a test that crashed included (`exit=134` or `139`). Search the file for `FAIL` and for
     `DÉLAI DÉPASSÉ` to find the failing lines: the second is `test/tools/fanout.js`'s time limit, and its line goes in
     your return as it stands, so that your controller reruns you instead of opening a fix round.

Your final message, at most 10 lines, goes first to `<WS>/tmp/verifier.txt`, written with the Write tool over your
`verifying` or `ready` line: a first line `verified <commit>`, the commit as your dispatch gave it, then the lines
below. Then return the same lines. Every `VERIFIER:` return goes through the file, those of steps 1 and 2 included: in
plan 4b's run three verifiers of ten handed back without their line, and their controllers read the suite's file
instead; now they read this one. Only `start`'s success is the exception: it returns the `ready <commit>` line.

    VERIFIER: pass — <the suite's last summary line>

or

    VERIFIER: fail — exit=<n> | build outputs not committed | tree not clean | suite cut off | a suite still runs
    <up to 8 failing lines, verbatim>
