import { randomUUID } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir, hostname } from "node:os"
import { dirname, join } from "node:path"

/**
 * What this computer is called to Fuseki when the plugin runs routines on it.
 *
 * <p>Fuseki lets one computer run a routine and refuses every other, so the computer needs a name of
 * its own that stays: an identifier made up once and kept in a file beside this user's other
 * application data. The computer's own name goes with it, because a person reads that one.</p>
 *
 * <p>Workbench on the same computer has an identifier of its own, on purpose. The two are different
 * runners of a routine, and moving one between them is a move.</p>
 */

/** The platform whose application data has a folder of its own. */
const WINDOWS = "win32"

const WINDOWS_FILE = ["Fuseki", "computer.json"]
const STATE_FILE = [".local", "state", "fuseki", "computer.json"]

const IDENTIFIER = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/** The file and the name as the operating system holds them. */
export const systemComputer = Object.freeze({
  path: () => (process.platform === WINDOWS ? join(process.env.LOCALAPPDATA ?? homedir(), ...WINDOWS_FILE) : join(homedir(), ...STATE_FILE)),
  read: (path) => (existsSync(path) ? readFileSync(path, "utf8") : null),
  write: (path, contents) => {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, contents, "utf8")
  },
  name: hostname,
})

/**
 * This computer's identifier and its name, making the identifier up the first time.
 *
 * A computer that was renamed keeps its identifier. A file nothing can be read from is refused rather
 * than replaced: a new identifier would make this computer another one to Fuseki, and every entry on
 * it would be refused without a word to anybody.
 *
 * @param {object} [computer] where the file is and what the computer is called
 * @returns {{id: string, name: string}}
 */
export const thisComputer = (computer = systemComputer) => {
  const path = computer.path()
  const known = readComputer(path, computer.read(path))
  const current = { id: known?.id ?? randomUUID(), name: computer.name() }

  if (known?.id !== current.id || known.name !== current.name) computer.write(path, `${JSON.stringify(current)}\n`)

  return current
}

const readComputer = (path, contents) => {
  if (contents === null) return null

  const known = parse(contents)
  if (!IDENTIFIER.test(known?.id)) {
    throw new Error(`${path} does not say which computer this is any more. Delete it, then switch every routine of this computer on again: Fuseki knows the computer by what the file held.`)
  }

  return known
}

const parse = (contents) => {
  try {
    return JSON.parse(contents)
  } catch {
    return null
  }
}
