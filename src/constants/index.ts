export interface TechBadge {
  name: string;
  category: "core" | "styling" | "ui" | "form" | "motion";
}

export const TECH_STACK_BADGES: readonly TechBadge[] = [
  { name: "Next.js (App Router)", category: "core" },
  { name: "React", category: "core" },
  { name: "TypeScript (Strict)", category: "core" },
  { name: "Tailwind CSS", category: "styling" },
  { name: "shadcn/ui", category: "ui" },
  { name: "Lucide React", category: "ui" },
  { name: "Framer Motion", category: "motion" },
  { name: "React Hook Form", category: "form" },
  { name: "Zod", category: "form" },
] as const;
