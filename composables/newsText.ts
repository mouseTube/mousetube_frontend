// The text of a news is plain text, where [words](https://…) makes a link inside a sentence.
// It is cut in pieces that Vue writes one by one: no HTML is ever read from the text.
export interface NewsPart {
  text: string;
  href?: string;
}

// http and https only; one level of parentheses in the address, as in some DOIs
const LINK = /\[([^[\]]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/g;

export function newsParts(text: string): NewsPart[] {
  const pieces = text.split(LINK); // before, words, address, after, words, address...
  const parts: NewsPart[] = [];
  for (let i = 0; i < pieces.length; i += 3) {
    if (pieces[i]) parts.push({ text: pieces[i]! });
    if (i + 2 < pieces.length) parts.push({ text: pieces[i + 1]!, href: pieces[i + 2] });
  }
  return parts;
}

// the text without its links, for the short previews
export const plainNewsText = (text: string) =>
  newsParts(text)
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
