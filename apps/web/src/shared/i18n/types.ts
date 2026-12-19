/** A message is a string with {placeholders}, or plural forms chosen with Intl.PluralRules by the `count` variable. */
export type PluralMessage = { one?: string; few?: string; many?: string; other: string };
export type Message = string | PluralMessage;

/** Same keys as the English namespace, every leaf a Message. */
export type Translation<T> = {
  -readonly [K in keyof T]: T[K] extends string ? Message : T[K] extends PluralMessage ? Message : Translation<T[K]>;
};
