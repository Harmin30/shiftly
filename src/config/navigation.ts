import type { LucideIcon } from "lucide-react";
import {
  Home,
  CalendarDays,
  Activity,
  Palmtree,
  User,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  disabled?: boolean;
  hidden?: boolean;
  external?: boolean;
  roles?: string[];
  permission?: string;
  children?: NavItem[];
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

export const navigationConfig: NavGroup[] = [
  {
    id: "main",
    title: "Menu",
    items: [
      {
        id: "home",
        label: "Home",
        href: "/home",
        icon: Home,
      },
      {
        id: "calendar",
        label: "Calendar",
        href: "/calendar",
        icon: CalendarDays,
      },
      {
        id: "activity",
        label: "Activity",
        href: "/activity",
        icon: Activity,
      },
      {
        id: "leave",
        label: "Leave",
        href: "/leave",
        icon: Palmtree,
      },
      {
        id: "profile",
        label: "Profile",
        href: "/profile",
        icon: User,
      },
    ],
  },
];
