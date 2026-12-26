import {useState} from 'react';
import {Check, Copy, ExternalLink, Share2, X} from 'lucide-react';
import {
  buildGoogleMapsLink,
  formatShareLocationText,
  type LatLngPoint,
  type VehicleType,
} from '../utils/trafficLogic';

interface ShareLocationModalProps {
  open: boolean;
  onClose: () => void;
  coords: LatLngPoint;
  placeName: string;
  speedKmh: number;
  limitKmh: number;
  vehicleType: VehicleType;
}

export function ShareLocationModal({
  open,
  onClose,
  coords,
  placeName,
  speedKmh,
  limitKmh,
  vehicleType,
}: ShareLocationModalProps) {
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!open) return null;

  const mapUrl = buildGoogleMapsLink(coords);
  const shareText = formatShareLocationText({
    coords,
    placeName,
    speedKmh,
    limitKmh,
    vehicleType,
  });

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(mapUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'ទីតាំងខ្ញុំបច្ចុប្បន្ន',
          text: shareText,
          url: mapUrl,
        });
      } catch {
        // user cancelled
      }
    } else {
      await handleCopyText();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-dialog-title"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="share-dialog-title" className="text-base font-bold text-slate-900">
              ផ្ញើទីតាំងខ្ញុំបច្ចុប្បន្ន
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              ផ្ញើទៅអ្នកដំណើរ ក្រុមហ៊ុនតាក់ស៊ី ឬក្រុមគ្រួសារ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="បិទផ្ទាំងផ្ញើទីតាំង"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800">
            {shareText}
          </pre>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {copiedMsg ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            <span>{copiedMsg ? 'បានចម្លង!' : 'ចម្លងសារ'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Share2 className="h-4 w-4" />
            <span>ផ្ញើភ្លាមៗ</span>
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedLink ? 'បានចម្លងតំណផែនទី!' : 'ចម្លងតំណ Google Maps'}</span>
          </button>

          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            <span>បើកក្នុង Google Maps</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
