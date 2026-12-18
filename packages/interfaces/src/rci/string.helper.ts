import * as _ from 'lodash-es';

export class StringHelper {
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
    str: string = '',
    separator: string = ',',
  ): string[] {
    return _
      .chain(str)
      .split(separator)
      .filter()
      .uniq()
      .value();
  }
}
