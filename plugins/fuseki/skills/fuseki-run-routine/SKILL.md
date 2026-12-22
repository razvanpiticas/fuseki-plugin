---
name: "fuseki-run-routine"
description: "Run a routine now — a routine of a Fuseki project, by its name, in this session: \"run the Weekly linker on FUS\", \"run the Weekly distiller now\", or any other routine of a project. This session does the work itself, whether the routine is switched on or off and whichever computer runs it, its next scheduled time stays as it is, and the run is listed under the routine with its report in the inbox. It is also what a scheduled entry starts: \"scheduled start of routine <id> on computer <id> \"<name>\"\", or \"run the routine \"<name>\" on the project \"<key>\"\". Use it for every request to run a routine. Switching a routine on or off, moving it to a computer, rescheduling or editing one is fuseki-routines."
argument-hint: "<routine name> on <project key>"
allowed-tools: "Bash(date *), mcp__plugin_fuseki_fuseki__list_projects, mcp__plugin_fuseki_fuseki__get_project, mcp__plugin_fuseki_fuseki__list_portfolios, mcp__plugin_fuseki_fuseki__list_routines, mcp__plugin_fuseki_fuseki__get_routine, mcp__plugin_fuseki_fuseki__start_change_set, mcp__plugin_fuseki_fuseki__observe_change_set, mcp__plugin_fuseki_fuseki__complete_change_set, mcp__plugin_fuseki_fuseki__get_change_set, mcp__plugin_fuseki_fuseki__list_change_sets"
---

# Run a Fuseki routine

A routine is a project's scheduled work: a name, a schedule, and instructions written to the agent that
does it. This skill does that work **in this session, now**: no helper, no second agent, no computer to
choose. The routine's own schedule and computer stay as they are, and its next scheduled time still
runs. So never switch a routine on, off or to another computer for this.

## The run

1. **Find it.** The project is the one named (`list_projects` finds it by name), else the one this
   repository is bound to in `.fuseki/state.json`. None named, none bound and more than one to choose
   from: ask which. STOP and call the AskUserQuestion tool to clarify. `list_routines(projectKey)` finds the routine by its name;
   one that is not in the list is said to be missing, with the ones that are there. Then
   `get_routine` reads it whole. Keep its `lastFiredAtUtc` as it is now: that is the previous firing, and
   opening the run moves it.
2. **Open the run before anything else is written.** Take the moment with `date -u "+%Y-%m-%d %H:%M:%S"`,
   or from what you know when you have no shell. Then
   `start_change_set(projectKey, routineId, summary: "<routine name>, <moment> UTC", startedAs)`. The
   moment keeps two runs apart: the same summary on the same routine within thirty days is read as the
   same request, and hands back the earlier run.

   | What began this session | What `start_change_set` gets |
   | --- | --- |
   | A person asked for the routine, in any words | `startedAs: "Session"` |
   | A prompt that says "scheduled start of routine … on computer <id> "<name>"" | `startedAs: "Schedule"`, with that `computerId` and `computerName` |
   | "Use the … skill: run the routine "…" on the project "…"", word for word: an entry in this machine's scheduler | none of the three |
   | A prompt that says the run is open already and gives its `changeSetId` | nothing: don't open a run, work in that one |

3. **Follow the instructions**, in their order, inside that change set: pass its `changeSetId` on every
   write. When they name a skill, use it and hand it the project key and the change set's id, and to
   `fuseki-distiller` the previous firing you kept in step 1, as the moment its window starts. The skill
   you hand the change set to works inside it and never completes it; you do.
4. **End it.** `complete_change_set(changeSetId, outcome: Completed, summary: <the digest>)`: the digest
   the skill handed back, or your own when the instructions named none. Counts first, then what was
   written, then what needs a person. When the work could not be done, `outcome: Failed` with the
   `reason`. Either way the person reads it in their inbox and on the runs screen.
5. **Answer** with the digest and the run's address,
   `https://fuseki.dev/dashboard/runs?changeSetId=<changeSetId>`.

**A refusal of `start_change_set` about the routine is one finished sentence**, such as "Weekly linker is
already running on DESKTOP-2." Start nothing else. Asked by a person: give them that sentence as it
stands, with the link to the run when the refusal carries one. Started by a schedule: end there, without
a write or a message.

## Who is there

The run answers `startedAs`. **`Session`: the person is here.** What only they can decide you ask them in
this chat, one question at a time; record the answer on the run with `observe_change_set`, and go on.
STOP and call the AskUserQuestion tool to clarify. **Anything else: nobody is.** Ask nothing, and put what needs a person into the
digest. You know which it is from the run and never from how the prompt is worded. Leaving a possible
duplicate or a contradiction for a person is part of the work the skills do, so it goes into the digest
in both cases.

An instruction that names no paid service means none is called. Say in the digest what you left out for
that reason.

A run nobody ends is ended by the server as failed after 110 minutes without activity, so end it before you
stop, with the outcome it earned. What it wrote stays, and one act takes it back.

## Reading a refusal

- A `CONFLICT` whose message is about the routine (it is off, it runs on another computer, it already runs,
  nothing is due) — the sentence above says what to do. In a session it can only be that the routine already
  runs; the others mean `startedAs` was not sent.
- `CONFLICT` naming the change set — it was completed, stopped by a person or failed by the server.
  Nothing was written. Tell the person; open a new run only when they ask for one.
- `NOT_FOUND`, or `CONFLICT` on `get_routine` — no such routine on this project; `list_routines` again and
  use the id it answers.
- `FORBIDDEN` — the person's role cannot read the project's routines or write its work; say so and stop.
