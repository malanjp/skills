---
name: tech-writing
description: 疲れた読者が一読で理解し、迷わず次の行動を選べる日本語の技術文書を書くための規約です。You MUST invoke this skill BEFORE writing or editing any Japanese text longer than 3 sentences shared with humans (Linear issues/comments, GitHub PRs/reviews, design docs, README, reports, PM/stakeholder updates). 「推敲して」「校正して」「読みやすくして」「書き直して」「わかりやすくして」(proofread / rewrite / simplify in Japanese) などの依頼でも参照してください。リポジトリのテンプレートを優先し、各欄の説明に適用します。冒頭 2 行に結論と依頼を置き、読者の層に合わせて内輪語・括弧の割り込み・AI の作業メモを除き、事実と仮説と対応を分け、変更前後の値と検証手順・完了条件を添えます。短い返答、単文の確認質問、コード出力、エッセイには不要です。
---

# tech-writing (Cursor の入口)

このパッケージは Cursor 用の `tired-dev-cursor` です。
Claude Code 用の `tired-dev` とは別のパッケージです。

直ちにこのパッケージの [`SKILL.md`](../../SKILL.md) を開き、その規約に従って書いてください。
この本文は、リポジトリで管理する `tired-dev/SKILL.md` と同一に保ちます。

要約は [`rules/anchor.mdc`](../../rules/anchor.mdc) にあります。
チャット返答へ語彙と認知負荷の規則を適用する任意ルールは [`rules/chat.mdc`](../../rules/chat.mdc) にあります。
