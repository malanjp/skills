// 規約チェッカのテスト。
// 各規則について、違反する文と違反しない文の両方を置く。
// 偽陽性は信号を殺すため、陰性ケースのほうを厚くする。

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { lintText, summarize } = require('../tools/lint');

const PLUGIN_ROOT = path.resolve(__dirname, '..');

function ruleIds(text) {
  return lintText(text).map((f) => f.rule);
}

test('語彙表の禁止語を検出する', () => {
  assert.ok(ruleIds('規約の正本を参照してください。').includes('jargon'));
  assert.deepEqual(lintText('規約の全文を参照してください。'), []);
  assert.deepEqual(lintText('規約の管理元を更新します。'), []);
  assert.deepEqual(lintText('共通の定義を使います。'), []);
  assert.deepEqual(lintText('「正本」は文脈に合わせて言い換えます。'), []);
  assert.ok(ruleIds('設定が全プロジェクトに効く。').includes('jargon'));
  assert.ok(ruleIds('フックを効かせる。').includes('jargon'));
  assert.ok(ruleIds('設定が効いていない。').includes('jargon'));
  assert.ok(ruleIds('版作成と有効化を通る。').includes('jargon'));
  assert.ok(ruleIds('公開版の無いワークフロー。').includes('jargon'));
  assert.deepEqual(lintText('公開済みのバージョンが無いワークフローです。'), []);
  assert.ok(!ruleIds('書籍を出版する。').includes('jargon'));
  assert.ok(!ruleIds('本番環境へ反映する。').includes('jargon'));
  assert.ok(!ruleIds('Cursor 版はフックを含みません。').includes('jargon'));
  assert.ok(!ruleIds('最新版のドキュメントを参照します。').includes('jargon'));
  assert.ok(!ruleIds('日本語版と英語版を用意しました。').includes('jargon'));
  assert.ok(!ruleIds('改訂版の仕様書を確認しました。').includes('jargon'));
  assert.ok(!ruleIds('初版は先月公開しました。').includes('jargon'));
  assert.ok(!ruleIds('第2版の内容へ更新します。').includes('jargon'));
  assert.ok(!ruleIds('正式版とベータ版を並行で提供します。').includes('jargon'));
  assert.ok(!ruleIds('デスクトップ版とモバイル版に対応します。').includes('jargon'));
  assert.ok(ruleIds('保存形の変換を確認する。').includes('jargon'));
  assert.ok(ruleIds('負のコントロールで失敗を確認する。').includes('jargon'));
  assert.ok(ruleIds('設定を配備する。').includes('jargon'));
  assert.ok(ruleIds('コードの書き写しを消す。').includes('jargon'));
  assert.ok(ruleIds('登録表に追加する。').includes('jargon'));
  assert.ok(ruleIds('包括的なテストを書く。').includes('jargon'));
  assert.ok(ruleIds('追補チケットを作成する。').includes('jargon'));
  assert.ok(ruleIds('実装を壊す変異 73 件を検出する。').includes('jargon'));
  // 手法名の Mutation Test は対象外にする。
  assert.ok(!ruleIds('Mutation Test を 73 件追加する。').includes('jargon'));
  assert.deepEqual(lintText('「変異」は平易な語に置き換えます。'), []);
  assert.deepEqual(lintText('追加の対応チケットを作成する。'), []);
  assert.deepEqual(lintText('別途対応する課題として登録する。'), []);
  assert.deepEqual(lintText('「追補チケット」は使わない。'), []);
  assert.ok(ruleIds('直下流を即 skip しない。').includes('jargon'));
  assert.deepEqual(lintText('直接つながる次のステップを、その場でスキップしない。'), []);
  assert.deepEqual(lintText('「直下流」は使わない。'), []);
  // 「効」を含む別語を巻き込まない。
  assert.ok(!ruleIds('規約の効果を測る。').includes('jargon'));
  assert.ok(!ruleIds('設定を有効にする。').includes('jargon'));
  assert.ok(!ruleIds('処理を無効にする。').includes('jargon'));
  assert.ok(!ruleIds('効率を上げる。').includes('jargon'));
  // 禁止語を引用して説明する文は違反にしない。
  assert.ok(!ruleIds('「効く」は使わず「適用する」と書く。').includes('jargon'));
});

test('曖昧な数量詞を検出する', () => {
  assert.ok(ruleIds('多くのテストが失敗した。').includes('vague-quantifier'));
  assert.ok(!ruleIds('12 件のテストが失敗した。').includes('vague-quantifier'));
});

test('抽象的な警告を検出する', () => {
  assert.ok(ruleIds('このままだと保守性が下がる。').includes('vague-why'));
  assert.ok(!ruleIds('呼び出し元 3 箇所で型が合わなくなる。').includes('vague-why'));
});

test('規約にない項目は検出しない', () => {
  // 規約にない表記や語は、違反にしない。
  assert.deepEqual(lintText('対象は 3 件で、担当者は未定である。'), []);
});

test('全角の丸括弧を検出する', () => {
  assert.ok(ruleIds('対象は 3 件（未確認）である。').includes('fullwidth-paren'));
  assert.deepEqual(lintText('対象は 3 件 (未確認) である。'), []);
});

test('文中の長い括弧書きを検出する', () => {
  assert.ok(
    ruleIds('3 件は新しいインスタンス (AUTOSCALING による起動で立ち上げに約 8 秒から 9 秒ほどかかる状態) に当たりました。').includes(
      'long-paren',
    ),
  );
  assert.ok(
    ruleIds('注文登録の再送の改修（PR #123「決済の注文情報登録を、結果不明のエラー後に同じ注文で再送しない」）は確認待ちです。').includes(
      'long-paren',
    ),
  );
  assert.ok(!ruleIds('3 件は新しいインスタンス (起動待ち 8 秒) に当たりました。').includes('long-paren'));
  assert.ok(!ruleIds('「注文登録の再送の改修 (PR #123 で結果不明のエラー後に同じ注文で再送しないようにする変更)」を引用します。').includes('long-paren'));
  // Markdown リンクや URL は対象外にする。
  assert.ok(
    !ruleIds(
      `詳細は [公式ドキュメント](https://example.com/${'very-long-path-segment/'.repeat(4)}) を確認します。`,
    ).includes('long-paren'),
  );
});

test('矢印の走り書きと記号見出しを検出する', () => {
  assert.ok(ruleIds('課題の修正 → レビュー待ち → 判定を直す見込み').includes('arrow-note'));
  assert.ok(ruleIds('　→ 外部サービス側は回答済み。').includes('arrow-note'));
  assert.ok(ruleIds('ISSUE-123 → 担当者の再試行の結果待ち').includes('arrow-note'));
  assert.ok(ruleIds('foo.ts:10 ← 合成が無い').includes('arrow-note'));
  assert.ok(!ruleIds('A社→B社の注文キャンセルを確認します。').includes('arrow-note'));
  assert.ok(!ruleIds('デプロイ先は staging → production です。').includes('arrow-note'));
  assert.ok(!ruleIds('A社 → B社 の連携を確認します。').includes('arrow-note'));
  assert.ok(!ruleIds('A社 → B社の注文確認を進めます。').includes('arrow-note'));
  assert.ok(!ruleIds('staging → 本番環境へのデプロイを確認しました。').includes('arrow-note'));
  assert.ok(!ruleIds('状態は pending → running → done と遷移します。').includes('arrow-note'));
  assert.ok(ruleIds('■ 本番稼働までに解決が要る課題').includes('symbol-heading'));
  assert.ok(!ruleIds('## 本番稼働までに解決が要る課題').includes('symbol-heading'));
});

test('括弧付き 1 行羅列・長文箇条書き・識別子過多を検出する', () => {
  assert.ok(
    ruleIds('読み込みコストは jsdom (57 ms)、pubsub (28 ms)、Secret Manager (20 ms) が大きいです。').includes(
      'paren-list',
    ),
  );
  assert.ok(!ruleIds('対象は staging (検証) と prod (本番) です。').includes('paren-list'));
  assert.ok(
    !ruleIds('AWS (ECS) 上の DB (PostgreSQL) に接続し、CI (GitHub Actions) で検証します。').includes('paren-list'),
  );
  assert.ok(
    ruleIds('- 1 文目です。2 文目です。3 文目です。').includes('dense-bullet'),
  );
  assert.ok(
    ruleIds(['- 1 文目です。', '  2 文目です。', '  3 文目です。'].join('\n')).includes('dense-bullet'),
  );
  assert.ok(!ruleIds('- 1 文目です。2 文目です。').includes('dense-bullet'));
  assert.ok(!ruleIds('- 1 文目です。2 文目です。(補足)').includes('dense-bullet'));
  assert.ok(
    !ruleIds(['- 1 文目です。', '  2 文目です。'].join('\n')).includes('dense-bullet'),
  );
  assert.ok(
    ruleIds('変更対象は `a.ts`、`b.ts`、`c.ts`、`d.ts` の 4 ファイルです。').includes('id-overload'),
  );
  assert.ok(!ruleIds('変更対象は `a.ts`、`b.ts`、`c.ts` の 3 ファイルです。').includes('id-overload'));
  assert.ok(!ruleIds('変更対象は `a.ts` と `b.ts` の 2 ファイルです。').includes('id-overload'));
  assert.ok(
    !ruleIds('`echo 完了。` と `a.ts` と `b.ts` を確認します。`c.ts` と `d.ts` は次で確認します。').includes(
      'id-overload',
    ),
  );
});

test('4 項目以上のスラッシュ区切りを検出する', () => {
  assert.ok(ruleIds('結果は 1,743 / 1,674 / 232 / 14.7 です。').includes('slash-dump'));
  assert.ok(!ruleIds('対象は dev / staging / prod です。').includes('slash-dump'));
  assert.ok(!ruleIds('パスは apps/backend/src/auth/service.ts です。').includes('slash-dump'));
});

test('比喩の動詞を検出する', () => {
  assert.ok(ruleIds('失敗した処理を再試行に回す。').includes('jargon'));
  assert.ok(ruleIds('設定を実装に落とし込む。').includes('jargon'));
  assert.ok(ruleIds('関係者と仕様を擦り合わせる。').includes('jargon'));
  assert.ok(ruleIds('テストで整合性を担保する。').includes('jargon'));
  assert.ok(ruleIds('既存の認証に相乗りする。').includes('jargon'));
  assert.ok(ruleIds('自動検査のガードレールを置く。').includes('jargon'));
  assert.ok(ruleIds('仮の足場を組んでから移行する。').includes('jargon'));
  assert.ok(ruleIds('課題が浮き彫りになった。').includes('jargon'));
  assert.deepEqual(lintText('失敗した処理を再試行する。'), []);
  assert.deepEqual(lintText('下準備を終えてから移行する。'), []);
  assert.deepEqual(lintText('自動検査を追加する。'), []);
  assert.deepEqual(lintText('既存の認証を流用する。'), []);
  assert.deepEqual(lintText('課題が明らかになった。'), []);
});

test('冗長表現を検出する', () => {
  assert.ok(ruleIds('設定を変更することができます。').includes('verbose-phrase'));
  assert.ok(ruleIds('ビルドを実行し、テストを行う。').includes('verbose-phrase'));
  assert.ok(ruleIds('本番で検証を実施します。').includes('verbose-phrase'));
  assert.ok(ruleIds('結果はエラーとなっております。').includes('verbose-phrase'));
  assert.ok(ruleIds('ログイン先が違うということです。').includes('verbose-phrase'));
  assert.deepEqual(lintText('設定を変更できます。'), []);
  assert.deepEqual(lintText('本番で検証します。'), []);
  assert.deepEqual(lintText('結果はエラーです。'), []);
  assert.deepEqual(lintText('件数が 0 となりました。'), []);
  assert.deepEqual(lintText('「〜を行う」は使わない。'), []);
});

test('予告句を検出する', () => {
  assert.ok(ruleIds('確認結果は次のとおりです。').includes('signpost'));
  assert.ok(ruleIds('原因は以下の通りです:').includes('signpost'));
  assert.ok(ruleIds('詳細を以下で説明します。').includes('signpost'));
  assert.deepEqual(lintText('確認結果は 3 件とも成功でした。'), []);
  assert.deepEqual(lintText('次の手順で環境を初期化します。'), []);
  assert.deepEqual(lintText('「次のとおりです」は削る。'), []);
});

test('地の文のダッシュと装飾絵文字を検出する', () => {
  assert.ok(ruleIds('この設定は — 影響が大きいため — 後で変えます。').includes('em-dash'));
  assert.ok(!ruleIds('| 項目 | — |').includes('em-dash'));
  assert.ok(!ruleIds('- 備考: —').includes('em-dash'));
  assert.ok(!ruleIds('「—」を空欄の記号に使う。').includes('em-dash'));
  assert.ok(!ruleIds('ダッシュ (`—`) は使わない。').includes('em-dash'));
  assert.ok(ruleIds('🚀 デプロイを完了しました。').includes('decorative-emoji'));
  assert.ok(ruleIds('✅ テストは全件通りました。').includes('decorative-emoji'));
  assert.equal(lintText('⚠️ 注意が必要です。').filter((f) => f.rule === 'decorative-emoji').length, 1);
  assert.equal(lintText('🛠️ メンテナンス中です。').filter((f) => f.rule === 'decorative-emoji').length, 1);
  assert.ok(!ruleIds('ℹ️ 補足情報です。').includes('decorative-emoji'));
  assert.ok(!ruleIds('➡️ 次のページへ進みます。').includes('decorative-emoji'));
  assert.deepEqual(lintText('デプロイを完了しました。'), []);
});

test('漢字の連結を検出する', () => {
  assert.ok(ruleIds('認証情報取得処理実行時に落ちる。').includes('kanji-run'));
  assert.ok(!ruleIds('認証情報を取得する処理で落ちる。').includes('kanji-run'));
});

test('二重否定を検出する', () => {
  assert.ok(ruleIds('検証されていないわけではない。').includes('double-negative'));
  assert.ok(!ruleIds('検証済みである。').includes('double-negative'));
});

test('長い文を検出する', () => {
  const long = `${'この処理は入力を検証してから保存する'.repeat(8)}。`;
  assert.ok(ruleIds(long).includes('long-sentence'));
  assert.ok(!ruleIds('この処理は入力を検証してから保存する。').includes('long-sentence'));
  // URL・Markdown リンクの遷移先・HTML タグは長さから除く。
  assert.ok(
    !ruleIds(
      `公式のリファレンス (https://example.com/${'very-long-path-segment/'.repeat(6)}) を確認しました。`,
    ).includes('long-sentence'),
  );
  assert.ok(
    !ruleIds(
      `Closes [CLS-5293](https://linear.app/example/issue/CLS-5293/${'a'.repeat(120)}) で対応しました。`,
    ).includes('long-sentence'),
  );
  assert.ok(
    !ruleIds(
      `<a href="https://example.com/${'a'.repeat(120)}">検証結果のリンク</a>を確認しました。`,
    ).includes('long-sentence'),
  );
});

test('節をつなぐ読点が 1 文に 3 個以上あれば検出する', () => {
  assert.ok(
    ruleIds('理由は、既に稼働しており、開発環境が整っているため、導入の作業が最も少ない。').includes('comma-chain'),
  );
  // 2 個までは許す。
  assert.ok(!ruleIds('要件が実在する場合は、別キューに分け、専用のワーカーを割り当てる。').includes('comma-chain'));
  // 名詞を並べる読点は数えない。
  assert.ok(!ruleIds('メール、Slack、Web Push、テンプレート管理が同居する。').includes('comma-chain'));
  assert.ok(!ruleIds('ルーティングのバグ、リトライの重複、両系統の稼働に備える。').includes('comma-chain'));
  // 丸括弧の補足内の読点は数えない。
  assert.ok(
    !ruleIds(
      '本文には、初回だけ選んだ範囲 (全件なら 1970-01-01 から、日時なら選んだ日時から) で取り、2 回目以降は前回の開始日時から取ることを書きます。',
    ).includes('comma-chain'),
  );
  // 文が変われば数え直す。
  assert.ok(!ruleIds('理由は、2 つある。稼働実績があり、開発環境が整っている。').includes('comma-chain'));
});

test('句点の後に同じ行で文を続けると検出する', () => {
  assert.ok(ruleIds('一覧が空になります。原因は ID の変換です。').includes('one-sentence-per-line'));
  assert.ok(ruleIds('- 入力を検証します。検証後に保存します。').includes('one-sentence-per-line'));
  assert.ok(!ruleIds('一覧が空になります。\n原因は ID の変換です。').includes('one-sentence-per-line'));
  // 句点の後の閉じかっこと、引用やコードの中の句点は対象外にする。
  assert.ok(!ruleIds('(詳細は別紙に書きます。)').includes('one-sentence-per-line'));
  assert.ok(!ruleIds('「A です。B です。」と書きます。').includes('one-sentence-per-line'));
  assert.ok(!ruleIds('`echo 完了。終了` を実行します。').includes('one-sentence-per-line'));
  assert.ok(!ruleIds('| 一覧が空です。原因は変換です。 |').includes('one-sentence-per-line'));
});

test('one-sentence-per-line は投稿を止めない', () => {
  const { SKIP_RULES } = require('../hooks/pr-lint-lib');
  assert.ok(SKIP_RULES.has('one-sentence-per-line'));
});

test('並列する項目の文末の混在を検出する', () => {
  const mixed = ['- 入力を検証する', '- 保存する', '- 結果の通知'].join('\n');
  const allSentence = ['- 入力を検証する', '- 保存する', '- 結果を通知する'].join('\n');
  const allNoun = ['- 入力の検証', '- 保存', '- 結果の通知'].join('\n');
  assert.ok(ruleIds(mixed).includes('parallel-style'));
  assert.ok(!ruleIds(allSentence).includes('parallel-style'));
  assert.ok(!ruleIds(allNoun).includes('parallel-style'));
});

test('ラベル付きの属性リストは文末の混在を見ない', () => {
  const labelled = [
    '- **契機**: 障害の調査 (2026-09-10 発生)',
    '- **事実**: `catch` 節が `return null` だけを実行する。',
    '- **対応方針**: 例外を呼び出し元へ伝える。',
  ].join('\\n');
  assert.ok(!ruleIds(labelled).includes('parallel-style'));
});

test('2 項目だけの並びは文末の混在を見ない', () => {
  const twoItems = ['- 入力を検証する', '- 結果の通知'].join('\n');
  assert.ok(!ruleIds(twoItems).includes('parallel-style'));
});

test('句点で終わる項目と動詞で終わる項目は同じ文末止めとみなす', () => {
  const mixedButSame = ['- 入力を検証する。', '- 保存する', '- 結果を通知する。'].join('\n');
  assert.ok(!ruleIds(mixedButSame).includes('parallel-style'));
});

test('インデントが違う箇条書きは別の並びとして数える', () => {
  const nested = ['- 検証する', '  - 入力の形式', '  - 値の範囲', '  - 権限の確認', '- 保存する'].join('\n');
  assert.ok(!ruleIds(nested).includes('parallel-style'));
});

test('箇条書きの 3 階層目を検出する', () => {
  const deep = ['- 一階層', '  - 二階層', '    - 三階層'].join('\n');
  const shallow = ['- 一階層', '  - 二階層'].join('\n');
  const fourSpaceTwoLevel = ['- 一階層', '    - 二階層'].join('\n');
  const orderedTwoLevel = ['1. 一階層', '    - 二階層'].join('\n');
  const orderedThreeLevel = ['1. 一階層', '   - 二階層', '     - 三階層'].join('\n');
  assert.ok(ruleIds(deep).includes('list-depth'));
  assert.ok(!ruleIds(shallow).includes('list-depth'));
  assert.ok(!ruleIds(fourSpaceTwoLevel).includes('list-depth'));
  assert.ok(!ruleIds(orderedTwoLevel).includes('list-depth'));
  assert.ok(ruleIds(orderedThreeLevel).includes('list-depth'));
});

test('接続詞の連鎖を検出する', () => {
  const chained = ['また、A を直す。', 'なお、B も直す。', 'さらに、C も直す。'].join('\n');
  assert.ok(ruleIds(chained).includes('conjunction-chain'));
  const twice = ['また、A を直す。', 'なお、B も直す。'].join('\n');
  assert.ok(!ruleIds(twice).includes('conjunction-chain'));
});

test('要約の欠落を検出する', () => {
  const noBluf = ['# 調査結果', '', '## 背景', '', '調査した。'].join('\n');
  const withBluf = ['# 調査結果', '', '結論は 3 件の不整合である。', '', '## 背景'].join('\n');
  assert.ok(ruleIds(noBluf).includes('bluf-missing'));
  assert.ok(!ruleIds(withBluf).includes('bluf-missing'));
});

test('コードブロックの中は判定しない', () => {
  const text = ['```bash', '# 多くの場合はこれで足りる（例）', 'echo hi', '```'].join('\n');
  assert.deepEqual(lintText(text), []);
});

test('frontmatter の中は判定しない', () => {
  const text = ['---', 'description: 多くの場合に適用する（例）', '---', '', '本文。'].join('\n');
  assert.deepEqual(lintText(text), []);
});

test('HTML コメントの中は判定しない', () => {
  const single = '<!-- （任意）多くの場合はここに書く -->\n本文です。';
  const multi = ['<!--', '（任意）多くの場合はここに書く', '-->', '本文です。'].join('\n');
  assert.deepEqual(lintText(single), []);
  assert.deepEqual(lintText(multi), []);
});

test('引用された禁止語は著者の表現として数えない', () => {
  assert.deepEqual(lintText('「多くの」を使わず件数で書く。'), []);
  assert.deepEqual(lintText('`foo.ts:10 ←` のような走り書きをやめる。'), []);
});

test('表と引用行は判定しない', () => {
  assert.deepEqual(lintText('| 用語 | 多くの | 保守性が下がる |'), []);
  assert.deepEqual(lintText('> 多くの環境で再現する（未確認）'), []);
});

test('summarize は規則ごとの件数を返す', () => {
  const findings = lintText('多くの環境で再現する。かなり遅い。');
  const { total, byRule } = summarize(findings);
  assert.equal(total, findings.length);
  assert.equal(byRule['vague-quantifier'], 2);
});

test('太字の単独行を擬似見出しとして検出する', () => {
  assert.ok(ruleIds('**今の状態:**').includes('bold-heading'));
  assert.ok(ruleIds('**確かめられなかったこと**').includes('bold-heading'));
  assert.ok(ruleIds('**残っている確認**:').includes('bold-heading'));
  // 句点を含む強調結論文や通常の見出しは対象外にする。
  assert.ok(!ruleIds('**期待どおり動いたのは 6 件です。**').includes('bold-heading'));
  assert.ok(!ruleIds('## 今の状態').includes('bold-heading'));
  assert.ok(!ruleIds('**お願い:** 確認してください。').includes('bold-heading'));
});

test('全項目が太字ラベル付きの 3 項目以上の箇条書きを検出する', () => {
  const allColonOut = [
    '- **変更内容**: API の応答を直しました。',
    '- **確認したこと**: 単体テストが通りました。',
    '- **残っていること**: 本番反映を待っています。',
  ].join('\n');
  const allColonIn = [
    '- **変更内容:** API の応答を直しました。',
    '- **確認したこと:** 単体テストが通りました。',
    '- **残っていること:** 本番反映を待っています。',
  ].join('\n');
  const twoOnly = [
    '- **変更内容**: API の応答を直しました。',
    '- **確認したこと**: 単体テストが通りました。',
  ].join('\n');
  const partial = [
    '- **変更内容**: API の応答を直しました。',
    '- 単体テストが通りました。',
    '- 本番反映を待っています。',
  ].join('\n');
  assert.ok(ruleIds(allColonOut).includes('bold-label-list'));
  assert.ok(ruleIds(allColonIn).includes('bold-label-list'));
  assert.ok(!ruleIds(twoOnly).includes('bold-label-list'));
  assert.ok(!ruleIds(partial).includes('bold-label-list'));
});

test('表の 1 セルへの 3 文以上や長文の詰め込みを検出する', () => {
  const threeSentences = [
    '| 対象 | 結果 |',
    '|---|---|',
    '| 注文連携 | 確認済み。登録は正常。減らす編集だけ不具合あり |',
  ].join('\n');
  const longCell = [
    '| 区分 | PR |',
    '|---|---|',
    '| 確認済み | ' + 'あ'.repeat(105) + ' |',
  ].join('\n');
  const concise = [
    '| 対象 | 結果 |',
    '|---|---|',
    '| 注文連携 | 正常に反映しました。再送しても二重になりません |',
  ].join('\n');
  const linkRich = [
    '| 対象 | PR |',
    '|---|---|',
    '| 確認済み | [#8303](https://github.com/example/repo/pull/8303)、[#8304](https://github.com/example/repo/pull/8304) |',
  ].join('\n');
  const quotedCell = [
    '| 対象 | 結果 |',
    '|---|---|',
    '| エラー文言 | 「失敗しました。再試行してください。サポートへ連絡してください。」を表示 |',
  ].join('\n');
  assert.ok(ruleIds(threeSentences).includes('dense-table-cell'));
  assert.ok(ruleIds(longCell).includes('dense-table-cell'));
  assert.ok(!ruleIds(concise).includes('dense-table-cell'));
  assert.ok(!ruleIds(linkRich).includes('dense-table-cell'));
  assert.ok(!ruleIds(quotedCell).includes('dense-table-cell'));
});

test('スレッド運用や文章チェックの内輪語を検出する', () => {
  assert.ok(ruleIds('確認結果は親スレッドに報告しました。').includes('agent-jargon'));
  assert.ok(ruleIds('残りの確認は依頼元のスレッドで行います。').includes('agent-jargon'));
  assert.ok(ruleIds('自動の文章チェックが表現を指摘しました。').includes('agent-jargon'));
  assert.ok(!ruleIds('「親スレッド」という語は本文に出しません。').includes('agent-jargon'));
});

test('同じ文末の 3 連続と 1 段落 5 文以上の塊を検出する', () => {
  const sameEnding = [
    '一覧を確認します。',
    '設定を更新します。',
    '結果を報告します。',
  ].join('\n');
  const variedEnding = [
    '一覧を確認しました。',
    '設定を更新します。',
    '結果は問題ありません。',
  ].join('\n');
  const fiveSentences = [
    '1 文目です。',
    '2 文目を書きます。',
    '3 文目を確認しました。',
    '4 文目は未確認です。',
    '5 文目で対応します。',
  ].join('\n');
  const splitParagraphs = [
    '1 文目です。',
    '2 文目を書きます。',
    '3 文目を確認しました。',
    '',
    '4 文目は未確認です。',
    '5 文目で対応します。',
  ].join('\n');
  const mixedMashita = [
    '一覧を確認しました。',
    '値が 3 件に変わりました。',
    'テストが通りました。',
  ].join('\n');
  assert.ok(ruleIds(sameEnding).includes('same-ending-run'));
  assert.ok(ruleIds(mixedMashita).includes('same-ending-run'));
  assert.ok(!ruleIds(variedEnding).includes('same-ending-run'));
  assert.ok(ruleIds(fiveSentences).includes('long-paragraph'));
  assert.ok(!ruleIds(splitParagraphs).includes('long-paragraph'));
});

test('規約本体は自身のチェックを通る', () => {
  for (const rel of ['SKILL.md', 'rules/anchor.md', 'README.md']) {
    const text = fs.readFileSync(path.join(PLUGIN_ROOT, rel), 'utf8');
    const findings = lintText(text, rel);
    assert.deepEqual(
      findings.map((f) => `${f.file}:${f.line} ${f.rule}`),
      [],
      `${rel} が自身の規約に違反している`
    );
  }
});
