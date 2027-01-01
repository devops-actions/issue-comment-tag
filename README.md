[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/devops-actions/issue-comment-tag/badge)](https://api.securityscorecards.dev/projects/github.com/devops-actions/issue-comment-tag)

# devops-actions/issue-comment-tag
Tag one or more users or teams in an issue comment

Sometimes you want to tag a team or multiple persons when an issue (or something else) is created. This action will help you do that by tagging them in an issue by making a comment that tags them.

The action only tags users and teams that have not been mentioned in an earlier comment yet. If all of them have been mentioned, it does not add a comment. All comments on the issue are checked, also on issues with many comments.

# Usage:

## Required Permissions

This action requires specific GitHub token permissions to function correctly. You must grant these permissions in your workflow:

``` yaml
permissions:
  issues: write           # Required when working with issues
  pull-requests: write    # Required when working with pull requests
```

**Note:** If you do not set these permissions and your workflow has restricted permissions elsewhere, the action will fail with a clear error message indicating which permissions are missing.

## Requirements

A [GitHub App](https://docs.github.com/en/developers/apps/getting-started-with-apps/about-apps#about-github-apps) installed on the repository/organization that the GitHub Actions Workflow will execute from.
The GitHub Apps minimally should have the following permissions:
  - Read & write access to Issues
  - Read-only access to Members
  - Read-only access to Administration (Only applicable for GitHub Enterprise Server)
A method to retrieve an access token from the App, a good example for an action would be [this action](https://github.com/peter-murray/workflow-application-token-action).

``` yaml
  - uses: devops-actions/issue-comment-tag@v1.1.0
    with:
      team: < insert team or user name >
      issue: ${{ github.event.issue.number }}
      owner: ${{ github.repository_owner }}
      repo: ${{ github.repository }}
      GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

# Example workflow:
``` yaml
on:
  issues:
    types: [opened]

permissions:
  issues: write
    
jobs:
  tag-a-user:
    runs-on: ubuntu-latest
    steps: 
      - uses: devops-actions/issue-comment-tag@v1.1.0
        name: Tag a user or team in an issue comment
        with: 
          issue: ${{ github.event.issue.number }}
          team: < insert team or user name >
          owner: ${{ github.repository_owner }}
          repo: ${{ github.repository }}
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

**Important:** If you have limited permissions elsewhere in your workflow, you must explicitly grant the required permissions:
``` yaml
permissions:
  issues: write           # Required for issues
  pull-requests: write    # Required for pull requests
```

## Tagging several users or teams
> **Note:** you need `v1.1.0` or later to use several users or teams, a leading `@`, or the `message` input.

Separate the names in the `team` input with commas or new lines. A leading `@` is optional. The action posts one comment that tags everyone who has not been mentioned yet:

``` yaml
        with:
          team: |
            < user name >
            < org name >/< team name >
          message: 'New issue for {teams}, please take a look'
          issue: ${{ github.event.issue.number }}
          owner: ${{ github.repository_owner }}
          repo: ${{ github.repository }}
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

The `message` input is optional and defaults to `Tagging {teams} for notifications`. `{teams}` is replaced with the mentions. If you leave `{teams}` out, the mentions are placed in front of your text.

A name only counts as mentioned when the full name matches, so `@developers` does not count as a mention of `@dev`. Upper and lower case are treated as the same.

## Tagging an internal team or user
If you need to tag an internal team `@<org name>/team` or user, then you need to send in an **Access Token** that has the rights to do so: the normal `GITHUB_TOKEN` doesn't have access outside the current repository, which also means it cannot see the users in the organization.

If you are using a GitHub App for creating the access token, you need to give the App the following scope:
- Organization permissions - Members: Read only
