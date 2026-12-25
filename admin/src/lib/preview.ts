import { toast } from "sonner";
import { cms } from "@/services/cms";
import { getErrorMessage, SITE_URL } from "./api";

/** Opens the public site showing drafts. The tab is opened first so pop-up blockers allow it. */
export async function openPreview(path: string) {
  const tab = window.open("about:blank", "_blank");
  if (tab) tab.opener = null;
  try {
    const { token } = await cms.previewToken();
    const url = `${SITE_URL}/api/preview?${new URLSearchParams({ token, path })}`;
    if (tab) tab.location.href = url; else window.location.assign(url);
  } catch (e) {
    tab?.close();
    toast.error(getErrorMessage(e, "Could not open the preview."));
  }
}
