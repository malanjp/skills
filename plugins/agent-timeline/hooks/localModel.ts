import type { EngineInterface } from 'claude-code'

/**
 * Asks Apple's on-device model through `fm`, the Foundation Models CLI of macOS, so the
 * goal and the reports spend no Claude tokens. Where `fm` cannot be run or fails, haiku
 * answers instead.
 */

const TIMEOUT_MS = 120_000
/**
 * The on-device model refuses a prompt past its context size (one of 8,734 tokens failed,
 * one of 5,175 passed). Each long text sent is cut to this; the worst case is about 2,900 tokens.
 */
export const TEXT_MAX = 2000
const ESCAPES = /\u001b\[[0-9;]*m/g

export type Answer =
  | { isAnswered: true; text: string; by: string }
  | { isAnswered: false; reason: string }

/** Plain text of at most `max` characters, line breaks kept. */
export function cut(text: string, max = TEXT_MAX): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

async function askFm($: EngineInterface, prompt: string): Promise<Answer> {
  try {
    // The full path, so an unrelated `fm` on PATH is never run; `--model system` stays on the device.
    const argv = ['/usr/bin/fm', 'respond', '--model', 'system', '--no-stream']
    const r = await $.process.run(argv, { stdin: prompt, timeoutMs: TIMEOUT_MS })
    const text = r.stdout.trim()
    if (r.exitCode === 0 && text !== '') return { isAnswered: true, text, by: 'Apple Foundation Models (端末内)' }
    const reason = r.stderr.replace(ESCAPES, '').replace(/^Error:\s*/, '').trim().split('\n')[0]
    return { isAnswered: false, reason: reason || `fm exited with ${r.exitCode}` }
  } catch (err) {
    // fm is not installed, cannot be run here, or ran past the timeout.
    return { isAnswered: false, reason: String(err).slice(0, 120) }
  }
}

async function askHaiku($: EngineInterface, prompt: string, maxTokens: number): Promise<Answer> {
  const r = await $.model.complete({ model: 'haiku', prompt, maxTokens })
  if (!r.isAnswered) return { isAnswered: false, reason: r.reason }
  const text = r.text.trim()
  if (text === '') return { isAnswered: false, reason: 'haiku answered nothing' }
  const u = r.usage
  return { isAnswered: true, text, by: `haiku (入力 ${u.input_tokens} · 出力 ${u.output_tokens} トークン)` }
}

/** fm first; haiku only when fm gave no answer. */
export async function ask($: EngineInterface, prompt: string, maxTokens: number): Promise<Answer> {
  const local = await askFm($, prompt)
  return local.isAnswered ? local : askHaiku($, prompt, maxTokens)
}
