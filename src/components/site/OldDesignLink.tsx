import { useRouterState } from "@tanstack/react-router";
import type { ReactElement } from "react";

import { oldDesignHref } from "@/lib/old-design";

export function OldDesignLink(): ReactElement {
  const location = useRouterState({ select: (state) => state.location });
  return (
    <a className="kr-old-design" href={oldDesignHref(location.pathname, location.searchStr)}>
      Вернуться к старому дизайну
    </a>
  );
}
