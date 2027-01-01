import * as core from '@actions/core'
import {Octokit} from 'octokit'
import dotenv from 'dotenv'
import {
  DEFAULT_MESSAGE,
  buildComment,
  findUntagged,
  parseTeams
} from './mentions'

// always import the config
dotenv.config()

async function run(): Promise<void> {
  console.log('Starting')
  try {
    const PAT = core.getInput('GITHUB_TOKEN') || process.env.PAT || ''
    let issue = core.getInput('issue') || process.env.issue || ''
    const pr = core.getInput('pr') || process.env.pr || ''
    const teams = parseTeams(core.getInput('team') || process.env.team || '')
    const message = core.getInput('message') || DEFAULT_MESSAGE
    let repo = core.getInput('repo') || process.env.repo || ''
    let owner = core.getInput('owner') || process.env.owner || ''
    //Retrieve GitHub endpoint so that Octokit can communicate to the correct GitHub instance instead of the default public "api.github.com"
    const BASE_URL = process.env.GITHUB_API_URL || 'https://api.github.com'

    if (!PAT || PAT === '') {
      core.setFailed(
        "Cannot load 'GITHUB_TOKEN' which is required to be able to post the issue"
      )
      return
    }

    if (teams.length === 0) {
      core.setFailed(
        "Parameter 'team' is required. Please provide it, can be one or more teams or users"
      )
      return
    }

    if (issue === '' && pr === '') {
      core.setFailed(
        "Either parameters 'pr' or 'issue' is required. Please provide one of them."
      )
      return
    }

    if (pr !== ``) {
      // overwrite the issue number with the pr number
      issue = pr
    }

    if (owner === '' || repo === '') {
      core.setFailed(
        "Both parameters 'owner' or 'repo' are required. Please provide both of them."
      )
      return
    }

    // convert owner/repo to repo if needed
    if (repo.includes('/')) {
      const parts = repo.split('/')
      owner = parts[0]
      repo = parts[1]
      console.log(
        `Converted owner/repo input for the repo to owner: [${owner}] and repo: [${repo}]`
      )
    }

    console.log(
      `Parameters that we have. Owner: [${owner}], Repo: [${repo}], Issue: [${issue}], team: [${teams.join(', ')}] and a token with length: [${PAT.length}]`
    )
    const octokit = new Octokit({auth: PAT, baseUrl: BASE_URL})
    // todo: check if the team / user to tag exists at all

    try {
      console.log(`Getting the list of actions from the issue: [${issue}]`)
      const {data: currentIssue} = await octokit.rest.issues.get({
        owner,
        repo,
        issue_number: +issue
      })

      console.log(`Found issue: [${currentIssue.title}]`)
      // todo: check if the team is already tagged in the issue body
    } catch (error) {
      core.setFailed(
        `Could not access the issue. Please check that GITHUB_TOKEN has the correct permissions (issues: read for issues, pull-requests: read for PRs): ${error}`
      )
      return
    }

    try {
      console.log(
        `Checking all comments on the issue to prevent us adding the comment twice: [${issue}]`
      )
      const pages = octokit.paginate.iterator(
        octokit.rest.issues.listComments,
        {
          owner,
          repo,
          issue_number: +issue,
          per_page: 100
        }
      )

      let untagged = teams
      let count = 0
      for await (const {data: comments} of pages) {
        count += comments.length
        for (const comment of comments) {
          console.log(`comment: [${comment.id}] with text [${comment.body}]`)
        }

        untagged = findUntagged(
          untagged,
          comments.map(comment => comment.body)
        )
        if (untagged.length === 0) {
          // everyone is tagged already, no need to read the other pages
          break
        }
      }
      console.log(`Checked issue comments: ${count}`)

      if (untagged.length === 0) {
        console.log(`Comment exists`)
        return
      } else {
        console.log(`Comment does not exist.`)
        console.log(`Adding comment to the issue`)

        const body = buildComment(message, untagged)
        await octokit.rest.issues.createComment({
          owner,
          repo,
          issue_number: +issue,
          body
        })
        console.log(`Comment created successfully`)
      }
    } catch (error) {
      core.setFailed(
        `Could not create or list comments on the issue. Please check that GITHUB_TOKEN has the correct permissions (issues: write for issues, pull-requests: write for PRs): ${error}`
      )
      return
    }

    console.log('Completed')
  } catch (error) {
    core.setFailed(`Error running action: : ${error}`)
  }
}

run()
