import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { refreshApplication } from "@/lib/appRefresh";

/** Recarrega o sistema limpando caches, cookies e armazenamento local (mantém a sessão de login). */
export function HardRefreshButton() {
  const [busy, setBusy] = useState(false);

  const run = () => {
    setBusy(true);
    void refreshApplication();
  };

  return (
    <Button variant="ghost" size="icon" onClick={run} disabled={busy} title="Atualizar sistema">
      <RefreshCw className={`w-5 h-5 ${busy ? "animate-spin" : ""}`} />
    </Button>
  );
}
