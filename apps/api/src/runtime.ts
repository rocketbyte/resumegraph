/**
 * A local dev runtime: the memory store or the dev identity resolver. Never
 * true in a deployed runtime — `deployedMisconfiguration` refuses both there.
 */
export function isDevRuntime(): boolean {
  return (
    process.env['CVGS_STORE'] === 'memory' || process.env['CVGS_AUTH'] === 'dev'
  );
}

/** In dev, an error's message, to aid debugging; elsewhere nothing. */
export function devDetail(err: unknown): string | undefined {
  if (!isDevRuntime()) return undefined;
  return err instanceof Error ? err.message : String(err);
}
