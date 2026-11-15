/** The code in an invite address, `/invite/{code}`, or null (#160). */
export function inviteCodeOf(path: string): string | null {
  const match = /^\/invite\/([^/?#]+)/.exec(path);
  return match ? decodeURIComponent(match[1]) : null;
}
