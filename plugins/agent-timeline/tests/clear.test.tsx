import { expect, mock, test } from 'claude-code/testing'

import { PLAN, STEPS, engine } from './engine'

type Written = { id: string; board: { steps: unknown[]; isWorking: boolean; lastPrompt?: { text: string } } }

test('after /clear the card is written under the new session id, on a fresh board', async ($, on) => {
  mock.clock(on)
  const writes: string[] = []
  let id = 'first'
  engine(on, { writes, sessionId: () => id })
  await $.session.start({ cwd: '/work', surface: 'desktop', isInteractive: true })
  await $.turn.start({ text: '前の作業', turnId: 't1' })
  await $.tool.call({ tool: PLAN, tool_use_id: 'u1', items: STEPS })

  // /clear: the engine already answers the new id while the old session ends.
  id = 'second'
  await $.session.end({ reason: 'clear', sessionId: 'first', resume: { id: 'first' } })
  await $.turn.start({ text: '次の作業', turnId: 't2' })

  const cards = writes.map(w => JSON.parse(w) as Written)
  const lastOf = (cardId: string) => cards.filter(c => c.id === cardId).at(-1)
  expect(lastOf('first')?.board.isWorking).toBe(false)
  expect(lastOf('first')?.board.steps).toHaveLength(3)
  expect(lastOf('second')?.board.steps).toHaveLength(0)
  expect(lastOf('second')?.board.lastPrompt?.text).toBe('次の作業')
})
