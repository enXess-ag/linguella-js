declare function paraglideLoader(source: string): string;
declare namespace paraglideLoader {
  /** Tags each Paraglide message with its key; undefined for other modules. */
  function tagParaglideMessages(code: string): string | undefined;
  /** Matches the paths of Paraglide's message files. */
  const PARAGLIDE_MESSAGE_FILE: RegExp;
}
export = paraglideLoader;
