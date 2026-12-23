import { existsSync } from "node:fs"

import { bundledDirectoryOfThisTool } from "./bundled.mjs"
import { systemComputer, thisComputer } from "./computer.mjs"
import { nextFireTime, parseCronLine } from "./cron-line.mjs"
import { isExecutableFile, locateProgram } from "./locate-program.mjs"
import {
  addCronEntry,
  listCronEntries,
  quoteForShell,
  removeCronEntry,
  systemCrontab,
} from "./schedule-cron.mjs"
import {
  addTasks,
  listTasks,
  quoteForCommandPrompt,
  removeTasks,
  systemSchtasks,
  systemScriptFiles,
} from "./schedule-task-scheduler.mjs"
import { localPathOf, readState, readTemplate, statePathOf, writeStateWhenChanged } from "./state-document.mjs"

/**
 * `fuseki schedule` — the half of switching a routine on that lives on this machine.
 *
 * <p>A routine is a row on the Fuseki server: a name, a five-field cron line, the zone it is read
 * in and the instructions its run follows. <b>Fuseki works out when it is due and which computer runs
 * it, and starts none itself.</b> The entry this command installs starts the harness non-interactively
 * in the project's own directory, and that harness asks Fuseki before it does anything: a routine that
 * is off, moved to another computer or already run at that time is refused there. So an entry left
 * behind starts nothing, and an entry alone runs nothing either.</p>
 *
 * <p>Fuseki knows this computer by the identifier `schedule computer` prints. The prompt carries it,
 * and an entry whose prompt names another routine or another computer is refused, because Fuseki would
 * refuse it every time with nobody there to read why.</p>
 *
 * <p>The entry is recorded under `routines.<routine id>` in that directory's `.fuseki/local.json`.
 * Removing the entry takes the record away with it, and a record whose entry somebody else removed —
 * Workbench does, when the routine moves there — goes the next time this command looks.</p>
 *
 * <p>Four more things it refuses rather than guesses, each because guessing produces a routine that
 * fires at a time nobody chose or does not fire at all: a harness with no verified way of running
 * one prompt on its own, a harness this machine's PATH does not carry, a zone that is not this
 * machine's, and a cron line the machine's own scheduler cannot express or that names no time it
 * would ever fire. It also refuses a prompt carrying a line break, which would end the entry's one
 * line and run the rest as another command. Every one is refused before anything is written.</p>
 *
 * <p>The harness is written into the entry by its full path, found on the installer's PATH, because
 * the scheduler starts it with a PATH of its own that does not carry it (see `locate-program.mjs`).</p>
 */

/** The command this module answers to, as `fuseki.mjs` dispatches it. */
export const SCHEDULE_COMMAND = "schedule"

/** The platform whose scheduler is Task Scheduler rather than cron. */
const WINDOWS = "win32"

/** What `schedule` can be asked to do. */
export const ACTIONS = Object.freeze({ COMPUTER: "computer", ADD: "add", REMOVE: "remove", LIST: "list" })

/**
 * The harnesses that have a documented way of running one prompt with nobody watching.
 *
 * <p>Two, and every other harness is refused by name. The plugin's own rule is that a value not
 * verified against that harness's own documentation does not belong in the build, and a command
 * that starts the wrong thing at two in the morning is the worst possible place to break it.</p>
 */
export const HARNESSES = Object.freeze({
  "claude-code": {
    displayName: "Claude Code",
    program: "claude",
    // Verified against Claude Code's headless documentation, "Start faster with bare mode": without
    // --bare a -p session loads the same context an interactive one would — the project's plugins,
    // its skills, the servers in its .mcp.json and the OAuth credentials the interactive session
    // cached — while --bare "never reads OAuth credentials". "--permission-mode auto
    // --permission-prompts none" is that document's own pair for "when nobody is available to
    // answer permission prompts, for example in a scheduled job".
    buildArguments: (prompt, quote) => `-p ${quote(prompt)} --permission-mode auto --permission-prompts none`,
  },
  codex: {
    displayName: "Codex",
    program: "codex",
    // Verified against OpenAI Codex's non-interactive-mode documentation: `codex exec "<prompt>"`
    // runs one task and exits, `--sandbox workspace-write` is what new scripts use, `--full-auto` is
    // a deprecated compatibility flag, and authentication reuses the CLI credentials saved on this
    // machine. Whether those credentials reach a run nobody started by hand is proved by running the
    // routine once by hand, not promised here. That sandbox has no network unless its own setting
    // gives it one, and a routine's instructions may name a page to read. On Windows Codex takes
    // "workspace-write" for "read-only" until its sandbox there is chosen, and then runs no command
    // that writes or reaches a page; "unelevated" is the one that needs no administrator. Outside a
    // git repository `codex exec` stops at once unless told otherwise. Checked live against 0.179.0.
    buildArguments: (prompt, quote, platform) => `exec ${quote(prompt)} --skip-git-repo-check --sandbox workspace-write -c sandbox_workspace_write.network_access=true${platform === WINDOWS ? " -c windows.sandbox=unelevated" : ""}`,
  },
})

/** Every flag, with the actions that require it. */
const FLAGS = Object.freeze({
  "--harness": { key: "harness", requiredBy: [ACTIONS.ADD] },
  "--routine": { key: "routineId", requiredBy: [ACTIONS.ADD, ACTIONS.REMOVE] },
  "--computer": { key: "computerId", requiredBy: [ACTIONS.ADD] },
  "--name": { key: "name", requiredBy: [ACTIONS.ADD] },
  "--cron": { key: "cron", requiredBy: [ACTIONS.ADD] },
  "--zone": { key: "zone", requiredBy: [ACTIONS.ADD] },
  "--project-dir": { key: "projectDirectory", requiredBy: [ACTIONS.ADD] },
  "--prompt": { key: "prompt", requiredBy: [ACTIONS.ADD] },
})

/**
 * A carriage return or a line feed. Either one ends the line the prompt is written on — a line of the
 * Task Scheduler script, which `cmd` would run the rest of as a command of its own, or a line of the
 * crontab, which it would split — so a prompt carrying one is refused.
 */
const LINE_BREAK = /[\r\n]/

/**
 * Reads the arguments of one `schedule` call, and refuses anything it cannot act on.
 *
 * @param {string[]} argv everything after the word `schedule`
 * @returns {{action: string, harness: string|undefined, routineId: string|undefined, computerId: string|undefined, name: string|undefined, cron: string|undefined, zone: string|undefined, projectDirectory: string|undefined, prompt: string|undefined}}
 * @throws when the action is unknown, a flag is unknown, a flag carries no value, a required flag is
 *         missing, the prompt carries a line break or not the routine and the computer, or the
 *         harness has no verified non-interactive command
 */
export const parseArguments = (argv) => {
  if (!Array.isArray(argv)) throw new Error("parseArguments requires the arguments after the word schedule.")

  const action = argv[0]
  if (!Object.values(ACTIONS).includes(action)) {
    throw new Error(`schedule does not know the action "${action ?? ""}". It is one of ${Object.values(ACTIONS).join(", ")}.`)
  }

  const request = { action }

  for (let index = 1; index < argv.length; index += 1) {
    const flag = FLAGS[argv[index]]
    if (!flag) throw new Error(`schedule does not know the flag "${argv[index]}". It takes ${Object.keys(FLAGS).join(", ")}.`)

    const value = argv[index + 1]
    if (value === undefined || value.startsWith("--")) throw new Error(`${argv[index]} needs a value.`)

    request[flag.key] = value
    index += 1
  }

  for (const [flag, { key, requiredBy }] of Object.entries(FLAGS)) {
    if (requiredBy.includes(action) && !request[key]) throw new Error(`schedule ${action} needs ${flag}.`)
  }

  if (request.prompt !== undefined && LINE_BREAK.test(request.prompt)) {
    throw new Error("--prompt carries a line break, and a scheduled entry is one line: the scheduler would run what follows the break as a command of its own. Write the prompt on one line and install again.")
  }

  for (const [flag, id] of [["--routine", request.routineId], ["--computer", request.computerId]]) {
    if (action === ACTIONS.ADD && !request.prompt.includes(id)) throw new Error(`--prompt does not carry the ${flag} it is installed for, ${id}, so Fuseki would refuse every start of this entry. Write the prompt with both and install again.`)
  }

  if (request.harness !== undefined && !HARNESSES[request.harness]) {
    throw new Error(`"${request.harness}" has no verified non-interactive command, so nothing can be installed for it. Only ${Object.keys(HARNESSES).join(" and ")} do. Print the schedule line and the prompt and install it yourself.`)
  }

  return request
}

/**
 * Refuses a routine whose zone is not the one this machine reads its clock in.
 *
 * Cron and Task Scheduler both read the machine's zone and neither takes one of its own, and a
 * five-field line cannot be moved between zones honestly — the offset between two zones changes
 * twice a year. So the routine's zone is changed on the server, or the entry is not installed.
 *
 * @param {string} zone the routine's zone, as the row carries it
 * @param {string} machineZone the zone this machine reads its clock in
 * @throws when they differ, naming both
 */
export const requireMachineZone = (zone, machineZone) => {
  if (!zone) throw new Error("The routine's zone is required and none was given.")
  if (!machineZone) throw new Error("This machine's own zone could not be read, so nothing can be checked against it.")

  if (zone !== machineZone) {
    throw new Error(`The routine is read in ${zone} and this machine reads its clock in ${machineZone}. Set the routine's zone to ${machineZone} on the project's Routines tab and install again, or install it on a machine in ${zone}.`)
  }
}

/** The zone this machine reads its clock in. */
export const machineTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/**
 * The command one scheduled entry runs: the harness, started on one prompt, with nobody watching.
 *
 * @param {string} harnessId one of HARNESSES
 * @param {string} prompt the prompt the skill composed
 * @param {function} quote how one argument is quoted for the shell the entry is read by
 * @param {string} programPath the harness's full path on this machine, as `locateProgram` found it
 * @param {string} platform the platform the entry runs on
 * @returns {string} the command, ready to be written into a crontab line or a task's action
 */
export const buildHarnessCommand = (harnessId, prompt, quote, programPath, platform) => {
  const harness = HARNESSES[harnessId]
  if (!harness) throw new Error(`"${harnessId}" has no verified non-interactive command. Only ${Object.keys(HARNESSES).join(" and ")} do.`)
  if (!prompt) throw new Error("A scheduled entry needs the prompt the harness is started on.")
  if (typeof quote !== "function") throw new Error("buildHarnessCommand requires the quoting this machine's scheduler reads.")
  if (!programPath) throw new Error(`A scheduled entry starts ${harness.displayName} by its full path, and none was given.`)
  if (!platform) throw new Error("buildHarnessCommand requires the platform the entry runs on.")

  return `${quote(programPath)} ${harness.buildArguments(prompt, quote, platform)}`
}

/**
 * Runs one `schedule` call and prints what it did.
 *
 * @param {string[]} argv everything after the word `schedule`
 * @param {object} [machine] the machine this is installing on; each part left out is the real one
 * @param {string} [machine.platform] which scheduler is written to: Task Scheduler on win32, crontab elsewhere
 * @param {Date} [machine.now] the moment the next fire time is looked for from
 * @param {string} [machine.zone] the zone this machine reads its clock in
 * @param {string} [machine.searchPath] the PATH the harness is looked up on and started with
 * @param {string} [machine.pathExtensions] `PATHEXT`, which Windows finds a program through
 * @param {function(string): boolean} [machine.isExecutable] whether a candidate path may be run
 * @param {{read: function, write: function}} [machine.crontab] the crontab, on macOS and Linux
 * @param {function} [machine.run] the `schtasks` runner, on Windows
 * @param {object} [machine.files] where the Task Scheduler scripts live, on Windows
 * @param {object} [machine.computer] where this computer's identifier is kept, and what it is called
 * @param {string} [machine.workingDirectory] the project the tool is run in, whose records are checked
 * @param {string} [machine.bundledDirectory] where the template the state is held to lies
 */
export const runSchedule = (argv, machine = {}) => {
  const platform = machine.platform ?? process.platform
  const scheduler = schedulerFor(platform, machine)

  const request = parseArguments(argv)
  const computer = () => thisComputer(machine.computer ?? systemComputer)

  if (request.action === ACTIONS.COMPUTER) return console.log(JSON.stringify(computer()))

  const template = readTemplate(machine.bundledDirectory ?? bundledDirectoryOfThisTool())
  const workingDirectory = machine.workingDirectory ?? process.cwd()
  if (request.action === ACTIONS.LIST) return reportList(scheduler, request, workingDirectory, template)
  if (request.action === ACTIONS.REMOVE) return reportRemoval(scheduler, request, workingDirectory, template)

  requireThisComputer(request.computerId, computer())

  return reportInstall(scheduler, request, template, {
    platform,
    zone: machine.zone ?? machineTimeZone(),
    now: machine.now ?? new Date(),
    searchPath: machine.searchPath ?? process.env.PATH,
    pathExtensions: machine.pathExtensions ?? process.env.PATHEXT,
    isExecutable: machine.isExecutable ?? isExecutableFile,
  })
}

/** An entry runs on this computer, whatever computer its prompt names. */
const requireThisComputer = (computerId, computer) => {
  if (computerId !== computer.id) throw new Error(`--computer ${computerId} is not this computer. This one is ${computer.id}, "${computer.name}", as fuseki schedule computer prints it.`)
}

/** This platform's scheduler: what it is called, how it quotes, and the ports it is written through. */
const schedulerFor = (platform, machine) => {
  if (platform === WINDOWS) {
    const ports = { run: machine.run ?? systemSchtasks, files: machine.files ?? systemScriptFiles }

    return {
      displayName: "Task Scheduler",
      quote: quoteForCommandPrompt,
      add: (entry) => addTasks({ ...entry, ...ports }),
      remove: (entry) => removeTasks({ ...entry, ...ports }),
      list: () => listTasks(ports),
    }
  }

  const ports = { crontab: machine.crontab ?? systemCrontab }

  return {
    displayName: "crontab",
    quote: quoteForShell,
    add: (entry) => addCronEntry({ ...entry, ...ports }),
    remove: (entry) => removeCronEntry({ ...entry, ...ports }),
    list: () => listCronEntries(ports),
  }
}

/**
 * Installs the entry and records it in the project's state. Every refusal comes first — zone, line, a
 * line that never fires, harness on the PATH — and only then one write to the scheduler.
 *
 * The state is read before anything is installed, so a project with no `.fuseki/state.json` — or
 * one that cannot be read — gets no entry that nothing records.
 */
const reportInstall = (scheduler, request, template, machine) => {
  requireMachineZone(request.zone, machine.zone)

  const cronLine = parseCronLine(request.cron)
  const nextFire = nextFireTime(cronLine, machine.now)
  const programPath = locateProgram(HARNESSES[request.harness].program, machine)
  const command = buildHarnessCommand(request.harness, request.prompt, scheduler.quote, programPath, machine.platform)
  const before = readState(request.projectDirectory, template)

  const written = [scheduler.add({ routineId: request.routineId, cronLine, projectDirectory: request.projectDirectory, command, searchPath: machine.searchPath })].flat()

  const document = structuredClone(before)
  document.routines[request.routineId] = {
    name: request.name,
    installedAtUtc: machine.now.toISOString(),
    harness: request.harness,
    entry: written.map((entry) => entry.installedAs).join("; "),
  }
  writeStateWhenChanged(request.projectDirectory, document)

  console.log(`Installed "${request.name}" in this machine's ${scheduler.displayName}, for ${HARNESSES[request.harness].displayName}.`)
  for (const entry of written) console.log(`  ${entry.installedAs}`)
  console.log(`  next fires ${formatMoment(nextFire)} (${machine.zone})`)
  console.log(`  recorded as routines.${request.routineId} in ${localPathOf(request.projectDirectory)}`)
}

/**
 * Removes the routine's entries, and the record of them from the state of every project they ran in
 * and of the one the tool is run in: Workbench may have removed the entry before.
 *
 * The project is read off the entries before they go, so `remove` needs nothing but the routine.
 */
const reportRemoval = (scheduler, request, workingDirectory, template) => {
  const owned = scheduler.list().filter((entry) => entry.routineId === request.routineId)
  const projectDirectories = [...new Set([...owned.map((entry) => entry.projectDirectory), request.projectDirectory ?? workingDirectory])]
  const { removed } = scheduler.remove({ routineId: request.routineId })

  if (removed.length === 0) {
    console.log(`Nothing installed here for routine ${request.routineId}.`)
  } else {
    console.log(`Removed ${removed.length} entr${removed.length === 1 ? "y" : "ies"} from this machine's ${scheduler.displayName}:`)
    for (const entry of removed) console.log(`  ${entry}`)
  }

  for (const projectDirectory of projectDirectories) dropRecords(projectDirectory, template, (routineId) => routineId === request.routineId)
}

const reportList = (scheduler, request, workingDirectory, template) => {
  const installed = scheduler.list()
  const entries = installed.filter((entry) => request.projectDirectory === undefined || entry.projectDirectory === request.projectDirectory)

  if (entries.length === 0) console.log(`Nothing installed in this machine's ${scheduler.displayName}.`)
  for (const entry of entries) {
    console.log(`${entry.routineId}  ${harnessOf(entry.command)}  ${entry.cronLine ?? entry.line}  ${entry.projectDirectory}  ${entry.command}`)
  }

  dropRecords(request.projectDirectory ?? workingDirectory, template, (routineId) => !installed.some((entry) => entry.routineId === routineId))
}

/** Takes the records of entries that are gone out of a project's state, and says which. A folder without a state has none. */
const dropRecords = (projectDirectory, template, isGone) => {
  if (projectDirectory === "" || !existsSync(statePathOf(projectDirectory))) return

  const before = readState(projectDirectory, template)
  const gone = Object.keys(before.routines).filter(isGone)
  if (gone.length === 0) return

  const document = structuredClone(before)
  for (const routineId of gone) delete document.routines[routineId]
  writeStateWhenChanged(projectDirectory, document)
  for (const routineId of gone) console.log(`  removed routines.${routineId} from ${localPathOf(projectDirectory)}`)
}

/**
 * Which harness an installed entry starts, read back from the program it runs: a quoted full path
 * whose last part is the harness's program, with its extension on Windows, or the bare name an earlier
 * version of this command wrote.
 */
const harnessOf = (command) => {
  const found = Object.entries(HARNESSES).find(([, harness]) => programPattern(harness.program).test(command))

  return found === undefined ? command.trim().split(/\s+/)[0] : found[0]
}

const programPattern = (program) => new RegExp(`^\\s*["']?(?:[^"']*[\\\\/])?${program}(?:\\.[A-Za-z]+)?["']?\\s`)

/** One moment, written the way a person reads it back off a schedule. */
const formatMoment = (moment) =>
  `${moment.getFullYear()}-${twoDigits(moment.getMonth() + 1)}-${twoDigits(moment.getDate())} ${twoDigits(moment.getHours())}:${twoDigits(moment.getMinutes())}`

const twoDigits = (value) => String(value).padStart(2, "0")
