import {AlertTriangle, Volume2, VolumeX} from 'lucide-react';
import {
  VEHICLE_LABELS,
  formatDistance,
  type RouteSpeedCheckpoint,
  type SpeedEvaluation,
  type VehicleType,
} from '../utils/trafficLogic';
import {RoadSignGraphic} from './RoadSignGraphic';

interface SpeedCockpitOverlayProps {
  evaluation: SpeedEvaluation;
  vehicleType: VehicleType;
  limitSource: 'zone' | 'sign';
  restrictedWarning: boolean;
  soundEnabled: boolean;
  isSpeaking: boolean;
  lastVoiceText: string;
  isSimulating: boolean;
  nextCheckpoint?: RouteSpeedCheckpoint | null;
  nextCheckpointDistanceMeters?: number | null;
  onToggleSound: () => void;
}

/**
 * Floating daylight-legible road sign + live digital speedometer HUD over the map,
 * including live Khmer voice alert subtitle while speaking.
 */
export function SpeedCockpitOverlay({
  evaluation,
  vehicleType,
  limitSource,
  restrictedWarning,
  soundEnabled,
  isSpeaking,
  lastVoiceText,
  isSimulating,
  nextCheckpoint = null,
  nextCheckpointDistanceMeters = null,
  onToggleSound,
}: SpeedCockpitOverlayProps) {
  const {status, currentKmh, limitKmh, deltaKmh} = evaluation;

  const statusText =
    status === 'over'
      ? `លើសល្បឿន +${deltaKmh}`
      : status === 'approaching'
        ? 'ជិតដល់កំណត់'
        : 'សុវត្ថិភាព';

  const ringColor =
    status === 'over'
      ? 'border-red-600 bg-red-50 text-red-700'
      : status === 'approaching'
        ? 'border-amber-500 bg-amber-50 text-amber-800'
        : 'border-emerald-600 bg-emerald-50 text-emerald-800';

  const speedTextColor =
    status === 'over'
      ? 'text-red-700'
      : status === 'approaching'
        ? 'text-amber-700'
        : 'text-slate-900';

  return (
    <div
      className="pointer-events-none flex flex-col items-end gap-2"
      data-testid="speed-cockpit"
      data-speed-status={status}
    >
      <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 shadow-lg shadow-slate-900/10 backdrop-blur-md">
        {/* Authentic circular speed limit road sign */}
        <div className="flex flex-col items-center">
          <div
            key={`${limitKmh}-${restrictedWarning}`}
            className="sign-limit-pop"
            data-testid="active-speed-sign"
            data-limit-kmh={limitKmh}
          >
            <RoadSignGraphic
              kind={restrictedWarning ? 'no_motorbike' : 'speed_limit'}
              value={limitKmh}
              size={62}
              className="shrink-0"
            />
          </div>
          <span className="mt-0.5 text-[11px] font-medium text-slate-500">
            {limitSource === 'sign' ? 'ផ្លាកផ្ទាល់' : VEHICLE_LABELS[vehicleType].shortKm}
          </span>
        </div>

        <div className="h-14 w-px bg-slate-200" aria-hidden="true" />

        {/* Live digital speedometer */}
        <div className="min-w-[88px] text-center">
          <div className="flex items-baseline justify-center gap-1">
            <span
              className={`font-mono text-3xl leading-none font-bold tracking-tight tabular-nums ${speedTextColor}`}
              data-testid="current-speed-value"
            >
              {currentKmh}
            </span>
            <span className="font-mono text-[11px] font-semibold text-slate-500">
              km/h
            </span>
          </div>

          <div
            className={`mt-1.5 inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${ringColor}`}
          >
            {statusText}
          </div>

          {isSimulating && (
            <div className="mt-0.5 text-[10px] font-medium text-slate-500">
              សាកល្បងល្បឿន
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'បិទសំឡេងខ្មែររំលឹក' : 'បើកសំឡេងខ្មែររំលឹក'}
          title={soundEnabled ? 'បិទសំឡេងខ្មែររំលឹក' : 'បើកសំឡេងខ្មែររំលឹក'}
          className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            isSpeaking
              ? 'border-blue-600 bg-blue-600 text-white'
              : soundEnabled
                ? 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-50'
          }`}
        >
          {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>
      </div>

      {nextCheckpoint && nextCheckpointDistanceMeters != null && (
        <div
          data-testid="next-sign-preview"
          className="pointer-events-auto flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/95 px-2.5 py-1.5 text-[11px] text-slate-700 shadow-md shadow-slate-900/10 backdrop-blur-md"
        >
          <span className="font-semibold text-slate-500 whitespace-nowrap">បន្ទាប់៖</span>
          <RoadSignGraphic
            kind={nextCheckpoint.restrictedForMotorbike ? 'no_motorbike' : 'speed_limit'}
            value={nextCheckpoint.limitKmh}
            size={24}
            className="shrink-0"
          />
          <span className="max-w-[130px] truncate font-medium text-slate-800">
            {nextCheckpoint.labelKm}
          </span>
          <span className="font-mono text-[11px] font-bold text-blue-700 whitespace-nowrap tabular-nums">
            {formatDistance(nextCheckpointDistanceMeters)}
          </span>
        </div>
      )}

      {restrictedWarning && (
        <div
          role="alert"
          className="pointer-events-auto flex items-center gap-2 rounded-xl border border-red-200 bg-red-600 px-3 py-2 text-xs font-semibold text-white shadow-md"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>ផ្លូវល្បឿនលឿនហាមម៉ូតូចូលបើកបរ</span>
        </div>
      )}

      {isSpeaking && lastVoiceText && (
        <div
          role="status"
          aria-live="polite"
          data-testid="khmer-voice-banner"
          className="pointer-events-auto flex max-w-[320px] items-start gap-2 rounded-xl border border-slate-800/10 bg-slate-900/92 px-3.5 py-2.5 text-xs leading-relaxed text-white shadow-lg backdrop-blur-md"
        >
          <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{lastVoiceText}</span>
        </div>
      )}
    </div>
  );
}
