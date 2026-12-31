import {describe, expect, it, test} from '@jest/globals'
import {
  DEFAULT_MESSAGE,
  buildComment,
  findUntagged,
  isMentioned,
  parseTeams
} from './mentions'

describe('parseTeams', () => {
  test.each([
    ['dev', ['dev']],
    ['@dev', ['dev']],
    ['my-org/my-team', ['my-org/my-team']],
    ['dev,@ops , my-org/qa', ['dev', 'ops', 'my-org/qa']],
    ['dev\n@ops\r\nqa\n', ['dev', 'ops', 'qa']],
    ['dev,\nops,,', ['dev', 'ops']],
    ['Dev, dev, @DEV', ['Dev']],
    [' , \n @ ', []],
    ['', []],
    // spaces do not separate, existing workflows can rely on this
    ['dev @ops', ['dev @ops']]
  ])('parses %j', (input, expected) => {
    expect(parseTeams(input)).toEqual(expected)
  })
})

describe('isMentioned', () => {
  test.each([
    ['@dev', 'dev'],
    ['Tagging @dev for notifications', 'dev'],
    ['hello @dev', 'dev'],
    ['@dev\nnext line', 'dev'],
    ['@dev, please look', 'dev'],
    ['thanks @dev.', 'dev'],
    ['thanks @dev...\nbye', 'dev'],
    ['(@dev)', 'dev'],
    ['@dev: hi', 'dev'],
    ['**@dev**', 'dev'],
    ["@dev's review", 'dev'],
    ['Hi @DEV!', 'dev'],
    ['hi @dev', 'Dev'],
    ['@developers and @dev', 'dev'],
    ['@dev-ops', 'dev-ops'],
    ['Tagging @My-Org/My-Team for notifications', 'my-org/my-team'],
    ['ping @my-org/team.', 'my-org/team'],
    ['Tagging @dev @ops for notifications', 'dev @ops'],
    ['by @some-app[bot]', 'some-app[bot]']
  ])('finds the mention in %j of %j', (text, team) => {
    expect(isMentioned(text, team)).toBe(true)
  })

  test.each([
    ['@developers', 'dev'],
    ['@dev-ops', 'dev'],
    ['@dev_corp', 'dev'],
    ['@dev2', 'dev'],
    ['@dev/team', 'dev'],
    ['@dev.com', 'dev'],
    ['me@dev', 'dev'],
    ['dev', 'dev'],
    ['@my-dev', 'dev'],
    ['@org/dev', 'dev'],
    ['@org/team-a', 'org/team'],
    ['@other-org/team', 'org/team'],
    ['@org', 'org/team'],
    ['@axb', 'a.b'],
    ['', 'dev']
  ])('finds no mention in %j of %j', (text, team) => {
    expect(isMentioned(text, team)).toBe(false)
  })
})

describe('findUntagged', () => {
  it('returns only the teams that no comment mentions, in order', () => {
    expect(
      findUntagged(['dev', 'ops', 'org/qa'], ['cc @ops', '@developers'])
    ).toEqual(['dev', 'org/qa'])
  })

  it('returns nothing when all are tagged across comments', () => {
    expect(findUntagged(['dev', 'ops'], ['@ops', '@Dev'])).toEqual([])
  })

  it('handles comments without a body', () => {
    expect(findUntagged(['dev'], [undefined, null, ''])).toEqual(['dev'])
  })
})

describe('buildComment', () => {
  it('keeps the original text for a single team', () => {
    expect(buildComment(DEFAULT_MESSAGE, ['org/team'])).toBe(
      'Tagging @org/team for notifications'
    )
  })

  it('tags several teams in one comment', () => {
    expect(buildComment(DEFAULT_MESSAGE, ['dev', 'org/qa'])).toBe(
      'Tagging @dev, @org/qa for notifications'
    )
  })

  it('fills every placeholder in a custom message', () => {
    expect(buildComment('{teams}: look. Thanks {teams}', ['dev'])).toBe(
      '@dev: look. Thanks @dev'
    )
  })

  it('puts the mentions first when there is no placeholder', () => {
    expect(buildComment('please review', ['dev', 'ops'])).toBe(
      '@dev, @ops please review'
    )
  })

  it.each(['dev', 'org/team', 'dev @ops', 'some-app[bot]'])(
    'creates a comment that counts as tagged on the next run for %j',
    team => {
      const comment = buildComment(DEFAULT_MESSAGE, [team])
      expect(findUntagged([team], [comment])).toEqual([])
    }
  )
})
