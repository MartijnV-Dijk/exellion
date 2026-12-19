import { createApp } from "vue";
import * as I18n from "@/web/i18n";
import { Host } from "@/web/background/IPC";
import DashboardApp from "./DashboardApp.vue";

async function configuredLanguage() {
  const contents = await Host.getConfig();
  const config = contents
    ? (JSON.parse(contents) as { language?: string })
    : {};
  return config.language ?? "en";
}

(async function () {
  const i18nPlugin = await I18n.init(await configuredLanguage());
  await Host.init();
  createApp(DashboardApp).use(i18nPlugin).mount("#app");
})();
