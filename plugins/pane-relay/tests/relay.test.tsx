import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

type On = Parameters<TestBody>[1]

const PANE = {
  plugin: 'notes',
  component: 'Pane',
  requestId: 'notes',
  props: { title: 'メモ', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

type Write = { path: string; text: string }

/** Stands in for the engine and for a mod named notes whose pane draws `body`. */
function setup(on: On, writes: Write[], body: string, sessionId = () => 'abc') {
  on('env.get', () => ({ value: '/home/me' }))
  on('session.id', () => ({ value: sessionId() }))
  on('session.cwd', () => ({ value: '/work' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('fs.write', (_, e) => {
    writes.push({ path: String(e.path), text: String(e.text) })
    return { value: undefined }
  })
  on('ui.render', { component: 'Pane', plugin: '*' }, ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        <Text bold>{body}</Text>
      </Box>
    )
  })
}

test('another mod\'s pane is drawn unchanged and written to the session\'s file', async ($, on) => {
  const clock = mock.clock(on)
  const writes: Write[] = []
  setup(on, writes, 'メモ 3 件')
  await $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /メモ 3 件/ }))?.text).toBe('メモ 3 件')
    await ui.unmount()
  }
  await clock.advance(1000)

  const last = writes.at(-1)
  expect(last?.path).toBe('/home/me/.claude/pane-relay/abc.json')
  const file = JSON.parse(last?.text ?? '{}')
  expect(file).toMatchObject({ version: 1, sessionId: 'abc', cwd: '/work' })
  expect(file.panes).toHaveLength(1)
  // The kit leaves e.plugin out of a mounted drawing; in a session it names the pane's mod.
  expect(file.panes[0]).toMatchObject({ id: 'notes', title: 'メモ' })
  expect(JSON.stringify(file.panes[0].tree)).toContain('メモ 3 件')
})

test('nothing is written until a pane is drawn, and the file follows the session id after /clear', async ($, on) => {
  const clock = mock.clock(on)
  const writes: Write[] = []
  let id = 'first'
  setup(on, writes, 'x', () => id)
  await $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true })
  await clock.advance(3000)
  expect(writes).toHaveLength(0)

  id = 'second'
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await clock.advance(1000)
  expect(writes.map(w => w.path)).toEqual(['/home/me/.claude/pane-relay/second.json'])
  await ui.unmount()
})

test('a tree too large to read whole is written as null, and the pane still draws', async ($, on) => {
  const clock = mock.clock(on)
  const writes: Write[] = []
  setup(on, writes, 'y'.repeat(600 * 1024))
  await $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text' }))?.text?.length).toBeGreaterThan(1000)
  await clock.advance(1000)
  expect(JSON.parse(writes.at(-1)?.text ?? '{}').panes[0].tree).toBeNull()
  await ui.unmount()
})
