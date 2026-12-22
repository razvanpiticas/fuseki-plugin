/**
 * A routine's five-field cron line: read by the server's own grammar, and the next time it names.
 *
 * <p>Both refuse rather than guess, because an entry written from a line the server reads another way
 * would fire at a time nobody chose.</p>
 */

/** The five fields of a cron line, in the order they are written, with the numbers each takes. */
const CRON_FIELDS = Object.freeze([
  { name: "minute", key: "minute", min: 0, max: 59 },
  { name: "hour", key: "hour", min: 0, max: 23 },
  { name: "day-of-month", key: "dayOfMonth", min: 1, max: 31 },
  { name: "month", key: "month", min: 1, max: 12 },
  // Sunday is zero and Saturday is six. Seven is not a second spelling of Sunday: the server's own
  // CronSchedule refuses it, because harnesses disagree about it, and a line this command accepted
  // and the server refused would be an entry pointing at a routine nobody could save.
  { name: "day-of-week", key: "dayOfWeek", min: 0, max: 6 },
])

/** The smallest step that means anything, as the server's grammar has it. */
const STEP_MIN = 2

/** How far ahead the next fire time is looked for before the line is called unreachable. */
const SEARCH_DAYS = 366 * 8

/**
 * Reads a five-field cron line into the values each field names.
 *
 * The grammar is the server's own (`CronSchedule`): five fields, each a number, `*`, a list, a
 * range, or a step on `*` or a range. Names, seconds and the `@` shortcuts are out, because a line
 * this command accepted and the server refused would install an entry for a routine nobody could
 * save.
 *
 * @param {string} line the line as the routine carries it
 * @returns {{raw: string, fields: Array<{name: string, raw: string, values: number[], isEvery: boolean, hasStep: boolean}>, minute: object, hour: object, dayOfMonth: object, month: object, dayOfWeek: object}}
 * @throws when the line is not five fields, or a field says something no scheduler reads
 */
export const parseCronLine = (line) => {
  if (typeof line !== "string" || line.trim().length === 0) {
    throw new Error("A cron line is required and none was given. It is five fields — minute hour day-of-month month day-of-week — such as '0 8,16 * * *'.")
  }

  const raw = line.trim().replace(/\s+/g, " ")
  const written = raw.split(" ")

  if (written.length !== CRON_FIELDS.length) {
    throw new Error(`The cron line '${raw}' has ${written.length} field(s) and a cron line has ${CRON_FIELDS.length}: minute, hour, day-of-month, month, day-of-week. Seconds, names and the @ shortcuts are not read here.`)
  }

  const parsed = { raw, fields: [] }

  CRON_FIELDS.forEach((field, index) => {
    const read = parseField(field, written[index], raw)
    parsed.fields.push(read)
    parsed[field.key] = read
  })

  return parsed
}

/**
 * The next time a line fires, read in the clock of whoever calls this.
 *
 * Local time throughout, because `add` refuses a zone that is not the machine's: the line is read by
 * cron or by Task Scheduler against this machine's own clock, so the answer has to be computed
 * against the same one.
 *
 * @param {object} cronLine as `parseCronLine` returned it
 * @param {Date} now the moment to look forward from
 * @returns {Date} the first minute at or after `now` that the line names
 * @throws when the line names no minute within the next eight years
 */
export const nextFireTime = (cronLine, now) => {
  if (!cronLine) throw new Error("nextFireTime requires a parsed cron line.")
  if (!(now instanceof Date)) throw new Error("nextFireTime requires the moment to look forward from.")

  const from = new Date(now.getTime())
  from.setSeconds(0, 0)
  from.setMinutes(from.getMinutes() + 1)

  for (let offset = 0; offset <= SEARCH_DAYS; offset += 1) {
    const day = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset)
    if (!dayMatches(cronLine, day)) continue

    for (const hour of cronLine.hour.values) {
      for (const minute of cronLine.minute.values) {
        const candidate = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute)
        if (candidate >= from) return candidate
      }
    }
  }

  throw new Error(`The cron line '${cronLine.raw}' names no time within the next eight years, so nothing would ever fire.`)
}

/**
 * Whether a day of the calendar is one the routine runs on, as Fuseki reads the line: a line naming the
 * first of the month and Mondays runs on a first that is a Monday. Cron starts the entry on every first
 * and on every Monday, and Fuseki refuses the ones in between.
 */
const dayMatches = (cronLine, day) =>
  cronLine.month.values.includes(day.getMonth() + 1) && cronLine.dayOfMonth.values.includes(day.getDate()) && cronLine.dayOfWeek.values.includes(day.getDay())

/** One field: a comma-separated list of terms, and a list of one term is the ordinary case. */
const parseField = (field, written, raw) => {
  const values = new Set()
  let hasStep = false

  for (const term of written.split(",")) {
    const read = parseTerm(field, term, written, raw)
    for (const value of read.values) values.add(value)
    hasStep = hasStep || read.hasStep
  }

  return {
    name: field.name,
    raw: written,
    values: [...values].sort((first, second) => first - second),
    isEvery: written === "*",
    hasStep,
  }
}

/** One term: `*`, a number, or a range, each of which may carry a step on it. */
const parseTerm = (field, term, written, raw) => {
  const parts = term.split("/")
  if (parts.length > 2) throw cronRefusal(field, written, raw)

  const step = parts.length === 2 ? readStep(field, parts[1], written, raw) : 1
  const base = parts[0]

  if (base === "*") return { values: everyNth(field.min, field.max, step), hasStep: parts.length === 2 }

  const range = base.split("-")
  if (range.length === 2) {
    const from = readNumber(field, range[0], written, raw)
    const to = readNumber(field, range[1], written, raw)
    if (from > to) throw cronRefusal(field, written, raw)

    return { values: everyNth(from, to, step), hasStep: parts.length === 2 }
  }

  // A number with a step — `5/15` — is refused with the rest: some schedulers read it as "from five
  // onwards" and others do not read it at all, and the server refuses it for the same reason.
  if (parts.length === 2) throw cronRefusal(field, written, raw)

  return { values: [readNumber(field, base, written, raw)], hasStep: false }
}

const readStep = (field, written, fieldText, raw) => {
  const step = Number(written)
  if (!/^\d+$/.test(written) || step < STEP_MIN || step > field.max) throw cronRefusal(field, fieldText, raw)

  return step
}

const readNumber = (field, written, fieldText, raw) => {
  const value = Number(written)
  if (!/^\d+$/.test(written) || value < field.min || value > field.max) throw cronRefusal(field, fieldText, raw)

  return value
}

const everyNth = (from, to, step) => {
  const values = []
  for (let value = from; value <= to; value += step) values.push(value)

  return values
}

const cronRefusal = (field, fieldText, raw) =>
  new Error(`The ${field.name} field of the cron line '${raw}' is '${fieldText}', which is not something a scheduler reads. It takes a number from ${field.min} to ${field.max}, '*' for every one of them, a list such as '${field.min},${field.max}', a range such as '${field.min}-${field.max}', or a step such as '*/${STEP_MIN}'. Names and the @ shortcuts are not read here.`)
