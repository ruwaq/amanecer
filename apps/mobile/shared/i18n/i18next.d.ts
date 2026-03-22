import "i18next";

// Disable strict type-safe keys to allow dynamic key access patterns
// such as t(option.labelKey) where labelKey is a string variable.
// This is the pragmatic approach for codebases that use dynamic keys.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    allowObjectInHTMLChildren: true;
  }
}
