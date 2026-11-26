import { expect, mock, test } from 'claude-code/testing'

import { PANE, PLAN, engine } from './engine'

const MOBILE = { ...PANE, surface: 'mobile', props: { ...PANE.props, placement: 'inline' } } as const

test('on mobile the pane starts folded to its header and opens again', async ($, on) => {
  mock.clock(on)
  engine(on)

  await $.session.start({ cwd: '/work', surface: 'mobile', isInteractive: true })
  await $.turn.start({ text: 'やって', turnId: 't1' })
  await $.tool.call({
    tool: PLAN,
    items: [
      { content: '調べる', status: 'in_progress' },
      { content: '直す', status: 'pending' },
    ],
  })

  const ui = await $.ui.mount(MOBILE)
  expect(await ui.find({ type: 'Button', text: /展開/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /直近の指示/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /◐ 調べる/ })).toBeUndefined()

  await ui.press({ key: 'minimize' })
  expect(await ui.find({ type: 'Button', text: /最小化/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /直近の指示/ })).toBeTruthy()

  await ui.press({ key: 'minimize' })
  expect(await ui.find({ type: 'Text', text: /直近の指示/ })).toBeUndefined()
  await ui.unmount()
})

test('folded on mobile, the terminal and desktop still draw the whole pane', async ($, on) => {
  mock.clock(on)
  engine(on)

  await $.turn.start({ text: 'やって', turnId: 't1' })
  const mobile = await $.ui.mount(MOBILE)
  expect(await mobile.find({ type: 'Button', text: /展開/ })).toBeTruthy()
  await mobile.unmount()

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Button', text: /最小化|展開/ })).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: /直近の指示/ })).toBeTruthy()
    await ui.unmount()
  }
})

test('a narrow inline pane on the terminal starts folded; a wide or docked one does not', async ($, on) => {
  mock.clock(on)
  engine(on)

  await $.turn.start({ text: 'やって', turnId: 't1' })
  const narrow = await $.ui.mount({ ...PANE, surface: 'terminal', props: { ...PANE.props, placement: 'inline', bodyColumns: 44 } })
  expect(await narrow.find({ type: 'Button', text: /展開/ })).toBeTruthy()
  expect(await narrow.find({ type: 'Text', text: /直近の指示/ })).toBeUndefined()
  await narrow.unmount()

  for (const props of [
    { ...PANE.props, placement: 'inline', bodyColumns: 120 },
    { ...PANE.props, placement: 'dock', bodyColumns: 44 },
  ] as const) {
    const ui = await $.ui.mount({ ...PANE, surface: 'terminal', props })
    expect(await ui.find({ type: 'Button', text: /最小化|展開/ })).toBeUndefined()
    expect(await ui.find({ type: 'Text', text: /直近の指示/ })).toBeTruthy()
    await ui.unmount()
  }
})
