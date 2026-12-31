# malanjp/skills

疲れた同僚が読み返さずに理解し、次の行動をすぐ決められる技術文書を書くためのスキル集です。
日本語の Issue・PR・レビュー指摘・調査報告を整える `tech-writing` と、開発を補助する 3 つの mod を収録しています。

新しい文書の作成にも、既存の原稿の推敲にも使えます。
文章の組み立て方は[規約](plugins/tired-dev/SKILL.md)で確認できます。

## 収録しているプラグイン

| プラグイン | 内容 | Claude Code での導入 |
|---|---|---|
| `tired-dev` | 日本語の技術文書を書くための規約とスキル | `/plugin install tired-dev@malanjp` |
| `dev-mods` | [PR と CI の状態](#pr-と-ci-の状態表示)と[開発サーバの一覧](#開発サーバの一覧表示)のパネル | `/plugin install dev-mods@malanjp` |
| `agent-timeline` | [セッションの目的、計画、定期レポート、子セッションの状況](#セッション進捗の表示)のパネル | `/plugin install agent-timeline@malanjp` |
| `pane-relay` | [ほかの mod のパネルを外部へ書き出す機能](#パネル内容の外部出力) | `/plugin install pane-relay@malanjp` |

どのプラグインも、先に `/plugin marketplace add malanjp/skills` でマーケットプレイスを追加してから導入してください。

## 環境別の導入方法

文章の規約はどの環境でも共通です。
ただし、規約を読み込ませる仕組みや PR の投稿前検査の有無は環境ごとに異なります。

| 環境 | 導入するもの | 利用できる機能 |
|---|---|---|
| Claude Code | `tired-dev` プラグイン | スキル、依頼に応じた規約の提示、PR と Linear の投稿前検査、読み手の検査、規約のレビュー、日本語での応答の維持 |
| OpenCode V2 | `tired-dev` のローカルプラグイン | スキルの登録、依頼に応じた規約の提示、PR の投稿前検査 |
| Cursor | `tired-dev-cursor` プラグイン | スキルと規約の要約 |

### Claude Code

Claude Code でマーケットプレイスとプラグインを追加します。

```text
/plugin marketplace add malanjp/skills
/plugin install tired-dev@malanjp
```

明示的に呼び出す場合は、`/tired-dev:tech-writing` に原稿や依頼を渡してください。
[スキルだけを導入する方法や環境変数の設定](plugins/tired-dev/README.md)も選べます。

### OpenCode V2

このリポジトリをローカルに置き、`plugins/tired-dev/opencode` の絶対パスを設定します。
プラグインはこのディレクトリの規約を直接読むため、クローンしたフォルダは消さずに残してください。

```bash
git clone https://github.com/malanjp/skills.git
cd skills
pwd
```

`~/.config/opencode/opencode.json` の `plugins` 配列にパスを追加します。
次の `/absolute/path/to/skills` は、`pwd` の出力に置き換えてください。
既存の設定やほかのプラグインはそのまま残します。

```json
{
  "plugins": ["/absolute/path/to/skills/plugins/tired-dev/opencode"]
}
```

V1 形式の設定を引き継ぎ、`plugin` (単数形) を使っている場合はその配列に追加してください。
設定後、OpenCode を再起動するか、次のコマンドを実行します。

```bash
opencode reload
opencode plugin list
```

一覧に `tired-dev` が表示されれば導入は完了です。
プラグイン側で `tech-writing` を登録するため、スキルファイルを手動でコピーする必要はありません。
Claude Code 版との違いや環境変数については、[tired-dev の README](plugins/tired-dev/README.md)に記載しています。

### Cursor

Cursor では `tired-dev-cursor` を追加します。

1. Dashboard の Plugins から Team Marketplaces を開きます。
2. Import from Repo に `https://github.com/malanjp/skills` を指定します。
3. `tired-dev-cursor` を追加します。

導入後は `/tech-writing` で呼び出せます。
Customize から追加する方法や Cloud Agents への配布手順は、[Cursor 版の README](plugins/tired-dev-cursor/README.md)を参照してください。

## 使い方

原稿と、読者にしてほしいことを添えて依頼します。

```text
この調査報告を、担当者が次の確認に着手できる形に推敲してください。
確認済みの事実と仮説を分け、判断に必要な根拠を近くに置いてください。

［原稿を貼る］
```

対象は、仕事で共有する技術文書です。
短いチャットの返答や、記事・エッセイには文書の形式を強制しません。

## PR と CI の状態表示

`dev-mods` の `pr-status` は、現在のブランチの PR、CI の結果、関連する GitHub Issue と Linear Issue をパネルに表示する mod です。
Claude Code のターミナルで次を実行して導入してください。

```text
/plugin marketplace add malanjp/skills
/plugin install dev-mods@malanjp
```

パネルは 10 秒ごとに `gh pr view` の結果で更新されるため、`gh` へのログインが必要です。
`/pr-status` を実行すると、パネルを開いてすぐに最新状態へ更新します。
`claude.ai Linear` の MCP サーバーが接続されている場合は、Linear Issue のタイトルと状態もあわせて表示します。

## 開発サーバの一覧表示

`dev-mods` の `dev-servers` は、Claude Code の Bash ツールから起動したプロセスのうち、TCP ポートで待ち受けているものを一覧表示する mod です。
各ポートは `http://localhost:<port>` へのリンクになり、ステータス行にも `dev :3000 :5173` のように表示されます。
一覧は 10 秒ごとに `ps` と `lsof` の結果で更新され、`/dev-servers` を実行するとすぐに更新されます。

MCP サーバーなど Bash ツール以外の子プロセスと、別のターミナルで起動したサーバは表示されません。
`nohup` や `setsid` で親プロセスから切り離したサーバも、親子関係をたどれないため対象外です。

## セッション進捗の表示

`agent-timeline` は、セッションの目的、計画の進捗、定期レポート、子セッションの状況をまとめて表示する mod です。
主に Claude デスクトップアプリの Code タブでの利用を想定しています。

```text
/plugin marketplace add malanjp/skills
/plugin install agent-timeline@malanjp
```

プロンプトの上の帯には、計画の進捗バー、経過時間、残り時間の目安、現在進めているステップが表示されます。
`/timeline` でパネルを開くと、目的、計画、直近の指示とまとめ、定期レポート、履歴、作成した PR、子セッションの一覧を確認できます。
スマホアプリや幅が 60 列未満の画面では、見出し 1 行に最小化した状態で開くため、「▸ 展開」「▾ 最小化」ボタンで切り替えてください。

指示に Linear や GitHub の Issue のリンクか ID (`ABC-123`、`owner/repo#123`) が含まれていると、パネルの「関連 Issue」に表示されます。

### 目的と定期レポートの生成

最初の指示をもとにモデルが目的を 1〜3 行にまとめ、その後の指示では書き換えません。
自分で変更したいときは `/timeline topic <文>` を実行してください。
`/timeline topic` だけを実行すると、それまでの指示から目的をまとめ直します。

定期レポートは、作業が続いている間 15 分・1 時間・4 時間ごとにモデルが生成します。
渡す情報は mod が記録した計画と履歴だけで、会話の中身は含めません。
15 分間にツールの呼び出しがなかった場合はスキップします。
`/timeline report` を実行すると、その場で 15 分レポートを 1 回作成できます。

目的とレポートは、まず macOS の `fm` コマンド (Apple Foundation Models) を使い端末内のモデルで生成します。
この場合は Claude のトークンを消費しません。
初回利用の前に、ターミナルで `sudo fm license` を実行して利用規約に同意してください。

`fm` がない環境や実行に失敗した場合は、haiku が代わりに生成します。
どちらのモデルを使ったかは、`/timeline report` の最終行で確認できます。

### 状態の保存とクリア

各セッションは自分の状態を `~/.claude/agent-board/<セッション ID>.json` に保存し、親セッションはこのフォルダから子セッションのカードを読みます。
`/clear` を実行すると新しいセッション ID のファイルに切り替わり、タイムラインも空の状態から始まります。
最終更新から 24 時間を過ぎたファイルは表示しません。

## パネル内容の外部出力

`pane-relay` は、ほかの mod がパネルに描いた内容をセッションごとに `~/.claude/pane-relay/<セッション ID>.json` へ書き出す mod です。
[agent-dashboard](https://github.com/malanjp/agent-dashboard) がこのファイルを読み、エージェントごとのパネルを表示します。
`pane-relay` 自身は何も描画せず、ほかの mod の表示も変えません。

```text
/plugin marketplace add malanjp/skills
/plugin install pane-relay@malanjp
```

書き出す対象は、Claude Code の画面に実際に表示されたパネルだけです。
ターミナルの幅が足りずパネルが出ていないセッションの分は保存しません。
出力ファイルには、パネルを開いた mod 名、パネルの ID と題名、描画内容 (`Box` や `Text` を入れ子にした JSON) が入ります。

ボタンの押下などの操作情報は JSON に含まれないため、外部からは操作できません。
また、描画内容の JSON が 512 KiB を超える場合は `null` に置き換えて書き出します。

`pane-relay` がパネルの内容を受け取るには、ほかの mod より先に読み込まれる必要があります。
Claude Code はユーザー設定 (`~/.claude/settings.json`) の `enabledPlugins` に書かれた順に mod を呼びますが、`/plugin install` は末尾に追加します。
そのため、次のように `pane-relay@malanjp` をほかの mod より上へ移動してください。

```json
"enabledPlugins": {
  "pane-relay@malanjp": true,
  "agent-timeline@malanjp": true
}
```

設定を変更したら `/reload-plugins` を実行するか、セッションを開き直してください。
Claude Code の仕様上、`prependPlugins` でも順番を変えられますが、Team と Enterprise プランではこの設定が無視されます。

## 開発・テスト

Node.js と pnpm を用意し、リポジトリルートで実行してください。

```bash
pnpm install
pnpm test
pnpm lint
```

ルートのコマンドで、全パッケージのテストと規約チェックが実行されます。
各 mod のテストと検査では `claude` コマンドを使います。
`tired-dev` のテストは GitHub 上での表示を確かめるため、`gh` の認証とネットワーク接続が必要です。
個別に確認したい場合は、対象の `plugins/` 配下へ移動して同じコマンドを実行してください。

文章の読みやすさは自動チェックだけでは判断できません。
出力した本文を読み返し、結論・根拠・確認方法を探して戻る箇所がないか確かめてください。
[規約あり・なしの比較評価の手順](plugins/tired-dev/README.md#規約ありなしの比較評価)も用意しています。

## ライセンス

MIT
