// PR のタイトルと本文の検査。
// Claude Code の hooks/pr-lint.js と OpenCode の opencode/index.ts が共有する。
// 検査の対象と除外規則を二重に持たないため、フック本体ではなくここに置く。

const { parsePrCommands } = require('./pr-command');
const { lintText } = require('../tools/lint');

const MAX_FINDINGS = 15;

// 投稿を止める根拠にしない規則。
// parallel-style は、過去の PR 本文で検出した 12 件のうち、確実に正しい検出が 4 件だった。
// 文末のかっこ書きや英語の結果表記 (`pass`) を体言止めと誤判定するため、
// 手動の `tools/lint.js` 実行でだけ使う。
// bluf-missing は H1 の直後が見出しだと検出するが、リポジトリのテンプレートでも
// この並びを使う。投稿本文だけでは指定された形式か判断できないため、投稿を止めない。
// one-sentence-per-line は規約の推奨であり、改行の違いだけで投稿を止めるほどの問題ではない。
// same-ending-run と kanji-run は自然な技術文書でも起きやすく、無理に直すと
// 意味のずれた語尾や冗長な「の」の連鎖を生むため、手動の `tools/lint.js` 実行でだけ使う。
// bold-label-list は比較や属性の一覧で見出し語として必要な場合も拾うため、手動の実行でだけ使う。
const SKIP_RULES = new Set([
  'parallel-style',
  'bluf-missing',
  'one-sentence-per-line',
  'same-ending-run',
  'kanji-run',
  'bold-label-list',
]);

function prLintDisabled(env = process.env) {
  return /^(off|0|false|no)$/i.test(String(env.TIRED_DEV_PR_LINT ?? '').trim());
}

function lintPr({ title, body }) {
  const findings = [];
  if (title) findings.push(...lintText(title, 'タイトル'));
  if (body) findings.push(...lintText(body, '本文'));
  return findings.filter((f) => !SKIP_RULES.has(f.rule));
}

// 指摘を 1 件 1 行にし、MAX_FINDINGS 件を超えた分は件数だけを書く。
function findingLines(findings) {
  const shown = findings.slice(0, MAX_FINDINGS).map((f) => {
    const where = f.file === 'タイトル' ? 'タイトル' : `本文 ${f.line} 行目`;
    return `- ${where}: [${f.rule}] ${f.message} (${f.section}) — ${f.found}`;
  });
  const rest = findings.length - shown.length;
  if (rest > 0) shown.push(`- ほか ${rest} 件`);
  return shown;
}

function formatReason(findings) {
  return [
    `tired-dev: PR のタイトルと本文に tech-writing 規約の違反が ${findings.length} 件ある。`,
    '直してから同じコマンドを実行し直す。',
    '',
    ...findingLines(findings),
    '',
    '規約の全文は tired-dev:tech-writing スキルにある。',
    '誤検出だと判断した場合に限り、gh の直前に TIRED_DEV_PR_LINT=off を付けて実行し、',
    '報告で誤検出の内容を利用者に伝える。',
  ].join('\n');
}

// コマンド文字列から gh pr create / edit を取り出し、投稿を止める違反だけを返す。
// 値が確定しない書き方と、規則で除外した項目は含めない。
function findPrFindings({ command, cwd, env = process.env } = {}) {
  if (prLintDisabled(env)) return [];
  const findings = [];
  for (const pr of parsePrCommands(command, cwd)) {
    if (pr.bypass) continue;
    findings.push(...lintPr(pr));
  }
  return findings;
}

module.exports = { MAX_FINDINGS, SKIP_RULES, prLintDisabled, lintPr, findingLines, formatReason, findPrFindings };
