'use client';

import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import styles from './GatePage.module.css';

export function QrCamera({ active, paused, onCode }: {
  active: boolean; paused: boolean; onCode(code: string): void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const callback = useRef(onCode);
  const pausedRef = useRef(paused);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  callback.current = onCode;
  pausedRef.current = paused;

  useEffect(() => {
    if (!active) return;
    let disposed = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setError('');
    setReady(false);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });

    function scan() {
      if (disposed) return;
      const element = video.current;
      if (!pausedRef.current && element && element.readyState >= 2 && element.videoWidth && context) {
        canvas.width = Math.min(element.videoWidth, 640);
        canvas.height = Math.round(canvas.width * element.videoHeight / element.videoWidth);
        context.drawImage(element, 0, 0, canvas.width, canvas.height);
        const frame = context.getImageData(0, 0, canvas.width, canvas.height);
        const result = jsQR(frame.data, frame.width, frame.height);
        if (result?.data.trim()) callback.current(result.data.trim());
      }
      timer = setTimeout(scan, 250);
    }

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Abra o site em HTTPS ou localhost para usar a câmera. Você também pode digitar o código.');
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (disposed) { stream.getTracks().forEach(track => track.stop()); return; }
        if (video.current) { video.current.srcObject = stream; await video.current.play(); }
        if (!disposed) { setReady(true); scan(); }
      } catch (cause) {
        stream?.getTracks().forEach(track => track.stop());
        if (!disposed) setError(cause instanceof Error && cause.name === 'NotAllowedError'
          ? 'Acesso à câmera não autorizado. Permita o acesso no navegador ou digite o código.'
          : cause instanceof Error && cause.name === 'NotFoundError'
            ? 'Nenhuma câmera encontrada. Use a digitação manual.'
            : cause instanceof Error && cause.message.includes('HTTPS') ? cause.message
              : 'Não foi possível abrir a câmera. Feche outros aplicativos que a utilizam e tente novamente.');
      }
    }
    void start();
    return () => { disposed = true; clearTimeout(timer); stream?.getTracks().forEach(track => track.stop()); };
  }, [active]);

  return <div className={styles.camera}>
    <video ref={video} autoPlay muted playsInline aria-label="Câmera para leitura de QR Code" />
    {active && ready && !error && <><div className={styles.viewfinder} aria-hidden="true" /><span className={styles.cameraHint}>{paused ? 'Leitura pausada' : 'Posicione o QR Code dentro da área'}</span></>}
    {(!active || !ready || error) && <div className={styles.cameraPlaceholder}>
      <i className="bi bi-qr-code-scan" aria-hidden="true" />
      <strong>{error ? 'Câmera indisponível' : active ? 'Abrindo câmera…' : 'Pronto para a próxima entrada'}</strong>
      <p role={error ? 'alert' : undefined}>{error || 'Ative a câmera para ler o QR Code do ingresso.'}</p>
    </div>}
  </div>;
}
