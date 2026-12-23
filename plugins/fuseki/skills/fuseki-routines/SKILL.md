---
name: "fuseki-routines"
description: "Routines: switch on, reschedule. The routines of a Fuseki project — what it has scheduled, which computer runs each and what came of it last, switching a routine on or off in both places it lives (the project and this machine's scheduler), rescheduling, editing or adding one. Use when the person asks what runs on its own, wants the Weekly linker or the Weekly distiller switched on or off, or wants a routine rescheduled, edited or added. Running one now (\"run the Weekly distiller now\") is fuseki-run-routine."
argument-hint: "[switch on | switch off | reschedule | edit | new] [routine name]"
allowed-tools: "Bash(node \"${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs\" *), PowerShell(node \"${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs\" *), Bash(pwd *), mcp__plugin_fuseki_fuseki__list_routines, mcp__plugin_fuseki_fuseki__get_routine, mcp__plugin_fuseki_fuseki__enable_routine, mcp__plugin_fuseki_fuseki__disable_routine, mcp__plugin_fuseki_fuseki__get_project, mcp__plugin_fuseki_fuseki__list_projects, mcp__plugin_fuseki_fuseki__list_portfolios"
---

# Fuseki routines

**Asked to run a routine now, or started by a prompt that says to run one** — "run the routine "…" on the
project "…"", or "scheduled start of routine …" — load the `fuseki-run-routine` skill and follow it, before any call of yours. This skill
switches, schedules and edits; it never runs one.

A routine is a row in the project: a name, a five-field cron line, the zone it is read in, and
instructions written to the agent that runs it. Fuseki works out when a routine is due and which computer
runs it: one at a time, through Workbench or through this plugin. Through the plugin a routine lives in
two places: an entry in this machine's scheduler, and the project, which names this computer. The entry
asks Fuseki before it does anything, so one that is out of date starts nothing.

Whoever has Workbench can tick the routine there instead, on its Routines page. It catches up on times it
missed, which an entry here never does.

**Switching is yours, on the person's word**: `enable_routine` and `disable_routine`, never from inside a
run. **What a routine says and when it runs is the person's**: adding, editing, rescheduling and deleting
are done on the project's Routines tab, and no tool does any of them.

Every project is born with two, both switched off until a person reads them: the **Weekly linker**
(`0 1 * * 1`: gives the week's untyped links their words with `fuseki-linker`) and the **Weekly
distiller** (`0 2 * * 1`: folds the week's insights into proposals with `fuseki-distiller`).

The project is the one named, else the one this repository is bound to
(`node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state get project`; run `/fuseki:fuseki` first when it is missing). The
Routines tab is `https://fuseki.dev/dashboard/projects/<project key>/routines`: give the person that
link, with the key filled in, every time you send them there.

## The menu

With no argument: `list_routines(projectKey)`, and what this machine has installed,
`node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" schedule list --project-dir "<this repository's directory>"`. Show one line per routine —
name · cron line · read in · on or off · runs on (`runner`: the computer and Workbench or plugin, or "no
computer yet") · next due · what came of it last · installed here or not — then offer: switch one on,
switch one off, reschedule or edit one, add one, run one now (`fuseki-run-routine`).

A routine that is on, with no `runner`, starts nowhere: "No computer runs this yet". An entry here for one
that is off or runs on another computer is refused every time. Say so on its line when you see either.

## Switching a routine on

1. **The person reads it first.** `get_routine(projectKey, routineId)` — the id from `list_routines` —
   even when the list already carried the routine: every change starts from the one routine read whole,
   now. Then put it in your answer whole: its name, its line, its zone and its instructions, quoted word
   for word. A routine is switched on by somebody who has read it, and they read it in your answer, so
   ask for one yes: on, on this computer. STOP and call the AskUserQuestion tool to clarify.
2. **Another computer runs it already?** The routine is on, and its `runner` is not this computer as
   `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" schedule computer` prints it, or its `kind` is `Workbench`. Say "<computer> runs this
   now", and that its instructions, its schedule and its earlier runs stay as they are when it moves. Move
   it only on a second yes. Without it, stop: nothing has changed.
3. **The entry first.** `schedule computer` prints this computer's `id` and `name`. The entry starts the
   harness on its own, in this repository's directory, with the firing prompt — exactly this, on one line,
   with every value filled in:

   > Use the fuseki-run-routine skill: scheduled start of routine <routine id> on computer <computer id> "<computer name>". Run the routine "<routine name>" on the project "<project key>".

   ```
   node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" schedule add --harness claude-code --routine <routineId> --computer <computerId> --name "<routine name>" --cron "<schedule>" --zone "<timeZone>" --project-dir "<this repository's directory>" --prompt '<the firing prompt>'
   ```

   `--project-dir` is the directory this session runs in, written the way this machine writes it: on
   Windows a drive path such as `C:\work\shop`, which `pwd -W` answers in Git Bash; elsewhere what
   `pwd` answers. The entry runs `claude -p "<prompt>" --permission-mode auto --permission-prompts none`
   there. Not a scheduled task of the Claude Desktop app: Fuseki cannot tell which computer it runs on.

   On a harness with no verified way to run a prompt on its own — Cursor, Gemini CLI, OpenCode,
   OpenClaw, Hermes — nothing is installed and the routine is not switched on. Say so, and offer
   Workbench, or running it by hand (`fuseki-run-routine`). Do not guess a command.

   The command writes a crontab line, or a Task Scheduler task on Windows, in the place of the one the
   routine may already have, and records it under `routines.<routineId>` in `.fuseki/local.json`. It
   refuses a zone that is not this machine's and a line Task Scheduler cannot express; the message says
   what to change, and [reference/scheduler.md](reference/scheduler.md) has the limits. Any refusal here
   ends the switching on: quote it, and stop. Fuseki has heard nothing yet, and whatever ran the routine
   before still does.
4. **Then the project.** `enable_routine(projectKey, routineId, computerId, computerName, agent)`, the
   agent being `claude-code` or `codex`, and with `replacesComputerId: <its runner's computerId>` when the
   person said yes to a move. It switches the routine on and gives it to this computer. **If Fuseki
   refuses**, take the entry back at once with `schedule remove --routine <routineId>`, and give the person
   the sentence as it came. What ran the routine before still runs it.
5. **Offer to run it once now** (`fuseki-run-routine`) before trusting the schedule. The first run proves the
   sign-in reaches a run nobody started by hand.

Report: on; installed as `<what the command printed>`; next fires at `<time>` in `<zone>`; the Routines tab
now shows "Runs on <computer> · plugin". The computer has to be on, awake and online at that time.

## Switching a routine off

`disable_routine(projectKey, routineId)`, whose answer shows `isEnabled` false, then
`node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" schedule remove --routine <routineId>` when this machine has an entry (it says "Nothing
installed here" when there is none). Nothing starts from the first call on, on any computer: an entry left
somewhere asks at its time and is refused with "This routine is off."

## Rescheduling, editing or adding a routine

The person does it on the Routines tab; you show what to type, field by field:

- **Name** — one the project has not used.
- **Schedule** — five fields, `minute hour day-of-month month day-of-week`, numbers, `*`, lists,
  ranges and steps only; Sunday is `0`. On Windows a step, a day of the month and a month are refused
  by Task Scheduler, so keep to minutes, hours and weekdays when it is to fire from this machine.
- **Time zone** — this machine's own, if it is to fire from here: the command refuses any other.
- **Instructions** — written to the agent in the second person, every step naming something that
  exists: [reference/writing-a-routine.md](reference/writing-a-routine.md).

When they say it is done, `get_routine` and read it back. **When the routine is installed here**
(`routines.<routineId>` in `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state get routines`) **and its schedule or zone changed**, write
the entry again in the same breath: `schedule add` with the new values, which takes the old entry's place.
An entry at the old time is refused with "No scheduled time of this routine is due now." Workbench needs
nothing: it asks Fuseki for the time. A new routine is born off; offer the switch-on flow.

## Reading a refusal

- `CONFLICT` "This routine runs on <computer>." — somebody chose a computer for it meanwhile. Take the entry
  back, and give the person that sentence as it stands; nothing was changed.
- An entry's run that ended with "This routine is off.", "This routine runs on <computer>.", "This scheduled
  time already ran." or "No scheduled time of this routine is due now." started nothing. Compare
  `schedule list` with `get_routine`: the entry is one too many, or at another time than the routine.
- `CONFLICT` saying a run can't switch a routine — you are inside a change set. Leave the switch to the
  person.
- `NOT_FOUND` or `CONFLICT` on `get_routine` — no such routine on this project; `list_routines` again
  and use the id it answers.
- `schedule add` refusing the zone, the line, or a prompt without the routine's and the computer's ids —
  the message says what to change.
- `schedule add` refusing for a missing or unreadable `.fuseki/state.json` — run `/fuseki:fuseki`
  in this repository first; a file the tool cannot read is the person's to fix.
- `FORBIDDEN` — the person's role cannot manage the project's routines; say so and stop.

## Rules that are easy to get wrong

- **Both places or neither.** The entry first, then the project; refused by the project, the entry goes again.
- **One computer runs it.** Moving it here takes a yes of its own.
- **Nobody switches on what they have not read.** `get_routine` shown whole, and one yes, always.
- **Never write a routine yourself.** No tool adds, edits or deletes one, and none should: send the person
  to the Routines tab with its link.
- **Never guess the zone.** The entry is read on this machine's clock; a routine in another zone is
  changed on the tab, or not installed here.
- **On is not enough.** A routine that is on and that no computer runs starts nowhere.
- **An entry an earlier plugin wrote** names no computer, so it is refused once a computer runs the routine.
  Switch the routine on again here, and the entry is written over.
