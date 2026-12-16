import type { Platform } from "../../types";
import { PLATFORM_NAMES } from "../../lib/format";

/** Meta is the only platform ARGUS can launch on this sprint; the rest are shown as "coming later". */
export function PlatformBadge({ platform, available = platform === "meta" }: { platform: Platform; available?: boolean }) {
  return (
    <span className={`Chip-uic platform-badge${available ? "" : " platform-badge--later"}`}>
      {PLATFORM_NAMES[platform]}
      {!available && <small> · coming later</small>}
    </span>
  );
}
