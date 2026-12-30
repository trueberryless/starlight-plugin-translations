import { afterEach, describe, expect, test, vi } from "vitest";

const SOURCE = `export const Translations = {
  en: { title: "Title" },
  de: { title: "Titel" },
}`;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("getTrackedPlugins", () => {
  test("tracks every plugin", async () => {
    const plugins = await getPluginsWithResponse(() => new Response(SOURCE));

    expect(plugins.every((plugin) => plugin.isAvailable)).toBe(true);
  });

  test.each([
    ["is missing", () => new Response("", { status: 404 })],
    ["no longer exports translations", () => new Response("export {}")],
    [
      "has no default locale",
      () => new Response("export const Translations = { de: {} }"),
    ],
  ])(
    "marks a plugin whose translations file %s as unavailable",
    async (_, getBrokenResponse) => {
      vi.spyOn(console, "warn").mockImplementation(() => {});

      const [broken, ...others] = await getPluginsWithResponse((index) =>
        index === 0 ? getBrokenResponse() : new Response(SOURCE)
      );

      expect(broken).toMatchObject({
        isAvailable: false,
        keys: [],
        locales: [],
      });
      expect(others.every((plugin) => plugin.isAvailable)).toBe(true);
      expect(console.warn).toHaveBeenCalledOnce();
    }
  );

  test("throws for a failed request which may succeed later", async () => {
    await expect(
      getPluginsWithResponse(() => new Response("", { status: 503 }))
    ).rejects.toThrow("503");
  });
});

async function getPluginsWithResponse(
  getResponse: (index: number) => Response
) {
  let index = 0;
  vi.stubGlobal("fetch", async () => getResponse(index++));

  const { getTrackedPlugins } = await import("../../src/libs/tracker");

  return getTrackedPlugins();
}
