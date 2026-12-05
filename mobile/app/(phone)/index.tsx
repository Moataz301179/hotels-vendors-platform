import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { hrefForProposal, hrefForTask } from "../../src/navigation/openWork";
import { usePhoneContext } from "../../src/session/usePhone";
import { HomeSurface } from "../../src/screens/surfaces";
import type { ReorderSuggestion } from "../../src/api/hovin";

export default function Today() {
  const phone = usePhoneContext();
  const router = useRouter();
  const [reorder, setReorder] = useState<ReorderSuggestion[] | null>(null);
  useEffect(() => {
    let active = true;
    phone.client()
      .reorder()
      .then((result) => { if (active) setReorder(result.suggestions); })
      .catch(() => { if (active) setReorder(null); });
    return () => { active = false; };
  }, [phone]);
  if (!phone.home) return null;
  return (
    <HomeSurface
      home={phone.home}
      reorder={reorder}
      queued={phone.queued}
      refreshing={phone.refreshing}
      onRefresh={() => void phone.refresh()}
      onOpenProposal={(proposal) => {
        const href = hrefForProposal(proposal);
        if (href) router.push(href);
      }}
      onOpenTask={(task) => {
        const href = hrefForTask(task);
        if (href) router.push(href);
      }}
      onOpenCatalog={() => router.push("/catalog")}
      onOpenStock={() => router.push("/stock")}
      onOpenAssistant={() => router.push("/assistant")}
    />
  );
}
