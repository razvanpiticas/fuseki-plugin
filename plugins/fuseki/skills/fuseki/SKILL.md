---
name: "fuseki"
description: "The front door to Fuseki and the connection under every other Fuseki skill. Invoked with nothing, it signs in, binds this repository to a Fuseki project in a committed .fuseki/state.json, checks git, GitHub and browser testing on this machine, offers to plan the product vision, write the system architecture and write the coding standards when one is missing, shows where the project stands — the foundations as a checklist, the epic and feature being worked on, the stories built and left — offers the next step, such as planning the next story, and offers everything the plugin can do. Set up GitHub or set up browser testing again through it. Use when the person types the Fuseki command alone, asks what Fuseki can do or where the project stands, wants this repository bound to a project, when sign-in or a connection is failing, when a Fuseki tool refuses a call and the refusal needs reading, or when somebody asks what access they have. For reading or writing a project's work, load the fuseki-work skill."
allowed-tools: "Read, Glob, Grep, Bash(date *), Bash(git ls-files *), mcp__plugin_fuseki_fuseki__server_info, mcp__plugin_fuseki_fuseki__search_articles, mcp__plugin_fuseki_fuseki__read_article, mcp__plugin_fuseki_fuseki__list_projects, mcp__plugin_fuseki_fuseki__get_project, mcp__plugin_fuseki_fuseki__get_project_vocabulary, mcp__plugin_fuseki_fuseki__list_portfolios, mcp__plugin_fuseki_fuseki__get_portfolio, mcp__plugin_fuseki_fuseki__list_teams, mcp__plugin_fuseki_fuseki__get_work_item, mcp__plugin_fuseki_fuseki__list_work_items, mcp__plugin_fuseki_fuseki__search_work_items, mcp__plugin_fuseki_fuseki__lookup_work_items, mcp__plugin_fuseki_fuseki__get_backlog, mcp__plugin_fuseki_fuseki__list_comments, mcp__plugin_fuseki_fuseki__list_work_item_links, mcp__plugin_fuseki_fuseki__get_similar_work_items, mcp__plugin_fuseki_fuseki__get_neighbours, mcp__plugin_fuseki_fuseki__get_dependencies, mcp__plugin_fuseki_fuseki__run_analytical_query, mcp__plugin_fuseki_fuseki__list_untyped_links, mcp__plugin_fuseki_fuseki__list_sprints, mcp__plugin_fuseki_fuseki__get_sprint, mcp__plugin_fuseki_fuseki__preview_sprint_close, mcp__plugin_fuseki_fuseki__list_boards, mcp__plugin_fuseki_fuseki__get_board, mcp__plugin_fuseki_fuseki__get_product_vision, mcp__plugin_fuseki_fuseki__list_skill_definitions, mcp__plugin_fuseki_fuseki__get_skill_definition, mcp__plugin_fuseki_fuseki__list_insights, mcp__plugin_fuseki_fuseki__get_insight, mcp__plugin_fuseki_fuseki__list_routines, mcp__plugin_fuseki_fuseki__get_routine, mcp__plugin_fuseki_fuseki__get_change_set, mcp__plugin_fuseki_fuseki__list_change_sets, mcp__plugin_fuseki_fuseki__start_change_set, mcp__plugin_fuseki_fuseki__observe_change_set, mcp__plugin_fuseki_fuseki__complete_change_set, mcp__plugin_fuseki_fuseki__revert_change_set, mcp__plugin_fuseki_fuseki__create_project, mcp__plugin_fuseki_fuseki__update_project, mcp__plugin_fuseki_fuseki__archive_project, mcp__plugin_fuseki_fuseki__add_project_member, mcp__plugin_fuseki_fuseki__remove_project_member, mcp__plugin_fuseki_fuseki__save_product_vision, mcp__plugin_fuseki_fuseki__create_work_item, mcp__plugin_fuseki_fuseki__create_work_items, mcp__plugin_fuseki_fuseki__update_work_item, mcp__plugin_fuseki_fuseki__transition_work_item, mcp__plugin_fuseki_fuseki__change_work_item_type, mcp__plugin_fuseki_fuseki__change_work_item_parent, mcp__plugin_fuseki_fuseki__move_work_item, mcp__plugin_fuseki_fuseki__rebalance_backlog, mcp__plugin_fuseki_fuseki__set_work_item_labels, mcp__plugin_fuseki_fuseki__delete_work_item, mcp__plugin_fuseki_fuseki__restore_work_item, mcp__plugin_fuseki_fuseki__add_comment, mcp__plugin_fuseki_fuseki__link_work_items, mcp__plugin_fuseki_fuseki__unlink_work_items, mcp__plugin_fuseki_fuseki__type_link, mcp__plugin_fuseki_fuseki__create_sprint, mcp__plugin_fuseki_fuseki__update_sprint, mcp__plugin_fuseki_fuseki__start_sprint, mcp__plugin_fuseki_fuseki__close_sprint, mcp__plugin_fuseki_fuseki__add_to_sprint, mcp__plugin_fuseki_fuseki__remove_from_sprint, mcp__plugin_fuseki_fuseki__record_skill_definition_insight, mcp__plugin_fuseki_fuseki__supersede_insight, mcp__plugin_fuseki_fuseki__contradict_insight, Bash(node \"${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs\" *), PowerShell(node \"${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs\" *)"
---

# Fuseki

Fuseki's MCP server fronts the product's ProjectManagement service. It holds no database of its
own: every tool call is an HTTP call to a service that already enforces the product's own rules,
made **as the person using Claude** rather than as a service account.

That is the fact everything else follows from. The server never sees more than the caller does, so
a tool that refuses is usually reporting the caller's own access rather than a fault.

**A task typed after the command is routed before anything else is done**, as
[The front door](#the-front-door) says: it goes to the skill that does it, and the status and the
menu are skipped.

## The front door

`/fuseki:fuseki` with nothing after it is the way in for somebody who does not know what to ask,
and the first run of it in a repository sets that repository up. Named with a task instead — after
the command, or as the answer to the menu — the task skips steps 8 and 9 and goes to its skill once
steps 1 to 4 have run: reading or writing a project's work goes to `fuseki-work`, finding what a
project holds or what relates to an item goes to `fuseki-search`, typing the links goes to
`fuseki-linker`, distilling the insights goes to `fuseki-distiller`, switching a routine on or off or
rescheduling one goes to `fuseki-routines`, running one now — "run the Weekly distiller on FUS" — goes to
`fuseki-run-routine`, planning the product vision, an epic, a feature or a story
goes to `fuseki-plan-product-vision`, `fuseki-plan-epic`, `fuseki-plan-feature` or `fuseki-plan-story`,
mocking the screens of a story or a feature goes to `fuseki-create-mocks`,
architecting a story's technical solution goes to `fuseki-architect-technical-solution`,
mapping the code or writing one of its wiki documents goes to the `fuseki-map-` skill of that
document, writing the coding standards goes to `fuseki-coding-standards`, and a line of the menu goes
to the skill it names.

Every step that touches this repository runs the plugin's command-line tool from the repository's
root, which is the directory this session was started in:

```bash
node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" <command>
```

It prints what it did. A command that exits non-zero stops the front door: quote its message and
stop. **Never delete, replace or hand-edit `.fuseki/state.json`** — a file the tool cannot read is
the person's to fix, and the message says what is wrong. Nothing but the tool writes it, and each
skill writes only its own key ([reference/front-door.md](reference/front-door.md) has the table).

Nine steps, in this order:

1. **Sign in.** Call `list_portfolios`. A 401 means sign in again, as [Connecting](#connecting) says;
   any other refusal — `server_info` first, then [Reading a refusal](#reading-a-refusal). Nothing
   else is called until this answers.
2. **The state.** Run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state init`, then `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state reconcile`. The first creates `.fuseki/state.json`
   from the template when it is missing, fills the keys an older file lacks, keeps this machine's keys
   in `.fuseki/local.json`, adds `.fuseki/.env` and `.fuseki/local.json` to `.gitignore` only when git
   does not already ignore them, and stops when git still would not. `.fuseki/state.json` is the
   repository's and is committed; never add `.fuseki/` or `.fuseki/state.json` to `.gitignore`. The second clears every
   recorded path whose file is gone. Say in one line what either changed; say nothing when neither did.
3. **The project.** Run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state get project`.
   - A key is recorded: `get_project` with it. It answers and is not archived: that is the project.
     Say which, in one line. A refusal or an archived project is said, and the person picks again.
   - No key, or picking again: call `list_projects`, list the projects that are not archived by name
     and key, and ask which one this repository is bound to. STOP and call the AskUserQuestion tool to clarify. Never pick for the
     person, even when there is one. Then record it, with its portfolio's key from what
     `list_portfolios` answered (empty when it has none):
     `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set project '{"key":"<key>","name":"<name>","portfolioKey":"<portfolio key>"}'`.
   - Run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state get docsRoot`. Empty: when a `.docs` directory exists at the root, record it with
     `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set docsRoot '".docs"'`; otherwise ask where this repository keeps its documentation and
     record the directory the person names. Create it first when it does not exist (`mkdir -p
     <directory>`): `state reconcile` clears a recorded path that is not on disk, so a directory
     recorded before it exists is asked for again on the next run.
4. **The documents.** Run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state discover`. It records, under keys that are still
   empty, the documents already where the skills write them — the product vision, the coding
   standards, the system-wide architecture, structure and testing, the system-wide decision records,
   the wiki readme, and each subsystem's documents and decision records — and prints a `Recorded …` line for each: say them in one line, and nothing
   when there are none. It never replaces a recorded path.
   - **Candidates.** A `Candidate for <key>: <path>` line is a document whose place is not certain.
     When there are any: STOP and call the AskUserQuestion tool to clarify. Ask once, listing every candidate with its key, which to
     record; for a candidate offered for a whole subsystem (`wiki.subsystems.<name>`), also which of
     its lists it belongs in: `systems`, `crossCutting`, `guides`, `patterns`, `walkthroughs` or
     `decisions`. Record each one picked by setting its list with the path added and every path
     already in it kept: `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set <key> '["…", "<path>"]'`, or the subsystem's whole
     entry when it has none, `root` its folder and every other value empty but this path. Set
     `discovery.ignored` once with every candidate not picked added and every path already in it
     kept, so none is asked about again.
   - **The vision on the server.** When `productVision.path` is set, `productVision.savedToServerAtUtc`
     is empty and the path is not in `discovery.ignored`, call `get_product_vision` with the project's
     key. When the project has no vision: STOP and call the AskUserQuestion tool to clarify. The question, word for word: "This
     repository has a product vision at <path>, and the project in Fuseki has none. Save it to the
     project?" **Yes:** read the file, `start_change_set` with the project's key and the summary "Save
     the product vision of <key> from <path>", `save_product_vision` with the file's whole text,
     unchanged, and the change set's id, `complete_change_set` with outcome `Completed`, then
     `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set productVision.savedToServerAtUtc '"<date -u +%Y-%m-%dT%H:%M:%SZ>"'`. A
     refusal saved nothing: complete the change set `Failed` with its sentence, say it in one line,
     and go on with step 5. **No:**
     add the path to `discovery.ignored`, so the question is not asked again.
   - **The foundations: a vision, an architecture, then coding standards.** Every plan skill traces
     its work to the product vision, the architecture fixes the subsystems and the stack, and every
     technical solution and implementation follows the coding standards.
     Read `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state get onboarding`, then ask each question below that applies, in this
     order, once each. STOP and call the AskUserQuestion tool to clarify.
     - **The vision.** `productVision.path` is empty, `onboarding.productVisionDeclined` is false, and
       `get_product_vision` with the project's key answers no vision. The question, word for word:
       "This project has no product vision. Plan it now?"
     - **The architecture.** `wiki.systemWide.architecture` is empty and
       `onboarding.systemArchitectureDeclined` is false. The question, word for word: "This repository
       has no system architecture document. Write it now?"
     - **The coding standards.** `codingStandards.path` is empty and `onboarding.codingStandardsDeclined`
       is false. The question, word for word: "This repository has no coding standards. Write them now?"

     **Yes:** that skill runs after the status, in place of the menu, each one a yes in this order:
     `fuseki-plan-product-vision`, `fuseki-map-system`, `fuseki-coding-standards`. With no code yet,
     `fuseki-map-system` interviews the person for the architecture. **No:**
     `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set onboarding.productVisionDeclined true` (or
     `onboarding.systemArchitectureDeclined`, or `onboarding.codingStandardsDeclined`), so the question
     is never asked again; the menu still offers all three.
   - **An unmapped brownfield repository.** Run `git ls-files` (no git: Glob `**/*`) and count the files
     outside `<docsRoot>`, `.fuseki/` and the dot-folders. None: a new repository, nothing to say. Some:
     the repository has code, and the planning and mapping skills read its wiki through
     `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state get wiki`. Then:
     - `wiki.systemWide.architecture` is empty and `onboarding.systemArchitectureDeclined` is true:
       after the status, say "This repository has code and no
       mapped wiki. Map the system first (/fuseki:fuseki-map-system), then each subsystem
       (/fuseki:fuseki-map-subsystem): planning and mapping read them."
     - It is recorded: read it, take the subsystems it names, and name every one with no
       `wiki.subsystems.<name>` entry: "Subsystems not mapped yet: <names>. Map each with
       /fuseki:fuseki-map-subsystem." Every one is mapped: say nothing.

     It suggests and never runs a map skill itself: mapping writes the wiki, and the person decides when.
5. **Repository and GitHub.** Run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" tooling check`; it covers this step and the next. Read
   `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state get repository`, then:
   - No git (`hasGit` false): say so in one line. Nothing that needs git is offered — the
     continuous-integration checks and the commit-based steps of the plan skills.
   - `gh` missing (`github.ghCli.available` false) and not `declined`: STOP and call the AskUserQuestion tool to clarify. The
     question, word for word: "Planning a story can check that continuous integration passes, which
     needs the GitHub command-line tool. Install it now?" **Yes:** guide the person through
     [reference/github-cli.md](reference/github-cli.md), then run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" tooling check` again. **No:**
     `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set repository.github.ghCli.declined true`.
   - `gh` present and not signed in (`authenticated` false): tell the person to type `! gh auth login`
     themselves — it is interactive, and this skill never runs it — then run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" tooling check` again.
   - Say which continuous-integration provider was found, and its workflow files.
6. **Browser testing: `playwright-cli`.** Read `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state get uiTesting`.
   - `playwrightCli.available`: say its version, then go on.
   - Missing and not `declined`: STOP and call the AskUserQuestion tool to clarify. The question, word for word: "Planning a feature
     or a story writes browser checks run with playwright-cli. Install it now?" **Yes:** guide the person through
     [reference/ui-testing.md](reference/ui-testing.md), then run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" tooling check` again. **No:**
     `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set uiTesting.playwrightCli.declined true`, and say the plan skills will write the browser
     checks without running them.
7. **Browser testing: the app's address and sign-in.** Only when `playwrightCli.available` is true and
   `requiresSignIn` is `null`:
   1. **The app's local address comes from the code.** A repository with code is never asked: read
      the port the app is served on locally — the dev script in `package.json` (`--port`, `-p`),
      `vite.config.*` or `next.config.*`, `Properties/launchSettings.json` (`applicationUrl`),
      `application.properties` or `.yml` (`server.port`), `docker-compose*.yml` port mappings — and
      take the user-facing app's, not an API's. Say in one line which file gave it. No code yet, or
      no port anywhere in it: ask for the address. Record it:
      `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set uiTesting.baseUrl '"<address>"'`.
   2. **Whether the app needs a sign-in comes from the code.** A repository with code (step 4 counted
      files outside the docs) is never asked: look for sign-in with Grep and Glob — an authentication
      package in a manifest (`next-auth`, `@auth/`, `passport`, `keycloak-js`, `oidc-client`,
      `@clerk/`, `firebase/auth`, `Microsoft.AspNetCore.Authentication`,
      `spring-boot-starter-security`, `devise`), a sign-in page or route (`login`, `signin`,
      `sign-in`), or middleware or attributes that turn away a reader who is not signed in
      (`[Authorize]`, a session check that redirects). Found: go on as Yes. None: go on as No. Either
      way, say in one line what decided it, with the file — "Sign-in found: `middleware.ts` redirects
      readers with no session." — so the person can correct it through **set up browser testing**.
      No code yet: STOP and call the AskUserQuestion tool to clarify. The question, word for word: "Does the app need a sign-in to
      use it?"
   3. **No:** `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set uiTesting.requiresSignIn false`.
   4. **Yes:** run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" env init`, then tell the person in one line to open `.fuseki/.env`
      themselves and fill in `FUSEKI_UI_USERNAME` and `FUSEKI_UI_PASSWORD` for a test account, never in
      the chat, and run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" env check`. **Do not wait for them:** go straight on to step 8.
      The status's browser-testing line names the keys still blank, and the next run's
      `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" env check` reads what they filled.

   **Never ask for, read aloud, echo or write a credential.** Not in the chat, not in a command, not
   in the state. `.fuseki/.env` is never opened by this skill: `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" env check` reports the names of the
   keys that are filled, and that is all anybody here needs to know. When `requiresSignIn` is already
   `true`, run `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" env check` on every run, so the browser-testing line says what the file holds now.
8. **Status.** Nine lines, each read, never invented — the fields are in
   [reference/front-door.md](reference/front-door.md): the project; the open sprint; the untyped
   links; the pending proposals; the routines switched on; the foundations; where we are; the
   repository; browser testing. Then the brownfield suggestion of step 4, when it has one.
9. **The next step, then the menu.** A yes to a foundation question of step 4 runs that skill here
   instead, and nothing else in this step happens. Otherwise, when the where-we-are line found a next
   step ([reference/front-door.md](reference/front-door.md#where-we-are-and-the-next-step) has the
   rules), ask it in its words, such as "Should we continue with planning story FUS-31 Resend an
   invitation?". STOP and call the AskUserQuestion tool to clarify. **Yes:** load the skill it names with the item's reference code,
   and the menu is not printed. **No**, or no next step: the fenced block in [reference/front-door.md](reference/front-door.md), printed
   as it stands inside a code block — every line, its numbers, its group headings and its "not in
   this version yet" — never rewritten as a list. Then do what the person picks. A line marked "not in this version yet" answers one sentence and shows the
   menu again.

The front door writes nothing on the server but a product vision the person agreed to save in step
4. On this machine it writes only through the tool, and a second run on a repository nothing changed
in asks nothing but the next step and changes nothing: a foundation question answered no is recorded under
`onboarding`, and one answered yes leaves its document recorded by the skill that wrote it. **Set up GitHub**
reruns step 5, and **set up browser testing** reruns steps 6 and 7, even when the person declined or
answered before: `declined` is set back to `false` and `requiresSignIn` to `null` with `node "${CLAUDE_PLUGIN_ROOT}/cli/bin/fuseki.mjs" state set`
before the step runs again.

## Connecting

The server ships with this plugin. Enabling the plugin registers it and starts the sign-in flow —
there is nothing to add by hand. A browser opens once; after that the token is refreshed silently.

Sign-in is OAuth against the Keycloak realm at `keycloak.quantarcane.io`, using the public client
`fuseki-agent-client`. A local client uses the registered loopback port `8123`. Hosted Claude
connectors use `https://claude.ai/api/mcp/auth_callback`. Keep the full `/mcp` endpoint in the URL.

Show the person what a destructive operation will change and ask before calling it.
If the client shows a confirmation form, leave the answer to the person. A declined or
closed form stops the call. If the plan blocks a write, let the person use the billing
link. Never repeat a refused write unchanged.

**Call `server_info` first when anything is wrong.** It answers without touching any downstream
service, so it separates "the server is unreachable or I am not signed in" from "the server is fine
and the call was refused".

## What access means here

Two permissions gate everything:

| Permission | Covers |
| --- | --- |
| `mcp:tools.read` | Every tool that only reads |
| `mcp:tools.write` | Every tool that changes something |

They are granted through Fuseki's own roles screen, per tenant, like every other permission in the
product. A session where reads succeed and writes answer 403 is a role problem, not a connection
problem — and re-authenticating does not fix it, because the token has to be minted again *after*
the role is granted.

Every call is also tenant-scoped from the caller's token. A caller who belongs to no tenant gets
403 on everything, which is correct rather than broken.

## The tools

Sixty-seven, in families. `list_`, `get_` and `run_` read; `create_`, `add_`, `record_` and `observe_`
create; `update_` and `save_` edit; `transition_`, `type_`, `change_`, `move_`, `set_`, `start_`,
`close_`, `restore_`, `supersede_` and `contradict_` change state; `delete_`, `remove_` and `revert_` take
something away.

| Family | Tools |
| --- | --- |
| This deployment | `server_info` |
| Projects and portfolios | `list_projects`, `get_project`, `get_project_vocabulary`, `list_portfolios`, `get_portfolio`, `list_teams`, `get_product_vision`, `create_project`, `update_project`, `archive_project`, `add_project_member`, `remove_project_member`, `save_product_vision` |
| Work items | `get_work_item`, `list_work_items`, `search_work_items`, `lookup_work_items`, `create_work_item`, `create_work_items`, `update_work_item`, `transition_work_item`, `change_work_item_type`, `change_work_item_parent`, `move_work_item`, `rebalance_backlog`, `set_work_item_labels`, `delete_work_item`, `restore_work_item` |
| Backlog, sprints and boards | `get_backlog`, `list_sprints`, `get_sprint`, `preview_sprint_close`, `list_boards`, `get_board`, `create_sprint`, `update_sprint`, `start_sprint`, `close_sprint`, `add_to_sprint`, `remove_from_sprint` |
| Conversation and links | `list_comments`, `add_comment`, `list_work_item_links`, `link_work_items`, `unlink_work_items`, `list_untyped_links`, `type_link` |
| Finding related work | `get_similar_work_items`, `get_neighbours`, `get_dependencies`, `run_analytical_query` |
| Runs and taking them back | `list_change_sets`, `get_change_set`, `start_change_set`, `observe_change_set`, `complete_change_set`, `revert_change_set` |
| Routines | `list_routines`, `get_routine`, `enable_routine`, `disable_routine` |
| Skill definitions and what was learned | `list_skill_definitions`, `get_skill_definition`, `list_insights`, `get_insight`, `record_skill_definition_insight`, `supersede_insight`, `contradict_insight` |

**There is no tool named after a kind of work item.** Fuseki has no Epic, Feature, Story or Task
entity — a work item's kind is a row an organisation edits — so the call is
`create_work_item` with the kind named as an argument, and `get_project_vocabulary` answers which
kinds this organisation actually has.

The server also publishes one resource, `fuseki://glossary`: the product's words, one meaning each.
It is a resource, not a tool. Read it once before searching or typing links, and ask in its words;
the `fuseki-work` skill says how this harness reads it.

The permission each tool demands, whether it changes anything, and which of the five take a version
are in [reference/tools.md](reference/tools.md). Read it before the first call in a session.

**How to use them is the `fuseki-work` skill: which read comes before which write, how a name
becomes the identifier a write needs, what a version protects, and how to make a run revertible.
Load it for any read or write against a project's work.** This skill stops at the connection and
what a refusal means.

## Reading a refusal

Every refusal carries a code, a sentence saying what happened, the arguments at fault, and a
recovery saying whether retrying is worth anything. Do what the recovery says rather than resending.

- **`INVALID_ARGUMENT`** — an argument cannot be used as sent, and the refusal names which. Nothing
  was read and nothing was changed. Fix it and call again.
- **`NOT_FOUND`** — a name matched nothing in a list the server had just read: an item type, a
  workflow state, a label, a relationship, a portfolio key. The refusal lists the names that do
  exist, so the correction is in your hand.
- **`CONFLICT`** — two different things, told apart by whether it names a version. Naming one means
  somebody changed the item after you read it, and the refusal carries the item as it now stands;
  naming none means either a rule of the project refuses the change or nothing you can see answers
  to the name you gave. Fuseki deliberately does not distinguish those two, so that being refused
  cannot be used to learn what exists.
- **`FORBIDDEN`** — about who is asking, not about what was asked. Either the signed-in person is
  missing a ProjectManagement permission — the tool's own description names which one — or the
  organisation is in read-only mode because its plan lapsed, which the refusal says outright.
  Retrying cannot fix either, and a different argument will not help. Report which it is.
- **`SERVER_MISCONFIGURED`** — the credential was not accepted at all, or the server hit something
  it did not anticipate. Not about your call. Sign in again if the session has been running a long
  time; otherwise report it.
- **`UPSTREAM_UNAVAILABLE`** — a service this server depends on did not answer. This is the one code
  whose recovery invites a single retry.

A refusal that fits none of these is worth a question rather than a second attempt.
STOP and call the AskUserQuestion tool to clarify.

**A `FORBIDDEN` on a write when reads succeed is a role problem and not a connection problem**, and
re-authenticating does not fix it: the token has to be minted again *after* the role is granted.

For symptoms that survive a retry, read
[reference/troubleshooting.md](reference/troubleshooting.md).

## Rules that are easy to get wrong

**Never invent a tenant.** No tool takes a tenant argument, and none should — the tenant comes from
the token. A call that appears to need one is a sign the wrong tool was chosen.

**Do not cache what a read answered across turns.** Every read is live state that another person in
the same organisation can change between calls, and a work item's version in particular is stale the
moment somebody else writes.

**A write is not confirmed until the tool answers with the row.** Report what came back, by
reference code, never what you intended — a refusal changed nothing unless its message says
otherwise, and telling somebody an item exists when it does not is worse than reporting the failure.

**`server_info` is the authority on what this deployment offers.** When its tool list disagrees with
this file or with any other document, the tool list is right and the document is stale — say so
rather than working around it.
