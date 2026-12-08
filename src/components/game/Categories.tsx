import type { ReactElement } from "react";

/**
 * The Wikipedia categories of an article as a list read line by line (they are clues, not buttons).
 * Every category is always shown.
 *
 * @param props - Category names.
 * @returns The list with its count.
 */
export function Categories(props: { items: ReadonlyArray<string> }): ReactElement {
  const { items } = props;
  return (
    <div className="kr-cats">
      <p className="pb-caption pb-muted">Категорий: {items.length}</p>
      <ul className="kr-cats__list" aria-label="Категории статьи">
        {items.map((item) => (
          <li key={item} className="kr-cats__item">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
