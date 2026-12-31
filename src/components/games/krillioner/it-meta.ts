/**
 * Head entries of the IT Edition's pages: title, description and the link preview's text. The link preview is
 * always English: the questions are written in English and the posts that share the link are aimed at an English
 * audience, while a crawler has no language cookie and would otherwise get the Russian text.
 *
 * @param text - Title and description in the page's language.
 * @param text.title - Title.
 * @param text.description - Description.
 * @param preview - Title and description of the link preview, in English.
 * @param preview.title - Title.
 * @param preview.description - Description.
 * @returns Meta entries.
 */
export function itMeta(
  text: { title: string; description: string },
  preview: { title: string; description: string },
): Array<
  { title: string } | { content: string; name: string } | { content: string; property: string }
> {
  return [
    { title: text.title },
    { content: text.description, name: "description" },
    { content: preview.title, property: "og:title" },
    { content: preview.description, property: "og:description" },
  ];
}
