export type ClassValue = string | number | false | null | undefined | Record<string, unknown>;

/** Minimal classnames helper — avoids pulling an extra runtime dependency. */
export function cx(...values: ClassValue[]): string {
  let result = '';
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (!value) continue;
    if (typeof value === 'string' || typeof value === 'number') {
      result += result ? ` ${value}` : String(value);
    } else {
      for (const key in value) {
        if (value[key]) {
          result += result ? ` ${key}` : key;
        }
      }
    }
  }
  return result;
}
