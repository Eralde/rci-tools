export class StringHelper {
  public static readCurrentText(value: unknown): string | null {
    return typeof value === 'string' && value.length > 0 ? value : null;
  }

  public static stringToNumberArray(
    str: string = '',
    separator: string = ',',
  ): number[] {
    return String(str)
      .split(separator)
      .filter((v) => !isNaN(parseInt(v, 10)))
      .map(Number);
  }

  /**
   * SFP port on certain devices is named 'SFP', so stringToNumberArray
   * is not suitable for splitting ports list
   */
  public static stringToPortsArray(
    str: unknown = '',
    separator: string = ',',
  ): string[] {
    // eslint-disable-next-line @typescript-eslint/no-base-to-string -- Port values can arrive with non-string runtime types.
    const value = String(str ?? '');

    return [...new Set(value.split(separator).filter(Boolean))];
  }
}
