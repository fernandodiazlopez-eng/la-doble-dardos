import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'banner' | 'menu';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'banner' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleTrigger = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'menu' ? (
        <button
          type="button"
          onClick={handleTrigger}
          className="w-full min-h-[52px] px-4 py-2.5 rounded-xl bg-bottle text-paper font-display-tabular text-xl font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
        >
          {isInstallable ? <Download className="w-5 h-5" /> : <Share className="w-5 h-5" />}
          <span>{isInstallable ? 'Instalar app offline' : 'Instalar en iPhone / iPad'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleTrigger}
          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-bottle/25 bg-paper-card text-bottle font-bold text-sm flex items-center justify-between gap-3 active:scale-[0.99] transition-transform cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {isInstallable ? (
              <Download className="w-4 h-4 text-vermilion shrink-0" />
            ) : (
              <Share className="w-4 h-4 text-vermilion shrink-0" />
            )}
            <span>Instalar «La Doble» para usar sin conexión</span>
          </span>
          <span className="font-display-tabular text-base font-extrabold uppercase text-vermilion shrink-0">
            Instalar
          </span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-bottle-deep/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Instrucciones para instalar en iOS"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-[520px] bg-paper-card text-bottle rounded-t-3xl border-t border-bottle/20 px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-4 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-11 h-1.5 rounded-full bg-bottle/20 mx-auto" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display-tabular text-2xl font-extrabold uppercase tracking-wide">
                Instalar en iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-bottle-muted hover:bg-paper-deep cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ol className="space-y-2.5 text-sm text-bottle leading-relaxed">
              <li>
                <strong>1.</strong> Pulsa el botón <strong>Compartir</strong> en la barra inferior de Safari.
              </li>
              <li>
                <strong>2.</strong> Desliza y elige <strong>Añadir a pantalla de inicio</strong>.
              </li>
              <li>
                <strong>3.</strong> Confirma pulsando <strong>Añadir</strong> para usar «La Doble» a pantalla completa y sin conexión.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[50px] rounded-xl bg-bottle text-paper font-display-tabular text-xl font-extrabold uppercase tracking-wide cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineStatusText: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-led-amber">
      <WifiOff className="w-3 h-3" />
      <span>Offline</span>
    </span>
  );
};
