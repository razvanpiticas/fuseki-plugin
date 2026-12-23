---
name: "fuseki-create-mocks"
description: "Create mocks of the screens of a story, a feature or anything the person describes, before it is coded, by the method the server holds as the skill definition create-mocks — interactive pages built from the client's own components and real rows, every value anchored in a model (asked about when one exists, written beside the mocks in model.md when none does), pictures generated through the Codex MCP only when the design needs one, checked in a browser and by a cold read, kept under the mocks root and recorded in .fuseki/state.json. Use when the person asks to mock, prototype, sketch or design a screen, a form, a dashboard, an admin or operator page or a flow, wants to see a feature before it is built, asks for the model a screen rests on, or picks \"Create mocks\" from the Fuseki menu; and when fuseki-plan-story meets a story with a screen and no approved mocks. Not for test doubles: mocking a service inside a test is not this skill."
argument-hint: "[project key] [the story's or feature's reference code, or what to mock in words]"
allowed-tools: "Bash(node \"${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs\" *), PowerShell(node \"${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs\" *), Bash(date *), Bash(mkdir *), Bash(git ls-files *), Bash(git log *), Bash(node *), Bash(pnpm *), Bash(python *), Bash(python3 *), Bash(playwright-cli *), Read, Write, Edit, Glob, Grep, Agent, Skill, mcp__plugin_fuseki_fuseki__get_skill_definition, mcp__plugin_fuseki_fuseki__list_insights, mcp__plugin_fuseki_fuseki__get_insight, mcp__plugin_fuseki_fuseki__get_project_vocabulary, mcp__plugin_fuseki_fuseki__get_product_vision, mcp__plugin_fuseki_fuseki__get_work_item, mcp__plugin_fuseki_fuseki__list_work_items, mcp__plugin_fuseki_fuseki__lookup_work_items, mcp__plugin_fuseki_fuseki__start_change_set, mcp__plugin_fuseki_fuseki__complete_change_set, mcp__plugin_fuseki_fuseki__record_skill_definition_insight, mcp__plugin_fuseki_fuseki__get_project, mcp__plugin_fuseki_fuseki__list_projects, mcp__plugin_fuseki_fuseki__list_portfolios, mcp__plugin_fuseki_fuseki__server_info"
---

# Create mocks

The method — how the model a screen rests on is settled, how the mock is built from the client's
real code and real rows, the rules that let a person hired yesterday operate a screen with nobody to
ask, how a screen is checked and when a mock is done — is not in this file. It is the skill
definition `create-mocks`, which the server holds and a person customises for the organisation or
for one project, so the method changes without a new plugin. This file is the mechanics: where a
mock lives, the folder it never overwrites unasked, how the Impeccable skill, the browser and the
picture generator are reached on this machine, and what `.fuseki/state.json` records.

Before anything else, read `.fuseki/state.json` through `fuseki state get project` (run the fuseki skill first if it is missing). Call `get_skill_definition` with this skill's code and the bound project key. Read the instructions whole: they are the method, and this file is only the mechanics. Do what they say, in their order, asking the person where they say to ask. Never read insights unless the person asks. When you finish, if anything blocked you, say what, and ask whether to record an insight; record it only on a yes, with `record_skill_definition_insight` inside the change set you used.

## The mechanics

The command-line tool runs as `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" <command>`, from the repository's root; every
`fuseki state …` in this file means that.

1. **Where.** `fuseki state get docsRoot`; empty means the repository is not set up, so run
   `/fuseki:fuseki` first and write nothing until it answers. Then `fuseki state get mocks`.
   With `mocks.root` empty, look for the folder this repository already keeps mocks in — one holding
   `approved` or `proposed` (`git ls-files` shows it, and `.impeccable/mocks` is where the Impeccable
   skill keeps its own) — and say which one was found; with none, the root is `.impeccable/mocks`.
   A mock is `<root>/proposed/<name>/`, `<name>` being what is mocked in kebab-case
   (`opportunity-scanner`, `invite-by-email`). Keep the `version` `get_skill_definition` answered:
   the state records which version of the method built the mock.
2. **What is mocked.** A reference code is read with `get_work_item`, with its feature: the user
   story, the description and the acceptance criteria. This skill reads work and writes none of it,
   so it opens no change set while it works.
3. **An existing mock is the person's.** When `<root>/proposed/<name>/` or `<root>/approved/<name>/`
   exists, read its `model.md` and its `source/README.md` before anything else, and ask once.
   STOP and call the AskUserQuestion tool to clarify. The question, word for word: "<path> already holds a mock. Change it, or
   start a new one beside it?" An approved mock is never changed in place: on "change it", copy it to
   `proposed/<name>/` first, and the approved one stays until the person approves the new one.
4. **The tools on this machine**, found before the definition is followed, each said in one line
   when it is missing:
   - **The Impeccable skill.** It is among this session's skills or it is not installed; the
     definition says what to ask then. Run it as the definition says, with one rule above its own:
     its questions reach the person as this skill's questions do. STOP and call the AskUserQuestion tool to clarify.
   - **The browser.** `fuseki state get uiTesting`: with `playwrightCli.available` false, the
     screens cannot be walked or photographed here; say so, build the mock, and end the report with
     "playwright-cli is not installed here, so no screen of this mock was walked or photographed."
     Every session is named (`--session=<name>`), stopped and deleted first and last.
   - **The page server.** A static server bound to this machine only, on a free port, such as
     `python -m http.server <port> --bind 127.0.0.1` run from the mock's folder as a background
     command; `playwright-cli` refuses an address that starts with `file:`. Stop it when the run ends.
   - **The picture generator**, looked for only when the definition's step on pictures finds one the
     design needs. The Codex MCP is the tool `codex` of the server `codex`: call it with the
     repository's root as its working directory, told to use its `image_gen` tool, with the picture's
     prompt, its size and the exact absolute path to write. Check that the file exists, then open it
     and look at it before it goes into a screen. Without that tool, the picture is a marked
     placeholder and the report lists it.
5. **Follow the definition.** Its model question is asked once, where the definition asks it.
   STOP and call the AskUserQuestion tool to clarify. Answers the person already gave — in the request or earlier in the session —
   are answers: do not ask them again. The agents it spins up for groups of screens are each handed
   the definition's `<screen-rules>` block word for word, the model file, the toolchain's README and
   the list of files that are theirs alone.
6. **Nothing outside the mock.** Every file this skill writes is under `<root>/proposed/<name>/`,
   apart from what the Impeccable skill keeps for itself. It never creates, edits or deletes a file
   of the client's source, never adds a dependency to it, and never commits.
7. **Approval.** Only the person approves. On their yes, move `<root>/proposed/<name>/` to
   `<root>/approved/<name>/`, replacing an older approved mock of the same name only when their yes
   named it.
8. **The state.** `fuseki state get mocks`, then `fuseki state set mocks '<the whole object>'` with
   this mock's entry added or replaced and every other entry kept:
   `{"root":"<root>","sets":{"<name>":{"path":"<root>/<proposed|approved>/<name>","model":"<that path>/model.md","status":"<proposed|approved>","items":["<reference code>"],"definitionVersion":<version>}}}`,
   paths relative to the repository's root, `items` the story or feature it was made for (empty when
   the person asked in words). `mocks` is this skill's key, and the only one it writes;
   `fuseki-plan-story` reads it to find a story's approved mocks.
9. **The insight question**, as above:

   This skill writes nothing on the server while it works, so it opens no change set. An insight is recorded inside one, so when the person says yes to recording an insight, open one then — `start_change_set` with the bound project's key and a one-line summary naming this skill and the moment from `date -u "+%Y-%m-%d %H:%M:%S"`, so a second insight opens its own change set — call `record_skill_definition_insight` with its `changeSetId`, and complete it with `complete_change_set`, outcome `Completed` and a one-line summary.
10. **Report**: the address of each screen and the path of its screenshots; whether the mock rests on
    the existing model, an adjusted one, a new one, or waits for the model to follow it; the path of
    `model.md` and how many values it covers; every placeholder, every made-up row and every decision
    taken where the documents were silent; what the cold read found and what was changed for it;
    whether the mock is proposed or approved; and the definition's level and version.
