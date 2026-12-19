import { readFileSync } from "node:fs";
import path from "node:path";
import { render, type RenderOptions } from "@testing-library/vue";
import { createI18n } from "vue-i18n";
import type { Component } from "vue";

const englishMessages = JSON.parse(
  readFileSync(
    path.resolve(__dirname, "../../../../public/data/en/app_i18n.json"),
    "utf8",
  ),
);

export function renderWithI18n<Props>(
  component: Component,
  options: RenderOptions<Props> = {},
) {
  const i18n = createI18n({
    legacy: false,
    locale: "en",
    messages: { en: englishMessages },
  });
  return render(component, { ...options, global: { plugins: [i18n] } });
}
