import { Alert, Button } from "@salta/theme-blue-mars/dist";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { DossierCard } from "../components/DossierCard";
import { EmbedDialog } from "../components/EmbedDialog";
import { SidePanel } from "../components/SidePanel";
import { exportCard } from "../lib/export";
import { useDossierStore } from "../store/dossierStore";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const { t } = useTranslation();
  const data = useDossierStore();
  const [error, setError] = useState<"uploadFailed" | "exportFailed" | null>(null);
  const [exporting, setExporting] = useState(false);
  const [embedOpen, setEmbedOpen] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  const handleExport = useCallback(async () => {
    if (!cardRef.current) return;
    setError(null);
    setExporting(true);
    try {
      await exportCard(cardRef.current);
    } catch {
      setError("exportFailed");
    } finally {
      setExporting(false);
    }
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center p-4 sm:p-6">
      <DossierCard data={data} cardRef={cardRef} />

      <SidePanel
        data={data}
        onChange={data.setField}
        onReset={() => {
          setError(null);
          data.reset();
        }}
        onUploadError={(failed) => setError(failed ? "uploadFailed" : null)}
        onExport={handleExport}
        onEmbed={() => setEmbedOpen(true)}
        exporting={exporting}
      />

      {error && (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto w-fit">
          <Alert>
            {t(`panel.${error}`)}
            <Button size="sm" onClick={() => setError(null)}>
              {t("panel.close")}
            </Button>
          </Alert>
        </div>
      )}

      {embedOpen && <EmbedDialog data={data} onClose={() => setEmbedOpen(false)} />}
    </main>
  );
}
