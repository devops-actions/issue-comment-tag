export const TEAMS_PLACEHOLDER = '{teams}'
export const DEFAULT_MESSAGE = `Tagging ${TEAMS_PLACEHOLDER} for notifications`

/**
 * Splits the team input on commas and new lines. Leading @ signs, empty
 * entries and duplicates (ignoring case) are removed.
 */
export function parseTeams(input: string): string[] {
  const teams = new Map<string, string>()
  for (const entry of input.split(/[,\r\n]/)) {
    const team = entry.trim().replace(/^@+/, '').trim()
    const key = team.toLowerCase()
    if (team !== '' && !teams.has(key)) {
      teams.set(key, team)
    }
  }
  return [...teams.values()]
}

/**
 * Checks if the text mentions exactly this user or team, ignoring case.
 * `@dev` is not found in `@developers`, `@dev-ops`, `@dev/team`, `@dev.com`
 * or `me@dev`, but it is found in `(@dev)`, `@dev.` and `@Dev, hello`.
 */
export function isMentioned(text: string, team: string): boolean {
  const name = team.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?<!\\w)@${name}(?![\\w-]|/\\w|\\.+\\w)`, 'i').test(text)
}

/** Returns the teams that are not mentioned in any of the comments. */
export function findUntagged(
  teams: string[],
  comments: Array<string | null | undefined>
): string[] {
  return teams.filter(
    team => !comments.some(comment => isMentioned(comment ?? '', team))
  )
}

/**
 * Builds the comment text. A message without the placeholder gets the mentions
 * in front of it, so that the tags are never lost.
 */
export function buildComment(message: string, teams: string[]): string {
  const mentions = teams.map(team => `@${team}`).join(', ')
  return message.includes(TEAMS_PLACEHOLDER)
    ? message.split(TEAMS_PLACEHOLDER).join(mentions)
    : `${mentions} ${message}`
}
