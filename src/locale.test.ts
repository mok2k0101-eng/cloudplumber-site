import { describe, expect, it } from "vitest";
import { resolveLocale } from "./locale";

describe("resolveLocale", () => {
  it("defaults to Chinese for a Chinese browser", () => {
    for (const b of [["zh-TW"], ["zh-Hant"], ["zh-Hant-TW"], ["zh"], ["zh-CN"]]) expect(resolveLocale({ browser: b })).toBe("zh-TW");
  });
  it("defaults to Chinese when Chinese is listed after English", () => {
    expect(resolveLocale({ browser: ["en-US", "en", "zh-TW"] })).toBe("zh-TW");
  });
  it("defaults to English otherwise", () => {
    for (const b of [["en-US"], ["ja"], ["fr", "de"], []]) expect(resolveLocale({ browser: b })).toBe("en");
  });
  it("a saved choice beats the browser", () => {
    expect(resolveLocale({ saved: "en", browser: ["zh-TW"] })).toBe("en");
    expect(resolveLocale({ saved: "zh-TW", browser: ["en-US"] })).toBe("zh-TW");
  });
  it("?lang= beats the saved choice and the browser", () => {
    expect(resolveLocale({ urlLang: "en", saved: "zh-TW", browser: ["zh-TW"] })).toBe("en");
    expect(resolveLocale({ urlLang: "zh-TW", saved: "en", browser: ["en-US"] })).toBe("zh-TW");
  });
  it("ignores a ?lang= it doesn't know", () => {
    expect(resolveLocale({ urlLang: "xx", saved: "en", browser: ["zh-TW"] })).toBe("en");
  });
});
