import type { RoleId } from "@/engine/types";

export function roleArtSrc(role: RoleId): string {
  return `/roles/${role}.png`;
}
