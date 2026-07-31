import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges Tailwind classes safely (later classes override earlier
 * conflicting ones, e.g. cn("p-4", condition && "p-6") resolves to p-6).
 * Used by every component in src/components — never string-concatenate
 * classNames directly.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
