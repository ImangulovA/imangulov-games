/**
 * Head entries of the IT Edition's pages: title, description and the link preview's text.
 *
 * @param text - Title and description in the page's language.
 * @param text.title - Title.
 * @param text.description - Description.
 * @returns Meta entries.
 */
export function itMeta(text: {
  title: string;
  description: string;
}): Array<
  { title: string } | { content: string; name: string } | { content: string; property: string }
> {
  return [
    { title: text.title },
    { content: text.description, name: "description" },
    { content: text.title, property: "og:title" },
    { content: text.description, property: "og:description" },
  ];
}
