import type { ReactElement } from "react";

const STROKE = 1.6;

interface IconProps {
  size?: number;
}

function Icon({
  size = 22,
  children,
}: IconProps & { children: ReactElement | Array<ReactElement> }): ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/**
 * Back chevron.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconBack(props: IconProps): ReactElement {
  return (
    <Icon size={props.size ?? 18}>
      <path d="M15 5l-7 7 7 7" />
    </Icon>
  );
}

/**
 * Rules: a question mark in a circle.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconRules(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.5" />
      <path d="M12 17h.01" />
    </Icon>
  );
}

/**
 * Statistics: three bars.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconStats(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <path d="M5 20V11M12 20V5M19 20v-6" />
    </Icon>
  );
}

/**
 * Account: a person.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconAccount(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.200 1.900 7 5.500" />
    </Icon>
  );
}

/**
 * Table of the day: a trophy cup.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconTrophy(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4" />
      <path d="M12 13v4M8.5 20h7" />
    </Icon>
  );
}

/**
 * Archive: a calendar.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconCalendar(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
      <path d="M4 10h16M8.5 3.500v4M15.5 3.500v4" />
    </Icon>
  );
}

/**
 * Feedback: a bug.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconBug(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <rect x="8" y="7" width="8" height="13" rx="4" />
      <path d="M9.5 7.5a2.5 2.5 0 0 1 5 0" />
      <path d="M12 11v9M8 11H4M16 11h4M8 15.5H4.5M16 15.5h3.5M8.5 19l-3 2M15.5 19l3 2M9 5L7 3M15 5l2-2" />
    </Icon>
  );
}

/**
 * Light theme: a sun.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconSun(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
    </Icon>
  );
}

/**
 * Dark theme: a crescent moon.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconMoon(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
    </Icon>
  );
}

/**
 * Theme as in the system: a circle, half of it filled.
 *
 * @param props - Icon size.
 * @returns Decorative icon.
 */
export function IconThemeAuto(props: IconProps): ReactElement {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </Icon>
  );
}
