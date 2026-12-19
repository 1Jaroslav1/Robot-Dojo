export * from "./config";
export * from "./types";
export { createT, getT, type TFunction, type Vars } from "./translate";
export { I18nProvider, useLocale, useT } from "./provider";
export { NAMESPACES, type Namespace } from "./registry";
export { chooseLocale, localeFromPath, stripLocale, withLocale, switchLocalePath, redirectScript, saveLocale } from "./detect";
