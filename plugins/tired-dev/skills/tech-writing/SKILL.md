---
name: tech-writing
description: 疲れた読者が一読で理解し、迷わず次の行動を選べる日本語の技術文書を書くための規約です。You MUST invoke this skill BEFORE writing or editing any Japanese text longer than 3 sentences shared with humans (Linear issues/comments, GitHub PRs/reviews, design docs, README, reports, PM/stakeholder updates). 「推敲して」「校正して」「読みやすくして」「書き直して」「わかりやすくして」(proofread / rewrite / simplify in Japanese) などの依頼でも参照してください。リポジトリのテンプレートを優先し、各欄の説明に適用します。冒頭 2 行に結論と依頼を置き、読者の層に合わせて内輪語・括弧の割り込み・AI の作業メモを除き、事実と仮説と対応を分け、変更前後の値と検証手順・完了条件を添えます。短い返答、単文の確認質問、コード出力、エッセイには不要です。
---

# tech-writing (プラグイン入口)

規約の全文はプラグインルートの [`SKILL.md`](../../SKILL.md) にあります。
このファイルは Claude Code プラグインが `skills/` 配下を読むための入口です。
規約の本文をここへ複製しません。
frontmatter の `description` だけは例外で、スキル起動条件としてプラグインルートの `SKILL.md` と同一に保ちます。

直ちにプラグインルートの `SKILL.md` を開き、その規約に従って書いてください。

規約を繰り返し確認するための要約は [`rules/anchor.md`](../../rules/anchor.md) にあります。
フックが注入するのは要約だけです。判断に迷ったら規約の全文を確認してください。
