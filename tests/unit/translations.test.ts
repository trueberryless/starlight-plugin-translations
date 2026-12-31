import { describe, expect, test } from "vitest";

import { parseTranslations } from "../../src/libs/translations";

describe("parseTranslations", () => {
  test("returns the keys of each locale with the line defining them", () => {
    const source = `export const Translations = {
  en: {
    "plugin.title": "Title",
    plugin: "Plugin",
  },
  "zh-CN": {
    "plugin.title": "标题",
  },
}`;

    expect(parseTranslations(source, "translations.ts")).toEqual(
      new Map([
        [
          "en",
          new Map([
            ["plugin.title", 3],
            ["plugin", 4],
          ]),
        ],
        ["zh-CN", new Map([["plugin.title", 7]])],
      ])
    );
  });

  test("merges plural suffixes into the line of the first one", () => {
    const source = `export const translations = {
  en: {
    count_one: "1 item",
    count_other: "{{count}} items",
  },
}`;

    expect(parseTranslations(source, "translations.ts").get("en")).toEqual(
      new Map([["count", 3]])
    );
  });

  test("unwraps TypeScript expressions", () => {
    const source = `export const Translations = ({
  en: { title: "Title" } as const,
} satisfies Record<string, object>)`;

    expect(parseTranslations(source, "translations.ts").get("en")).toEqual(
      new Map([["title", 2]])
    );
  });

  test("skips spreads and values which are not objects", () => {
    const source = `export const Translations = {
  ...shared,
  de: german,
  en: { ...common, title: "Title" },
}`;

    expect(parseTranslations(source, "translations.ts")).toEqual(
      new Map([["en", new Map([["title", 4]])]])
    );
  });

  test("throws for a file which can not be parsed", () => {
    expect(() =>
      parseTranslations("export const Translations = {", "translations.ts")
    ).toThrow("Failed to parse `translations.ts`");
  });

  test("throws for a file without an exported translations object", () => {
    expect(() =>
      parseTranslations("const Translations = {}", "translations.ts")
    ).toThrow(
      "Could not find an exported `Translations` or `translations` object in `translations.ts`."
    );
  });
});
