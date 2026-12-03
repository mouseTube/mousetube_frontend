// The text of a news is plain text with a few marks: **bold**, *italic*, __underline__,
// ~~strikethrough~~, ^superscript^, ~subscript~ and [words](https://…); a line that starts with
// "- " is in a list, with "## " it is a subheading. It is cut in pieces that Vue writes one by one:
// no HTML is ever read from the text.
export interface NewsPart {
  text: string;
  href?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  sup?: boolean;
  sub?: boolean;
}

export type NewsBlock =
  { type: 'text' | 'heading'; text: string } | { type: 'list'; items: string[] };

// One pattern per mark, in this order. A mark touches its words: "5 * 3" stays as it is written.
// Superscript and subscript hold no space nor "/", so that "~5 to ~10" and "/~name/" stay too.
const MARK = new RegExp(
  [
    // http and https only; one level of parentheses in the address, as in some DOIs
    /\[([^[\]]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/,
    /\*\*(?=\S)([^\n]*?[^\s])\*\*(?!\*)/,
    /\*(?=[^\s*])([^*\n]*[^\s*])\*/,
    /(?<!\w)__(?=\S)([^\n]*?[^\s])__(?!\w)/,
    /~~(?=\S)([^\n]*?[^\s])~~/,
    /\^([^\s^/]+)\^/,
    /~([^\s~/]+)~/,
  ]
    .map((pattern) => pattern.source)
    .join('|')
);

// the marks may be inside one another: a piece keeps what is around it
export function newsParts(text: string, around: Omit<NewsPart, 'text'> = {}): NewsPart[] {
  const found = MARK.exec(text);
  if (!found) return text ? [{ ...around, text }] : [];
  const [whole, words, href, bold, italic, underline, strike, sup, sub] = found;
  const [inner, mark] = href
    ? [words, { href }]
    : bold
      ? [bold, { bold: true }]
      : italic
        ? [italic, { italic: true }]
        : underline
          ? [underline, { underline: true }]
          : strike
            ? [strike, { strike: true }]
            : sup
              ? [sup, { sup: true }]
              : [sub, { sub: true }];
  return [
    ...newsParts(text.slice(0, found.index), around),
    ...newsParts(inner!, { ...around, ...mark }),
    ...newsParts(text.slice(found.index + whole.length), around),
  ];
}

// the lists and subheadings, and the text between them with its line breaks
export function newsBlocks(text: string): NewsBlock[] {
  const blocks: NewsBlock[] = [];
  for (const line of text.split(/\r?\n/)) {
    const last = blocks[blocks.length - 1];
    if (line.startsWith('- ')) {
      if (last?.type === 'list') last.items.push(line.slice(2));
      else blocks.push({ type: 'list', items: [line.slice(2)] });
    } else if (line.startsWith('## ')) blocks.push({ type: 'heading', text: line.slice(3) });
    else if (last?.type === 'text') last.text += `\n${line}`;
    else blocks.push({ type: 'text', text: line });
  }
  // the blocks have their own margins: the empty lines at their edges would add to them
  return blocks.flatMap((block) => {
    if (block.type !== 'text') return [block];
    const trimmed = block.text.replace(/^\n+|\n+$/g, '');
    return trimmed ? [{ ...block, text: trimmed }] : [];
  });
}

// the text without its marks, for the short previews
export const plainNewsText = (text: string) =>
  newsParts(text.replace(/^(- |## )/gm, ''))
    .map((part) => part.text)
    .join('');

// "sciencedirect.com": where an external link leads
export function siteOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
