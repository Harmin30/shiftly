export type ThemeMode = "light" | "dark" | "system";

export interface NavItem {
  title: string;
  href: string;
  disabled?: boolean;
}
