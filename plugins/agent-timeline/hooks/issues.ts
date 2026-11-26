import type { Board, Issue } from '../types'

// Issues the person names in a prompt: Linear and GitHub, by link or by id.

const MAX_ISSUES = 10
const GITHUB_URL = /https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/issues\/(\d+)/g
const GITHUB_REF = /(?<![\w/.-])([\w.-]+)\/([\w.-]+)#(\d+)\b/g
const LINEAR_URL = /https:\/\/linear\.app\/[\w-]+\/issue\/([A-Za-z][A-Za-z0-9]*-\d+)/g
const LINEAR_ID = /(?<![\w/.-])([A-Z][A-Z0-9]{1,9}-\d{1,6})(?![\w-])/g
/** Ids shaped like a Linear issue's that name something else. */
const NOT_LINEAR = new Set(['UTF', 'ISO', 'GPT', 'SHA', 'RFC', 'CVE', 'HTTP', 'TLS', 'AES', 'RSA', 'ES', 'IPV', 'MD', 'WCAG'])

/** The issues a text names, links first, one per key. */
export function issuesIn(text: string): Issue[] {
  const found: Issue[] = []
  const add = (issue: Issue) => {
    if (!found.some(i => i.key === issue.key)) found.push(issue)
  }
  for (const [url, owner, repo, n] of text.matchAll(GITHUB_URL)) add({ kind: 'github', key: `${owner}/${repo}#${n}`, url })
  for (const [url, id] of text.matchAll(LINEAR_URL)) add({ kind: 'linear', key: (id ?? '').toUpperCase(), url })
  // The links' own text is matched once, above.
  const rest = text.replace(GITHUB_URL, ' ').replace(LINEAR_URL, ' ').replace(/https?:\/\/\S+/g, ' ')
  for (const [, owner, repo, n] of rest.matchAll(GITHUB_REF))
    add({ kind: 'github', key: `${owner}/${repo}#${n}`, url: `https://github.com/${owner}/${repo}/issues/${n}` })
  for (const [, id = ''] of rest.matchAll(LINEAR_ID))
    if (!NOT_LINEAR.has(id.split('-')[0] ?? '')) add({ kind: 'linear', key: id })
  return found
}

/** Adds the issues a prompt names; one named again keeps its place, and a link fills in a bare id. */
export function withIssues(b: Board, text: string): Board {
  const named = issuesIn(text)
  if (named.length === 0) return b
  const issues = [...(b.issues ?? [])]
  for (const issue of named) {
    const i = issues.findIndex(x => x.key === issue.key)
    if (i === -1) issues.push(issue)
    else if (issues[i]?.url === undefined && issue.url !== undefined) issues[i] = issue
  }
  return { ...b, issues: issues.slice(-MAX_ISSUES) }
}
