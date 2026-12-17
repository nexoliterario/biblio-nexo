import { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Barcode, Loader2, X } from 'lucide-react';

interface IsbnBarcodeReaderProps {
  onDetected: (isbn: string) => void;
  onCancel: () => void;
}

export function IsbnBarcodeReader({ onDetected, onCancel }: IsbnBarcodeReaderProps) {
  const rawId = useId();
  const containerId = `isbn-reader-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const detectedRef = useRef(false);
  const [status, setStatus] = useState('Iniciando cámara para código de barras ISBN...');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const scanner = new Html5Qrcode(containerId, {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
      ],
      verbose: false,
    });
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: 'environment' },
        {
          fps: 12,
          qrbox: { width: 260, height: 120 },
          aspectRatio: 1.5,
        },
        (decodedText) => {
          if (!active || detectedRef.current) return;
          const digits = decodedText.replace(/[^0-9]/g, '');
          if (digits.length >= 10) {
            detectedRef.current = true;
            if (navigator.vibrate) navigator.vibrate(70);
            scanner
              .stop()
              .catch(() => {})
              .finally(() => {
                onDetected(digits);
              });
          }
        },
        () => {
          // Ignore per-frame scan misses
        }
      )
      .then(() => {
        if (active) setStatus('Apuntá al código de barras de la contratapa (978...)');
      })
      .catch(() => {
        if (active) {
          setError(
            'No pudimos abrir la cámara para leer el código de barras. Podés escribir el ISBN manualmente en el buscador.'
          );
        }
      });

    return () => {
      active = false;
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [containerId, onDetected]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-[#0D0D0F] text-white px-3.5 py-2.5 rounded-[10px] border-2 border-[#0D0D0F]">
        <span className="font-mono-nexo text-[11px] uppercase tracking-wider text-[#F5D000] flex items-center gap-2">
          <Barcode className="w-4 h-4" />
          ESCÁNER DE CÓDIGO DE BARRAS ISBN
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="text-white/80 hover:text-white cursor-pointer"
          aria-label="Cerrar lector ISBN"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error ? (
        <div className="p-4 rounded-[10px] bg-[#F7EAF4] border-2 border-[#901D78] text-xs text-[#6D145B]">
          {error}
        </div>
      ) : (
        <div className="relative rounded-[12px] overflow-hidden border-2 border-[#0D0D0F] shadow-[4px_4px_0_#0D0D0F] bg-[#0D0D0F] min-h-[240px]">
          <div id={containerId} className="w-full" />
          <div className="px-3 py-2 bg-[#0D0D0F]/90 text-center font-mono-nexo text-[11px] text-[#F5D000] flex items-center justify-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{status}</span>
          </div>
        </div>
      )}

      <div className="flex justify-center">
        <button
          type="button"
          onClick={onCancel}
          className="nexo-btn bg-white text-[#0D0D0F] px-4 py-2 text-xs"
        >
          Volver
        </button>
      </div>
    </div>
  );
}
