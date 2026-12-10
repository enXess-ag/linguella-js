// @ts-check
// CommonJS without a build step: webpack and Turbopack load loaders untranspiled,
// and Next 14's config requires this file directly.
'use strict';

/** Where Paraglide writes its messages: `messages/*.js` in its output folder. */
const PARAGLIDE_MESSAGE_FILE = /[\\/]messages[\\/][^\\/]+\.js(?:\?|$)/u;
/** Paraglide's message modules import its runtime; its locale files and the runtime itself don't. */
const PARAGLIDE_MESSAGES = /^import .* from ["']\.\.\/runtime\.js["']/mu;
/** A message's key: its export name, or the string Paraglide exports keys that aren't identifiers as. */
const PARAGLIDE_EXPORT =
  /^export const ([\w$]+) =|^export \{ ([\w$]+) as ("(?:[^"\\]|\\.)*") \}$/gmu;

/**
 * Tags each Paraglide message with its key, where `resolveId` reads it, so the
 * app never has to hand over all of `m`. The tags are side effects, so only
 * inline builds should run this: they keep every message in the bundle.
 * @param {string} code
 * @returns {string | undefined} the tagged code, or undefined for other modules
 */
function tagParaglideMessages(code) {
  if (!PARAGLIDE_MESSAGES.test(code)) return;
  const tags = Array.from(
    code.matchAll(PARAGLIDE_EXPORT),
    ([, name, local, key]) =>
      `Object.defineProperty(${name ?? local}, Symbol.for('linguella.message-id'), { value: ${key ?? JSON.stringify(name)} });`,
  );
  return tags.length > 0 ? `${code}\n${tags.join('\n')}\n` : undefined;
}

/**
 * The webpack and Turbopack loader.
 * @param {string} source
 * @returns {string}
 */
function paraglideLoader(source) {
  return tagParaglideMessages(source) ?? source;
}

module.exports = paraglideLoader;
module.exports.tagParaglideMessages = tagParaglideMessages;
module.exports.PARAGLIDE_MESSAGE_FILE = PARAGLIDE_MESSAGE_FILE;
