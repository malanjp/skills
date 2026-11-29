import type { EngineInterface, Register } from 'claude-code'

// Copies what every mod's pane draws to one file per session, so a program outside
// Claude Code (agent-dashboard) can show the panes beside the session.
// The trees pass on unchanged: this mod draws nothing of its own.

/** One pane as the file holds it. tree is null when it was too large to copy. */
export type RelayedPane = { plugin: string; id: string; title?: string; savedAt: number; tree: unknown }

/** <HOME>/.claude/pane-relay/<session id>.json */
export type RelayFile = { version: 1; sessionId: string; cwd: string; savedAt: number; panes: RelayedPane[] }

/** Drawing runs often, so the file is written at most this often. */
const FLUSH_MS = 1000
/** A reader reads the file whole, so a tree whose JSON is longer is left out. */
export const MAX_TREE_CHARS = 512 * 1024

// Reset by a reload; the next drawing of each pane fills them again.
const panes = new Map<string, RelayedPane>()
let dirty = false

async function flush($: EngineInterface): Promise<void> {
  if (!dirty) return
  dirty = false
  try {
    const home = (await $.env.get('HOME')) ?? ''
    if (home === '') return
    // Read at each write: /clear starts a new transcript in the same process.
    const sessionId = await $.session.id()
    const file: RelayFile = {
      version: 1,
      sessionId,
      cwd: await $.session.cwd(),
      savedAt: await $.clock.now(),
      panes: [...panes.values()],
    }
    await $.fs.write(`${home}/.claude/pane-relay/${sessionId}.json`, JSON.stringify(file))
  } catch (err) {
    $.ui.status(`pane-relay: 書き込みに失敗 (${String(err).slice(0, 80)})`)
  }
}

/** The tree as plain JSON: handlers drop out, and a tree too large to read whole becomes null. */
function copyOf(tree: unknown): unknown {
  const json = JSON.stringify(tree)
  if (json === undefined || json.length > MAX_TREE_CHARS) return null
  return JSON.parse(json)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    $.clock.every(FLUSH_MS, () => void flush($))
    return next(e)
  })

  // plugin '*' hears every plugin's panes. The tree is whatever the hooks beneath drew,
  // so this mod has to sit above the mods it copies (prependPlugins in the settings).
  on('ui.render', { component: 'Pane', plugin: '*' }, async ($, e, next) => {
    const tree = await next(e)
    try {
      const title = typeof e.props.title === 'string' ? e.props.title : undefined
      const plugin = e.plugin ?? ''
      panes.set(`${plugin}\u0000${e.requestId}`, { plugin, id: e.requestId, title, savedAt: await $.clock.now(), tree: copyOf(tree) })
      dirty = true
    } catch {
      // A tree that cannot be copied is drawn all the same.
    }
    return tree
  }).catch((_, e, next) => next(e))
}
