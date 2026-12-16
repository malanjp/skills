// 規約のうち、正規表現で決定論的に判定できる項目だけを規則として持つ。
//
// 受動態の判別、事実と仮説の分離、見出しの具体性、「なぜ問題か」がメカニズムで
// 書かれているかは、正規表現では偽陽性が多くなるため意図的に入れていない。
// それらは人のレビューか、生成物どうしの比較で見る。
//
// 規約 (SKILL.md) に書かれていない項目も置かない。
// かつて全角かっこの検出を置いていたが、規約に対応する規則がなく、
// 違反件数の 9 割をこの 1 項目が占めて、規約の効果を測れなくしていた。

// 本文行だけを見る規則が使う判定。コードブロックと表と引用は対象外にする。
const SKIP_LINE = /^(\s*\||\s*>|\s*```)/;

const QUOTED_RE = /[「『][^」』]*[」』]/g;
const PAREN_ITEM_SRC = '[^。、,\\n]{1,20}[(\\uff08][^()\\uff08\\uff09\\n]{2,}[)\\uff09]';
const PAREN_LIST_RE = new RegExp(`(?:${PAREN_ITEM_SRC}[、,]\\s*){2,}${PAREN_ITEM_SRC}`, 'g');

// 著者自身の表現だけを見るため、判定の前に次を取り除く。
//   インラインコード: `foo.ts` — 識別子を漢字連結や矢印として数えない
//   カギかっこ: 「多くの」 — 禁止語を引用して説明する文を違反にしない
function stripQuoted(line) {
  return line.replace(/`[^`]*`/g, ' ').replace(QUOTED_RE, ' ');
}

const KANJI = '\\u4e00-\\u9fff';

const rules = [
  {
    id: 'jargon',
    section: '2-3',
    message: '抽象的な比喩や英語直訳を使わず、平易な語で書く',
    // 語彙表 (規約 2-3) に挙げた語だけを見る。
    // 「効く」は動詞形だけを拾う。「効果」「効率」「有効」「無効」は別語である。
    // 「版」は version の訳として使う場合だけを拾う。「本番」「出版」「版権」などは別語である。
    // 「Cursor 版」のように製品名に続く「版」は提供形態を指すため対象外にする。
    // 「変異」は mutation の訳語で、手法名ではなく 1 件の変更を指すため拾う。
    // 手法名の Mutation Test、ミューテーションテストは対象外である。
    test: (line) =>
      matchAll(
        line,
        /正典|正本|写経|書き写し|追補チケット|直下流|バイト一致|ゲートなし|透過合成|変異|保存形|負のコントロール|配備|登録表|退避する|ラチェット|楔|包括的|堅牢|シームレス|ガードレール|足場|相乗り|浮き彫り|担保(?:する|し|さ|でき)|効か[せすなれ]|効[いきくけ]|落とし込|握(?!りつぶ)(?:る|り|って)|噛み合わ|擦り合わ|に回す|に回し|(?<![本出製活A-Za-z0-9 ])版(?![権画])/g,
      ),
  },
  {
    id: 'verbose-phrase',
    section: '2-3',
    message: '冗長な表現を簡潔な動詞や「〜です」に言い換える',
    // 「〜となります」は「件数が 0 となりました」のような状態変化の誤検出を避けるため、
    // 機械判定では「〜となっております」と「〜ということです」に絞る。
    test: (line) =>
      matchAll(
        line,
        /することができ(?:ます|る|た|ない|ません)|を行(?:う|い|っ|わ|え)|を実施(?:する|し|さ)|となっており(?:ます|ました)|ということ(?:です|になります)/g,
      ),
  },
  {
    id: 'signpost',
    section: '1-5',
    message: '「次のとおりです」「以下で説明します」などの予告句を削り、本文や表へ直接入る',
    test: (line) =>
      matchAll(
        line,
        /(?:次の|以下の)(?:(?:とおり|通り)(?:です|になります)?|ようになります)[。:：]|以下(?:で|に)(?:説明|まとめ|整理|記載)します。/g,
      ),
  },
  {
    id: 'em-dash',
    section: '2-4',
    message: 'ダッシュ (—) で文をつながず、句点や別の文に分ける',
    // 行末の空欄記号 (「- 値: —」など) は除外し、文中の接続だけを拾う。
    test: (line) => matchAll(line, /(?<![:：]\s)(?:—|――)(?!\s*$)/g),
  },
  {
    id: 'decorative-emoji',
    section: '2-4',
    message: '装飾目的の絵文字を使わず、文字だけで伝える',
    // U+FE0F を文字クラスの外に出し、対象外の絵文字への誤検出と 2 重検出を防ぐ。
    test: (line) => matchAll(line, /(?:[🚀💡🔥✨🎯📌🔍📝🎉👍👉⚡📊🔧✅]|[🛠⚠]\uFE0F?)/gu),
  },
  {
    id: 'vague-quantifier',
    section: '3-1',
    message: '曖昧な数量詞を使わず、件数や割合で書く',
    test: (line) => matchAll(line, /多くの|大幅に|かなり|さまざまな|様々な|いくつかの|ある程度/g),
  },
  {
    id: 'vague-why',
    section: '3-2',
    message: '抽象的な警告で止めず、どう壊れるかをメカニズムで書く',
    test: (line) => matchAll(line, /保守性が下がる|可読性が下がる|パフォーマンスに悪影響|品質が低下/g),
  },
  {
    id: 'kanji-run',
    section: '5-5',
    message: '漢字が 6 文字以上続く複合語を分解する (公式の項目名・固有名詞なら「」で囲む)',
    test: (line) => matchAll(line, new RegExp(`[${KANJI}]{6,}`, 'g')),
  },
  {
    id: 'no-chain',
    section: '5-5',
    // 規約の目安は「の」が 3 つ。並列の列挙も 3 つで引っかかるため、
    // 機械判定では 4 つ以上だけを違反とする。
    message: '「の」が 4 つ以上続く修飾を分解する',
    test: (line) => matchAll(line, /(?:[^\s、。]{1,8}の){4,}/g),
  },
  {
    id: 'back-reference',
    section: '5-3',
    message: '「上記」「前述」等を使わず、対象を再掲する',
    test: (line) => matchAll(line, /上記|下記|前述|後述|上述|先述|前掲/g),
  },
  {
    id: 'fullwidth-paren',
    section: '2-7',
    message: '全角の丸括弧を使わず、半角に置き換える',
    test: (line) => matchAll(line, /[（）]/g),
  },
  {
    id: 'long-paren',
    section: '2-7',
    message: '長い補足を括弧に詰め込まず、別の文に分ける',
    // URL や Markdown リンクの遷移先、外側の引用 (「...」) を除いたうえで、
    // 半角・全角どちらでも 35 文字以上の括弧書きを拾う。
    // 括弧の中にカギかっこ付きのチケットタイトル等を丸ごと埋め込む例も拾うため、
    // 括弧の内側の「...」は削らずに長さを測る。
    test: (_line, rawLine = _line) =>
      matchAll(stripUrlsAndTags(stripOuterQuotes(rawLine)), /[(\uff08][^()\uff08\uff09]{35,}[)\uff09]/g),
  },
  {
    id: 'slash-dump',
    section: '1-6',
    message: '4 項目以上の値をスラッシュで並べず、表にする',
    // ファイルパス (a/b/c/d) を巻き込まないよう、前後に空白のあるスラッシュ区切りだけを拾う。
    test: (line) => matchAll(stripUrlsAndTags(line), /[^\s/]+(?:\s+\/\s+[^\s/]+){3,}/g),
  },
  {
    id: 'double-negative',
    section: '5-7',
    message: '二重否定を肯定形に直す',
    test: (line) => matchAll(line, /ない(?:わけ|こと)ではない|なくはない|ないことはない|なくもない/g),
  },
  {
    id: 'long-sentence',
    section: '2-1',
    message: '1 文が長い。「。」で切って 1 文 1 メッセージにする',
    // 規約の目安は 1 文 50〜60 文字。その 2 倍を超えたものだけを違反とし、
    // 列挙を含む文が毎回引っかかるのを避ける。
    // URL、Markdown リンクの遷移先、HTML タグは規約 2-1 の例外として長さから除く。
    test: (line) => {
      const hits = [];
      for (const sentence of splitSentences(stripUrlsAndTags(line))) {
        if (sentence.trim().length > 120) hits.push(sentence.trim().slice(0, 24));
      }
      return hits;
    },
  },
  {
    id: 'comma-chain',
    section: '2-1',
    message: '節をつなぐ読点が 1 文に 3 個以上ある。文を分けるか、並列する項目を箇条書きにする',
    // 「稼働しており、」のように、ひらがなで終わる節の後の読点だけを数える。
    // 「メール、Slack、」のような名詞の列挙や、丸括弧の補足内の読点は数えない。
    test: (line) => {
      const hits = [];
      for (const sentence of splitSentences(line)) {
        const body = sentence.replace(/\([^()]*\)/g, '');
        const clauses = body.split('、').slice(0, -1).filter((seg) => /[ぁ-ゟ]$/.test(seg));
        if (clauses.length >= 3) hits.push(sentence.trim().slice(0, 24));
      }
      return hits;
    },
  },
  {
    id: 'one-sentence-per-line',
    section: '2-1',
    message: '句点の後に同じ行で文を続けない。改行して 1 行に 1 文を書く',
    // 句点の直後に閉じかっこだけが続く場合は、文の続きではないため対象外にする。
    test: (line) => matchAll(line, /。[\s)）]*[^\s)）]/g),
  },
  {
    id: 'arrow-note',
    section: '2-4',
    message: '矢印の走り書きや連鎖をやめ、完全な文にする',
    // ファイル名直後の矢印、行頭の矢印、長い節を含む矢印連鎖、
    // 右側が状態メモ (「〜待ち」「〜残り」など) で終わる矢印つなぎを拾う。
    // 「staging → production」「pending → running → done」のような短い方向・遷移表記は対象外にする。
    test: (line) => {
      const hits = matchAll(
        line,
        /[^\s`]+\.[a-z]{2,4}(?::\d+)?\s*[←→]|^\s*[←→]|[ \u3000][←→][ \u3000][^。\n]{2,}(?:待ち|残り|見込み|段階)\s*$/g,
      );
      if (hits.length > 0) return hits;
      const parts = line.split(/[←→]/);
      if (
        parts.length >= 3 &&
        parts.slice(1).some((p) => {
          const s = p.trim().replace(/。$/, '');
          return /[。、]/.test(s) || s.split(/\s+/)[0].length >= 10;
        })
      ) {
        return [line.trim().slice(0, 24)];
      }
      return [];
    },
  },
  {
    id: 'symbol-heading',
    section: '2-4',
    message: '「■」などの記号を見出しに使わず、Markdown の見出し (## や ###) を使う',
    test: (line) => matchAll(line, /^\s*[■□◆●▼]\s*\S+/g),
  },
  {
    id: 'bold-heading',
    section: '2-4',
    message: '太字の単独行を見出し代わりにせず、Markdown の見出し (## や ###) を使う',
    // 40 文字以下かつ句点を含まない太字の単独行だけを擬似見出しとして拾う。
    // 強調された 1 文の結論 (「**〜しました。**」) は対象外にする。
    test: (line) => {
      const t = line.trim();
      const m = t.match(/^\*\*([^*\n]{1,40})\*\*[:：]?$/);
      if (m && !m[1].includes('。')) return [t.slice(0, 24)];
      return [];
    },
  },
  {
    id: 'agent-jargon',
    section: '6-2',
    message: 'スレッド運用や文章チェックなど AI の実行都合を本文に残さない',
    test: (line) =>
      matchAll(
        line,
        /親スレッド|依頼元のスレッド|担当スレッド|別スレッド|このスレッド|自動の文章チェック|文章チェックのフック/g,
      ),
  },
  {
    id: 'paren-list',
    section: '1-6',
    message: '「名称 (補足)」を 3 件以上 1 行に並べず、表か箇条書きに分ける',
    test: (_line, rawLine = _line) =>
      matchAll(stripUrlsAndTags(stripOuterQuotes(rawLine)), PAREN_LIST_RE),
  },
  {
    id: 'id-overload',
    section: '2-5',
    message: '1 文に識別子を 4 個以上並べず、要約 1 文と箇条書き・表に分ける',
    // 規約の目安は 1 文に 2 個まで。3 個は許容し、4 個以上を違反にする。
    // 記号 1〜2 文字の説明 (`—`、`→`、`##` など) は識別子ではないため 3 文字以上だけを数える。
    // コード内の句点で文分割が壊れないよう、先にインラインコードをプレースホルダへ退避する。
    test: (_line, rawLine = _line) => {
      const codes = [];
      const masked = rawLine.replace(/`([^`\n]+)`/g, (m, inner) => {
        const idx = codes.length;
        codes.push(inner.length >= 3 ? m : '');
        return `\x00C${idx}\x00`;
      });
      const cleaned = stripQuotesKeepCode(masked);
      const hits = [];
      for (const sentence of splitSentences(cleaned)) {
        const found = [...sentence.matchAll(/\x00C(\d+)\x00/g)]
          .map((m) => codes[Number(m[1])])
          .filter(Boolean);
        if (found.length >= 4) hits.push(found.slice(0, 4).join(' ').slice(0, 24));
      }
      return hits;
    },
  },
];

// 文書全体を見る規則。行単位では判定できないものを置く。
const documentRules = [
  {
    id: 'parallel-style',
    section: '5-6',
    message: '並列する項目で体言止めと文末止めを混ぜない',
    test: (lines) => {
      const hits = [];
      for (const block of listBlocks(lines)) {
        // 2 項目だけの並びは偶然の混在が多いため、3 項目以上だけを見る。
        if (block.length < 3) continue;
        // ラベル付きの属性リストは並列の列挙ではないため、文末を揃える対象から外す。
        if (block.filter((item) => LABELLED.test(item.text)).length * 2 >= block.length) continue;
        const styles = new Set(block.map((item) => endingStyle(item.text)));
        styles.delete('unknown');
        if (styles.size > 1) {
          hits.push({ line: block[0].no, found: `${block.length} 項目で文末が揃っていない` });
        }
      }
      return hits;
    },
  },
  {
    id: 'list-depth',
    section: '1-8',
    message: '箇条書きのネストは 2 階層まで',
    // インデント幅の絶対値ではなく、直前の親リストからの階層数で判定する。
    // 4 スペース下げた 2 階層目や、番号付きリスト配下の 2 階層目を誤検出しない。
    test: (lines) => {
      const hits = [];
      const stack = [];
      for (const { text, no, inCode } of lines) {
        if (inCode || /^#{1,6} /.test(text) || !text.trim()) {
          stack.length = 0;
          continue;
        }
        const m = text.match(/^(\s*)(?:[-*+]|\d+\.) /);
        if (!m) {
          if (!/^\s+/.test(text)) stack.length = 0;
          continue;
        }
        const indent = m[1].replace(/\t/g, '  ').length;
        while (stack.length > 0 && stack[stack.length - 1] >= indent) {
          stack.pop();
        }
        stack.push(indent);
        if (stack.length >= 3) hits.push({ line: no, found: text.trim().slice(0, 24) });
      }
      return hits;
    },
  },
  {
    id: 'conjunction-chain',
    section: '5-8',
    message: '接続詞で 3 つ以上続けてつながない。見出しかテーブルに昇格させる',
    test: (lines) => {
      const hits = [];
      let run = 0;
      let start = null;
      for (const { text, no, inCode } of lines) {
        if (inCode || !text.trim()) continue;
        if (/^(?:また|なお|さらに|そして|加えて)[、。]/.test(text.trim())) {
          run += 1;
          if (run === 1) start = no;
          if (run >= 3) hits.push({ line: start, found: '接続詞が 3 回続く' });
        } else {
          run = 0;
        }
      }
      return hits;
    },
  },
  {
    id: 'dense-bullet',
    section: '1-8',
    message: '箇条書き 1 項目に 3 文以上詰め込まず、見出しと段落に分ける',
    // 単一行の 3 文詰め込みと、インデント継続行で折り返した 3 文以上の箇条書きをどちらも拾う。
    // 末尾の丸括弧補足 (例: 「2 文目です。(補足)」) は独立した文として数えない。
    test: (lines) => {
      const hits = [];
      let current = null;
      const flush = () => {
        if (!current) return;
        const body = stripQuoted(current.text).replace(/[(（][^()（）]*[)）]\s*$/, '');
        const sentences = splitSentences(body).filter((s) => s.trim().length > 0);
        if (sentences.length >= 3) {
          hits.push({ line: current.no, found: current.first.slice(0, 24) });
        }
        current = null;
      };
      for (const { text, no, inCode } of lines) {
        if (inCode || !text.trim() || /^#{1,6} /.test(text) || SKIP_LINE.test(text)) {
          flush();
          continue;
        }
        const m = text.match(/^(\s*)(?:[-*+])\s+(.+)$/);
        if (m) {
          flush();
          current = { no, indent: m[1].length, first: m[2].trim(), text: m[2].trim() };
          continue;
        }
        if (/^\s*\d+\.\s+/.test(text)) {
          flush();
          continue;
        }
        if (current) {
          const cont = text.match(/^(\s+)(\S.*)$/);
          if (cont && cont[1].length > current.indent) {
            current.text += ` ${cont[2].trim()}`;
            continue;
          }
          flush();
        }
      }
      flush();
      return hits;
    },
  },
  {
    id: 'bold-label-list',
    section: '2-4',
    message: '箇条書きの全項目に太字ラベルを並べず、普通の文か見出し・表に分ける',
    // 3 項目以上連続する箇条書きで、すべての項目が「**ラベル**:」または「**ラベル:**」で始まる並びを拾う。
    test: (lines) => {
      const hits = [];
      for (const block of listBlocks(lines)) {
        if (block.length < 3) continue;
        if (block.every((item) => LABELLED.test(item.text))) {
          hits.push({ line: block[0].no, found: `${block.length} 項目すべてが太字ラベル付き` });
        }
      }
      return hits;
    },
  },
  {
    id: 'dense-table-cell',
    section: '1-6',
    message: '表の 1 セルに長文や 3 文以上を詰め込まず、詳しい説明は本文へ分ける',
    // 区切り行 (|---|) の後に続くデータ行だけを見る。URL、リンク遷移先、インラインコードは長さから除く。
    test: (lines) => {
      const hits = [];
      let inTable = false;
      for (const { text, no, inCode } of lines) {
        if (inCode || !/^\s*\|/.test(text)) {
          inTable = false;
          continue;
        }
        if (/^\s*\|[\s\-:|]+\|\s*$/.test(text)) {
          inTable = true;
          continue;
        }
        if (!inTable) continue;
        const cells = text.trim().replace(/^\|/, '').replace(/\|$/, '').split('|');
        for (const raw of cells) {
          const visible = stripUrlsAndTags(raw).replace(/`[^`]*`/g, 'X').trim();
          const sentences = splitSentences(stripQuoted(visible)).filter((s) => s.trim().length > 0);
          if (sentences.length >= 3 || visible.length >= 100) {
            hits.push({ line: no, found: visible.slice(0, 24) });
            break;
          }
        }
      }
      return hits;
    },
  },
  {
    id: 'same-ending-run',
    section: '2-1',
    message: '同じ文末を 3 文以上続けず、言い回しを変える',
    // 同じ段落内で、同じ文末表現 (〜します、〜ました、〜です等) が 3 文連続した場合を拾う。
    test: (lines) => {
      const hits = [];
      for (const para of proseParagraphs(lines)) {
        const sentences = splitSentences(stripQuoted(para.text))
          .map((s) => s.trim())
          .filter(Boolean);
        let run = 1;
        let prev = null;
        for (let i = 0; i < sentences.length; i += 1) {
          const kind = sentenceEnding(sentences[i]);
          if (kind && kind === prev) {
            run += 1;
            if (run === 3) {
              hits.push({ line: para.start, found: `「〜${kind}」が 3 文連続` });
            }
          } else {
            run = 1;
            prev = kind;
          }
        }
      }
      return hits;
    },
  },
  {
    id: 'long-paragraph',
    section: '5-1',
    message: '1 段落に 5 文以上詰め込まず、主題の切れ目で空行を入れて分ける',
    // 規約の目安は 1 段落 2〜3 文。5 文以上を塊として検出する。
    test: (lines) => {
      const hits = [];
      for (const para of proseParagraphs(lines)) {
        const sentences = splitSentences(stripQuoted(para.text))
          .map((s) => s.trim())
          .filter(Boolean);
        if (sentences.length >= 5) {
          hits.push({ line: para.start, found: `1 段落に ${sentences.length} 文` });
        }
      }
      return hits;
    },
  },
  {
    id: 'bluf-missing',
    section: '1-1',
    message: '冒頭に結論を置く。H1 の直後 3 行以内に本文がない',
    test: (lines) => {
      const body = lines.filter((l) => !l.inCode);
      const h1 = body.findIndex((l) => /^# /.test(l.text));
      if (h1 === -1) return [];
      const after = body.slice(h1 + 1, h1 + 5).filter((l) => l.text.trim());
      if (after.length === 0) return [{ line: body[h1].no, found: '本文なし' }];
      const first = after[0].text.trim();
      if (/^#{2,}/.test(first)) return [{ line: after[0].no, found: first.slice(0, 24) }];
      return [];
    },
  },
];

function matchAll(line, re) {
  return (line.match(re) || []).map((s) => s.slice(0, 24));
}

// 「**事実**: 〜」や「**事実:** 〜」のように、ラベルと値を並べた項目を見分ける。
// 規約 1-3 が求める情報種別の分離はこの形になるため、文末の統一は求めない。
const LABELLED = /^\*\*[^*\n]+\*\*\s*[:：]|^\*\*[^*\n]+[:：]\*\*/;

// 同じインデント幅で続く箇条書きを 1 つの並びとして取り出す。
// 空行、見出し、コードブロックで区切る。子リストは別の並びとして扱う。
function listBlocks(lines) {
  const blocks = [];
  const open = new Map();
  const close = (indent) => {
    if (open.has(indent)) {
      blocks.push(open.get(indent));
      open.delete(indent);
    }
  };
  for (const { text, no, inCode } of lines) {
    if (inCode || /^#{1,6} /.test(text) || !text.trim()) {
      for (const indent of [...open.keys()]) close(indent);
      continue;
    }
    const m = text.match(/^(\s*)(?:[-*+]|\d+\.) (.+)$/);
    if (!m) continue;
    const indent = m[1].length;
    if (!open.has(indent)) open.set(indent, []);
    open.get(indent).push({ text: m[2].trim(), no });
  }
  for (const indent of [...open.keys()]) close(indent);
  return blocks;
}

// 項目の終わり方を、文末止めと体言止めの 2 つに分ける。
// 句点があるか、動詞や形容詞で終われば文末止め、名詞で終われば体言止めとする。
function endingStyle(text) {
  // 末尾のインラインコードは中身を見ずに 1 語として扱う。
  const body = text.replace(/`[^`]*`/g, 'X').replace(/\s+$/, '');
  if (/[。]$/.test(body)) return 'sentence';
  // 句点がない場合、動詞の終止形はウ段のかなで終わる。形容詞は「い」で終わる。
  if (/[うくぐすずつづぬふぶぷむる]$/.test(body)) return 'sentence';
  if (/(?:ない|よい|らしい|しい|だ|た)$/.test(body)) return 'sentence';
  // 助詞や読点で終わる行は、項目として完結していないので判定しない。
  if (/[:：|、はがをにでとも]$/.test(body)) return 'unknown';
  if (/[぀-ゟ]$/.test(body)) return 'unknown';
  return 'noun';
}

// 「。」で切る。ただしコード中のピリオドは対象外なので全角句点だけを見る。
function splitSentences(line) {
  return line.split('。');
}

// 連続する地の文の行を 1 つの段落として取り出す。
// 空行、見出し、箇条書き、表、引用、コードブロックで区切る。
function proseParagraphs(lines) {
  const paras = [];
  let current = null;
  const flush = () => {
    if (current) {
      paras.push(current);
      current = null;
    }
  };
  for (const { text, no, inCode } of lines) {
    if (
      inCode ||
      !text.trim() ||
      /^#{1,6}\s/.test(text) ||
      SKIP_LINE.test(text) ||
      /^\s*(?:[-*+]|\d+\.)\s/.test(text)
    ) {
      flush();
      continue;
    }
    if (!current) current = { start: no, text };
    else current.text += ` ${text}`;
  }
  flush();
  return paras;
}

const ENDING_PATTERNS = [
  /ていません$/,
  /ています$/,
  /ませんでした$/,
  /ました$/,
  /ません$/,
  /(?:します|なります|あります|できます|ください)$/,
  /でした$/,
  /です$/,
];

function sentenceEnding(sentence) {
  const s = sentence.replace(/[)）\s]+$/, '');
  if (!s) return null;
  for (const re of ENDING_PATTERNS) {
    const m = s.match(re);
    if (m) return m[0];
  }
  return null;
}

// 括弧の外側にある引用 (「...」や『...』) とインラインコードだけを省く。
// 括弧の内側にある「...」(チケットタイトルの埋め込みなど) はそのまま残す。
function stripOuterQuotes(line) {
  let out = '';
  let parenDepth = 0;
  let inQuote = null;
  let inCode = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inCode) {
      if (ch === '`') inCode = false;
      continue;
    }
    if (inQuote) {
      if ((inQuote === '「' && ch === '」') || (inQuote === '『' && ch === '』')) {
        inQuote = null;
        out += ' ';
      }
      continue;
    }
    if (ch === '`') {
      inCode = true;
      out += ' ';
      continue;
    }
    if (parenDepth === 0 && (ch === '「' || ch === '『')) {
      inQuote = ch;
      continue;
    }
    if (ch === '(' || ch === '（') parenDepth += 1;
    else if ((ch === ')' || ch === '）') && parenDepth > 0) parenDepth -= 1;
    out += ch;
  }
  return out;
}

// カギかっこ引用だけを取り除き、インラインコードは残す (id-overload 用)。
function stripQuotesKeepCode(line) {
  return line.replace(QUOTED_RE, ' ');
}

// URL、Markdown リンクの遷移先、HTML タグを取り除く。リンクの表示文字列は残す。
function stripUrlsAndTags(line) {
  return line
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/https?:\/\/\S+/g, '');
}

module.exports = { rules, documentRules, SKIP_LINE, stripQuoted };
