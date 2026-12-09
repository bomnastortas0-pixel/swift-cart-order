import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function PwaInstallPrompt() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error: unknown) => {
        console.warn("Não foi possível preparar o app para instalação.", error);
      });
    }

    const timer = window.setTimeout(() => setOpen(true), 900);
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
      setShowInstructions(false);
      setOpen(true);
    };
    const onAppInstalled = () => {
      setOpen(false);
      setInstallEvent(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const install = async () => {
    if (!installEvent) {
      setShowInstructions(true);
      return;
    }

    try {
      await installEvent.prompt();
      await installEvent.userChoice;
      setOpen(false);
    } catch {
      setShowInstructions(true);
    } finally {
      setInstallEvent(null);
    }
  };

  const userAgent = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(userAgent);

  return (
    <dialog
      ref={dialogRef}
      onClose={() => setOpen(false)}
      aria-labelledby="install-app-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md border-0 bg-transparent p-0 text-foreground backdrop:bg-black/55"
    >
      <div className="relative rounded-3xl border border-border bg-background p-6 shadow-soft">
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Agora não"
          className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground hover:bg-secondary"
        >
          <X className="h-4 w-4" />
        </button>
        <img
          src="/icons/icon-192.png"
          alt=""
          width={72}
          height={72}
          className="mb-4 h-[72px] w-[72px] rounded-2xl"
        />
        <h2 id="install-app-title" className="pr-8 font-display text-xl font-bold text-primary">
          Tenha uma experiência melhor no nosso app, baixando ele
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Instale o Bom nas Tortas para abrir direto da tela inicial, com a nossa logo e as cores da marca.
        </p>

        {showInstructions && (
          <div className="mt-4 rounded-2xl bg-secondary p-4 text-sm">
            <p className="font-semibold">Como instalar neste dispositivo:</p>
            {isIOS ? (
              <p className="mt-2">No Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>
            ) : isAndroid ? (
              <p className="mt-2">Abra o menu ⋮ do navegador e escolha “Instalar app” ou “Adicionar à tela inicial”.</p>
            ) : (
              <p className="mt-2">No Chrome ou Edge, use o ícone Instalar na barra de endereço ou o menu do navegador.</p>
            )}
          </div>
        )}

        <div className="mt-5 flex gap-3">
          {!showInstructions ? (
            <button
              type="button"
              onClick={() => void install()}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground"
            >
              <Download className="h-4 w-4" /> Baixar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-12 flex-1 rounded-full bg-primary px-5 font-semibold text-primary-foreground"
            >
              Entendi
            </button>
          )}
          {!showInstructions && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-12 rounded-full border border-border px-5 font-semibold"
            >
              Agora não
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
