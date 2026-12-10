'use client';
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Install app" button: native prompt where supported, short guide on iOS/Safari. */
export default function InstallButton() {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    setInstalled(!!standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent); };
    const onInstalled = () => { setInstalled(true); setEvt(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  async function click() {
    if (evt) { await evt.prompt(); await evt.userChoice; setEvt(null); }
    else setHelp((h) => !h);
  }

  return (
    <div className="px-2 pb-1">
      <button onClick={click} title="Install app" className="flex w-full items-center gap-3 rounded-md bg-white/10 px-3 py-2.5 text-sm text-white hover:bg-white/20">
        <Download size={18} aria-hidden /> <span className="max-[1100px]:hidden">Install app</span>
      </button>
      {help && (
        <p className="mt-2 rounded-md bg-white/10 p-3 text-xs leading-relaxed text-white/80 max-[1100px]:hidden">
          {ios
            ? 'In Safari tap Share, then “Add to Home Screen”.'
            : 'Open the browser menu and choose “Install app” or “Add to Home screen”. If you do not see it, use Chrome or Edge on this site over HTTPS.'}
        </p>
      )}
    </div>
  );
}
