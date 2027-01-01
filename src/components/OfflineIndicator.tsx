import { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [showBackOnline, setShowBackOnline] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const onOffline = () => {
      setOnline(false);
      setShowBackOnline(false);
    };
    const onOnline = () => {
      setOnline(true);
      setShowBackOnline(true);
      timer = window.setTimeout(() => setShowBackOnline(false), 3200);
    };

    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  if (online && !showBackOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-[2px] border shadow-xl text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap modal-panel ${
        online
          ? 'bg-[#1f5a47] text-white border-[var(--gold)]'
          : 'bg-[#2a1a1a] text-[#fbeaea] border-[#c94b4b]'
      }`}
    >
      {online ? (
        <>
          <Wifi className="w-3.5 h-3.5 text-[var(--gold)]" />
          <span>ইন্টারনেট সংযোগ ফিরে এসেছে</span>
        </>
      ) : (
        <>
          <WifiOff className="w-3.5 h-3.5 text-[#f0958b]" />
          <span>আপনি অফলাইনে আছেন — সংরক্ষিত বই দেখা যাচ্ছে</span>
        </>
      )}
    </div>
  );
}
