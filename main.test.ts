import {afterAll, beforeAll, describe, expect, it} from '@jest/globals'
import {execFile} from 'child_process'
import {buildSync} from 'esbuild'
import {mkdtempSync, rmSync} from 'fs'
import {createServer} from 'http'
import {AddressInfo} from 'net'
import {tmpdir} from 'os'
import {join} from 'path'

// Runs the bundled action against a local stand-in for the GitHub API, so that
// the real pagination of Octokit is part of the test.
let dir: string
let bundle: string

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'issue-comment-tag-'))
  bundle = join(dir, 'main.js')
  buildSync({
    entryPoints: [join(__dirname, 'main.ts')],
    bundle: true,
    platform: 'node',
    outfile: bundle
  })
})

afterAll(() => {
  rmSync(dir, {recursive: true, force: true})
})

interface Result {
  exitCode: number
  pagesRead: number[]
  posted: string[]
}

async function runAction(comments: string[], team: string): Promise<Result> {
  const pagesRead: number[] = []
  const posted: string[] = []
  const issuePath = '/repos/my-org/my-repo/issues/1'

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '', `http://${req.headers.host}`)
    const send = (status: number, data: unknown): void => {
      res.writeHead(status, {'content-type': 'application/json'})
      res.end(JSON.stringify(data))
    }

    if (req.method === 'GET' && url.pathname === issuePath) {
      send(200, {title: 'Test issue'})
    } else if (
      req.method === 'GET' &&
      url.pathname === `${issuePath}/comments`
    ) {
      // same defaults as GitHub
      const size = Number(url.searchParams.get('per_page') ?? 30)
      const page = Number(url.searchParams.get('page') ?? 1)
      pagesRead.push(page)
      if (page * size < comments.length) {
        url.searchParams.set('page', `${page + 1}`)
        res.setHeader('link', `<${url.href}>; rel="next"`)
      }
      const start = (page - 1) * size
      send(
        200,
        comments
          .slice(start, start + size)
          .map((body, index) => ({id: start + index + 1, body}))
      )
    } else if (
      req.method === 'POST' &&
      url.pathname === `${issuePath}/comments`
    ) {
      let data = ''
      req.on('data', chunk => (data += chunk))
      req.on('end', () => {
        posted.push(JSON.parse(data).body)
        send(201, {id: 9999})
      })
    } else {
      send(404, {message: 'Not Found'})
    }
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))

  try {
    const {port} = server.address() as AddressInfo
    const exitCode = await new Promise<number>(resolve => {
      const child = execFile(
        process.execPath,
        [bundle],
        {
          cwd: dir,
          env: {
            ...process.env,
            GITHUB_API_URL: `http://127.0.0.1:${port}`,
            INPUT_GITHUB_TOKEN: 'test',
            INPUT_TEAM: team,
            INPUT_MESSAGE: '',
            INPUT_ISSUE: '1',
            INPUT_PR: '',
            INPUT_OWNER: 'my-org',
            INPUT_REPO: 'my-repo'
          }
        },
        () => resolve(child.exitCode ?? -1)
      )
    })
    return {exitCode, pagesRead, posted}
  } finally {
    server.close()
  }
}

/** Creates comments without mentions, except at the given positions. */
function createComments(
  count: number,
  mentions: Record<number, string> = {}
): string[] {
  return Array.from(
    {length: count},
    (_, index) => mentions[index + 1] ?? `comment ${index + 1}`
  )
}

describe('checking the comments on the issue', () => {
  it('does not post again when the match is on a later page', async () => {
    const comments = createComments(250, {
      230: 'Tagging @dev for notifications'
    })
    expect(await runAction(comments, 'dev')).toEqual({
      exitCode: 0,
      pagesRead: [1, 2, 3],
      posted: []
    })
  })

  it('posts when there is no match on any page', async () => {
    const comments = createComments(250, {230: '@developers'})
    expect(await runAction(comments, 'dev')).toEqual({
      exitCode: 0,
      pagesRead: [1, 2, 3],
      posted: ['Tagging @dev for notifications']
    })
  })

  it('stops reading pages when everyone is tagged', async () => {
    const comments = createComments(250, {5: '@dev', 150: '@ops'})
    expect(await runAction(comments, 'dev, ops')).toEqual({
      exitCode: 0,
      pagesRead: [1, 2],
      posted: []
    })
  })

  it('only tags the teams that no page mentions', async () => {
    const comments = createComments(250, {5: '@ops', 230: '@my-org/qa'})
    expect(await runAction(comments, 'dev, ops, my-org/qa, sec')).toEqual({
      exitCode: 0,
      pagesRead: [1, 2, 3],
      posted: ['Tagging @dev, @sec for notifications']
    })
  })

  it('does not post again when the match is on a single page', async () => {
    expect(await runAction(['hello', '@dev'], 'dev')).toEqual({
      exitCode: 0,
      pagesRead: [1],
      posted: []
    })
  })

  it.each([[[]], [['hello']]])(
    'posts when a single page has no match: %j',
    async comments => {
      expect(await runAction(comments, 'dev')).toEqual({
        exitCode: 0,
        pagesRead: [1],
        posted: ['Tagging @dev for notifications']
      })
    }
  )
})
