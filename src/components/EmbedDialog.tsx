import { Alert, Button, Modal } from "@salta/theme-blue-mars/dist";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import type { DossierData } from "../data/dossier";
import { buildEmbedSnippet } from "../lib/embed";

export interface EmbedDialogProps {
  data: DossierData;
  onClose: () => void;
}

export function EmbedDialog({ data, onClose }: EmbedDialogProps) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const code = buildEmbedSnippet(data);

  useEffect(() => {
    if (status !== "copied") return;
    const timeout = window.setTimeout(() => setStatus("idle"), 1800);
    return () => window.clearTimeout(timeout);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div
      className="contents"
      onClick={(event) => {
        // 原生 dialog 的遮罩点击以 dialog 自身为目标。
        if (!(event.target instanceof HTMLDialogElement)) return;
        const box = event.target.getBoundingClientRect();
        if (
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom
        )
          onClose();
      }}
    >
      <Modal title={t("embed.title")} close={onClose}>
        <p>{t("embed.description")}</p>
        <textarea
          aria-label={t("embed.title")}
          readOnly
          onFocus={(event) => event.target.select()}
          rows={7}
          value={code}
        />
        {status === "failed" && <Alert>{t("embed.copyFailed")}</Alert>}
        <footer>
          <Button className="ml-auto" variant="primary" onClick={copy}>
            {status === "copied" ? <Check size={16} /> : <Copy size={16} />}
            {status === "copied" ? t("embed.copied") : t("embed.copy")}
          </Button>
        </footer>
      </Modal>
    </div>
  );
}
