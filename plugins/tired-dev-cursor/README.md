# tired-dev-cursor

Cursor で日本語の技術文書を作成・推敲するためのプラグインです。
収録スキル `tech-writing` を使い、結論から根拠、次の行動へと無理なく読める文章に整えます。
規約は読みやすさのための手段であり、規則に合わせると文が不自然になる場合は自然な日本語を優先します。

## 導入と使い方

1. Dashboard の Plugins から Team Marketplaces を開きます。
2. Add Marketplace の Import from Repo に `https://github.com/malanjp/skills` を指定します。
3. `tired-dev-cursor` を追加します。

導入後は `/tech-writing` を呼び出し、原稿と読者への依頼内容を渡してください。
Cloud Agents に常時配布する場合は、配布設定を Required にします。
Customize から追加するときは、From GitHub Repository に同じ URL を指定してください。

## 収録内容

規約の全文は、このパッケージの [`SKILL.md`](SKILL.md) にあります。
Issue、PR、レビュー指摘、調査報告、技術提案の作成・推敲に利用できます。

- [`rules/anchor.mdc`](rules/anchor.mdc): 共有する技術文書向けの要約です。
- [`rules/chat.mdc`](rules/chat.mdc): チャットにも語彙・認知負荷・自然さの規則を適用したい場合に参照する任意ルールです。

どちらのルールも `alwaysApply` は `false` です。
なお、Cursor 版には Claude Code 版のフックは含まれません。
シェルでの PR 投稿の検査や、応答を日本語に保つ Stop フックは動作しません。

## 開発・同期

規約の管理元は [`tired-dev/SKILL.md`](../tired-dev/SKILL.md) です。
単独で導入しても読めるよう、このパッケージにも同じ本文を収録しています。
本文と要約が一致しているかはテストで確認できます。

Node.js と pnpm を用意し、`plugins/tired-dev-cursor` で実行してください。

```bash
pnpm test
pnpm lint
```

## ライセンス

MIT
