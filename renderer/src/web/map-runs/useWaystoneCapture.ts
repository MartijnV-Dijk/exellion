import { onUnmounted } from "vue";
import { Host } from "@/web/background/IPC";
import { parseClipboard } from "@/parser";
import { useClientLog } from "@/web/client-log/client-log";
import { waystoneFromItem } from "./waystone";

const WAYSTONE_CHECK_TARGETS = new Set(["price-check", "item-check"]);

export function useWaystoneCapture() {
  const { rememberCheckedWaystone } = useClientLog();

  const subscription = Host.onEvent(
    "MAIN->CLIENT::item-text",
    ({ target, clipboard }) => {
      if (!WAYSTONE_CHECK_TARGETS.has(target)) return;
      const parsed = parseClipboard(clipboard);
      if (parsed.isErr()) return;
      const waystone = waystoneFromItem(parsed.value);
      if (waystone) rememberCheckedWaystone(waystone);
    },
  );
  onUnmounted(() => {
    subscription.abort();
  });
}
