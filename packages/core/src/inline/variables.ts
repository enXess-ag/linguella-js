import { isRecord } from '../guards';

const escape = (text: string) =>
  text.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** Filling and finding variables written as `<prefix>name<suffix>`, e.g. `{{name}}`. */
export function delimited(
  prefix: string,
  suffix: string,
): {
  interpolate: (template: string, inputs: unknown) => string;
  variablesIn: (text: string) => Set<string>;
} {
  const variable = new RegExp(
    `${escape(prefix)}\\s*(\\w+)\\s*${escape(suffix)}`,
    'gu',
  );
  return {
    interpolate(template, inputs) {
      const values = isRecord(inputs) ? inputs : {};
      return template.replaceAll(variable, (match, name: string) =>
        Object.hasOwn(values, name) ? String(values[name]) : match,
      );
    },
    variablesIn: (text) =>
      // The pattern has one required group, so `name` is always set.
      new Set(Array.from(text.matchAll(variable), ([, name = '']) => name)),
  };
}

export const { interpolate, variablesIn } = delimited('{', '}');

/** The variables a message was called with, as `{name}` placeholders. */
export function placeholders(inputs: unknown): Record<string, string> {
  return Object.fromEntries(
    Object.keys(isRecord(inputs) ? inputs : {}).map((name) => [
      name,
      `{${name}}`,
    ]),
  );
}
