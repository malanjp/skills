import { expect, mock, test } from 'claude-code/testing'

import { issuesIn } from '../hooks/issues'
import { PANE, engine } from './engine'

test('Linear and GitHub issues are read from links and ids', () => {
  const found = issuesIn(
    'https://linear.app/acme/issue/CLS-12/fix-login と CLS-12 と ENG-7、' +
      'https://github.com/malanjp/skills/issues/3 と malanjp/other#9 を見て。UTF-8 と GPT-5 は違う',
  )
  expect(found).toEqual([
    { kind: 'github', key: 'malanjp/skills#3', url: 'https://github.com/malanjp/skills/issues/3' },
    { kind: 'linear', key: 'CLS-12', url: 'https://linear.app/acme/issue/CLS-12' },
    { kind: 'github', key: 'malanjp/other#9', url: 'https://github.com/malanjp/other/issues/9' },
    { kind: 'linear', key: 'ENG-7' },
  ])
})

test('the issues a prompt names show in the pane, each once', async ($, on) => {
  mock.clock(on)
  engine(on)

  await $.turn.start({ text: 'ENG-7 をやって', turnId: 't1' })
  await $.turn.start({ text: 'https://linear.app/acme/issue/ENG-7/slug の続き', turnId: 't2' })
  await $.turn.start({ text: '<task-notification>CLS-1</task-notification>', turnId: 't3' })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /関連 Issue/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /^1 件$/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /^https:\/\/linear\.app\/acme\/issue\/ENG-7$/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /CLS-1/ })).toBeUndefined()
    await ui.unmount()
  }
})

test('no issue, no section', async ($, on) => {
  mock.clock(on)
  engine(on)
  await $.turn.start({ text: 'やって', turnId: 't1' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /関連 Issue/ })).toBeUndefined()
  await ui.unmount()
})
