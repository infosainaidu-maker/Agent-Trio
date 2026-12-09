import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

/**
 * Signs the private storage uri of every gallery item so it can be shown.
 * Signed links expire, so they are refreshed whenever the item list changes.
 */
export function useSignedMedia(items) {
  const [urls, setUrls] = useState({});
  const signature = items.map((item) => `${item.id}:${item.file_uri}`).join("|");

  useEffect(() => {
    let cancelled = false;
    if (!items.length) {
      setUrls({});
      return () => {};
    }
    (async () => {
      const pairs = await Promise.all(
        items
          .filter((item) => item.file_uri)
          .map(async (item) => {
            try {
              const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
                file_uri: item.file_uri,
                expires_in: 3600,
              });
              return [item.id, signed_url];
            } catch {
              return [item.id, ""];
            }
          }),
      );
      if (!cancelled) setUrls(Object.fromEntries(pairs));
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return urls;
}