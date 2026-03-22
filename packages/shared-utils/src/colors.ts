/**
 * Safe color opacity helper
 * Works with hex colors (#RRGGBB or #RGB), returns rgba()
 */
export function withOpacity(hex: string, opacity: number): string {
  const sanitized = hex.replace("#", "");
  const r =
    sanitized.length === 3
      ? parseInt(sanitized[0]! + sanitized[0]!, 16)
      : parseInt(sanitized.slice(0, 2), 16);
  const g =
    sanitized.length === 3
      ? parseInt(sanitized[1]! + sanitized[1]!, 16)
      : parseInt(sanitized.slice(2, 4), 16);
  const b =
    sanitized.length === 3
      ? parseInt(sanitized[2]! + sanitized[2]!, 16)
      : parseInt(sanitized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
