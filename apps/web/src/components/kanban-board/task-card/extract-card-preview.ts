const MARKDOWN_IMAGE_RE = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const HTML_IMAGE_RE = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
const HTML_TAG_RE = /<[^>]+>/g;

export type CardPreview = {
  text: string;
  images: string[];
};

export function extractCardPreview(
  description: string | null | undefined,
  maxImages = 2,
): CardPreview {
  if (!description) return { text: "", images: [] };

  const images: string[] = [];
  const pushImage = (url: string) => {
    const trimmed = url.trim();
    if (
      !trimmed ||
      !/^(https?:\/\/|\/api\/)/i.test(trimmed) ||
      images.length >= maxImages ||
      images.includes(trimmed)
    ) {
      return;
    }
    images.push(trimmed);
  };

  for (const match of description.matchAll(MARKDOWN_IMAGE_RE)) {
    if (match[1]) pushImage(match[1]);
  }
  for (const match of description.matchAll(HTML_IMAGE_RE)) {
    if (match[1]) pushImage(match[1]);
  }

  const cleaned = description
    .replace(MARKDOWN_IMAGE_RE, "")
    .replace(HTML_IMAGE_RE, "")
    .replace(HTML_TAG_RE, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`~#>]+/g, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");

  return { text: cleaned, images };
}
