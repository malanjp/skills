# malanjp/skills 脅威モデル

公開マーケットプレイス (`.claude-plugin/marketplace.json`、`.cursor-plugin/marketplace.json`) で配布する、開発者の手元で動くエージェント用プラグイン群の脅威モデルです。
専用のサーバ、アカウント、インフラはありません。
コードは導入した開発者の権限で動作し、シェルや `gh` / Linear の認証情報、ホームディレクトリ、ターミナルへアクセスできます。

## 1. 信頼境界

本プラグイン群では、次の 4 つの信頼境界を想定しています。

- プラグインのコードと、外部の人が書ける文字列の境界。
  対象は PR のタイトル・本文、CI のチェック名、Issue、Linear のデータです。
- プラグインのコードと、作業中のリポジトリ (cwd、`git` の設定、`--body-file`) の境界。
- 開発者自身と、同じマシンを使う別のローカルユーザー (`~/.claude` 配下) の境界。
- フックと、子プロセスとして呼ぶ `claude -p` や `$.model.complete` の境界。
  プロンプトインジェクションで出力を操られる可能性があります。

## 2. コンポーネント

| 名前 | 対象のコード | 役割 |
|---|---|---|
| `tired-dev` hooks | `plugins/tired-dev/hooks/`、`plugins/tired-dev/tools/` | Claude Code のフック。PR 作成・更新コマンドの解析、`gh`/`git` 呼び出し、子 `claude -p` の起動、`~/.claude` への状態保存を担当します。 |
| `tired-dev` opencode | `plugins/tired-dev/opencode/` | OpenCode V2 プラグイン。シェル実行前の PR 検査とプロンプトへの規約注入を行います。 |
| `tired-dev` rules | `plugins/tired-dev/SKILL.md`、`rules/`、`skills/`、`plugins/tired-dev-cursor/` | エージェントに読み込ませる規約とスキル (Cursor 版を含む)。 |
| `dev-mods` pr-status | `plugins/dev-mods/hooks/register.tsx`、`parse.ts`、`views.tsx` | `gh pr view` と Linear MCP の結果をパネルに描画します。 |
| `dev-mods` dev-servers | `plugins/dev-mods/hooks/servers.ts` | `ps` と `lsof` で待ち受けプロセスを列挙して表示します。 |
| `agent-timeline` | `plugins/agent-timeline/hooks/` | セッションの状態を `~/.claude/agent-board/*.json` に保存し、子セッションのカードを読みます。目的とレポートは `fm respond` で生成し、失敗時は haiku で代替します。 |
| marketplace | `.claude-plugin/`、`.cursor-plugin/`、各 `plugin.json` | 配布マニフェストとフックの登録定義です。 |

## 3. 入口と入力元

- Bash ツールに渡るコマンド文字列はエージェントが生成します。
  リポジトリやプロンプトの内容の影響を受け、`tired-dev` のフックと OpenCode プラグインに渡ります。
- `gh pr view` が返す JSON は、PR の作者や CI の設定を変更できる人が影響を与えられます。
  `dev-mods` の `pr-status` が受け取ります。
- Linear MCP の `get_issue` の結果は `dev-mods` の `pr-status` に渡ります。
- `~/.claude/agent-board/` と `~/.claude/.tired-dev-*` 配下のファイルを、各フックと `agent-timeline` が読みます。
- 子プロセスの `claude`、haiku、`fm` の出力は、フックの拒否判定やパネル表示に使われます。
- 作業中のリポジトリの内容 (`git` の設定や `--body-file` のパス) も入力元になります。

## 4. 守るべき資産

- 開発者のマシン上で任意のコードを実行されないこと (最重要)。
- `gh`、Linear、Claude の認証情報と環境変数。
- 開発者のローカルファイル (意図しない書き込みと情報漏えい)。
- ターミナル表示の完全性 (制御文字や偽リンクの混入防止)。
- フック判定の完全性。
  検査の迂回や誤った拒否は、ほかの資産より影響が小さいと評価しています。

## 5. 重視する攻撃者

公開マーケットプレイスから誰でも導入できる前提のもと、次の 4 つをすべて重視する対象としています。

- PR、Issue、CI、Linear に細工した文字列を書ける外部の人。
- 細工したリポジトリを開発者に開かせる人。
- 同じマシンを利用する別のローカルユーザー。
- 子プロセスの `claude` の出力を操るプロンプトインジェクション。

## 6. 既存の対策

- `parse.ts` の `clean()` で、PR タイトル、チェック名、Linear のデータから制御文字を取り除きます。
- `pr-command.js` は変数展開やコマンド置換を含む値を評価せず、シェルを実行しません。
- `change-lib.js` は `spawnSync` に引数配列を渡し、シェルを経由させません。
- `model-lib.js` は作業ディレクトリに `tmpdir` を使い、ツール・MCP・設定ソースを無効化した状態で子 `claude` を起動します。
- 検査が失敗しても投稿は止めない設計 (fail-open) です。

## 7. 対象外・許容するリスク

次の開発用ディレクトリ・ファイルは脅威モデルの対象外です。

- `eval/`
- `test/`
- `tests/`
- `test-fixtures/`
- `*.test.*`

## 8. 未確定事項

- `agent-timeline` のカードの `parentId` が、ほかのユーザーも書き込めるディレクトリから読まれないか。
  ディレクトリの権限は未確認です。
- `gh pr edit` の位置引数や `--repo` に `-` で始まる値が渡ったとき、`gh` がそれをオプションとして解釈しないか。
