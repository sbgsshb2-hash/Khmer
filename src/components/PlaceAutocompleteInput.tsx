import {useCallback, useState} from 'react';
import {useMapsLibrary} from '@vis.gl/react-google-maps';
import {Loader2, MapPin, Search, X} from 'lucide-react';
import {useAutocompleteSuggestions} from '../hooks/useAutocompleteSuggestions';
import type {LatLngPoint} from '../utils/trafficLogic';

export interface SelectedPlaceValue {
  name: string;
  address: string;
  location: LatLngPoint;
}

interface PlaceAutocompleteInputProps {
  id: string;
  label: string;
  placeholder: string;
  valueText: string;
  onChangeText: (text: string) => void;
  onSelectPlace: (place: SelectedPlaceValue) => void;
  onClear?: () => void;
}

export function PlaceAutocompleteInput({
  id,
  label,
  placeholder,
  valueText,
  onChangeText,
  onSelectPlace,
  onClear,
}: PlaceAutocompleteInputProps) {
  const placesLib = useMapsLibrary('places');
  const [focused, setFocused] = useState(false);
  const {suggestions, isLoading, error, retry, resetSession} =
    useAutocompleteSuggestions(focused ? valueText : '');

  const handleSelect = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const predictionText = suggestion.placePrediction.text.text;
      const place = suggestion.placePrediction.toPlace();

      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });
        const loc = place.location;
        if (!loc) return;
        const point: LatLngPoint = {
          lat: typeof loc.lat === 'function' ? loc.lat() : (loc as unknown as LatLngPoint).lat,
          lng: typeof loc.lng === 'function' ? loc.lng() : (loc as unknown as LatLngPoint).lng,
        };
        const displayName = place.displayName || predictionText;
        onChangeText(displayName);
        onSelectPlace({
          name: displayName,
          address: place.formattedAddress || predictionText,
          location: point,
        });
        resetSession();
        setFocused(false);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      }
    },
    [placesLib, onChangeText, onSelectPlace, resetSession]
  );

  const showDropdown = focused && (suggestions.length > 0 || error !== null);

  return (
    <div className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold text-slate-700"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          id={id}
          type="text"
          value={valueText}
          onChange={e => onChangeText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            window.setTimeout(() => setFocused(false), 180);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 h-4 w-4 animate-spin text-slate-400" />
        )}
        {!isLoading && valueText && (
          <button
            type="button"
            aria-label={`លុប ${label}`}
            onClick={() => {
              onChangeText('');
              onClear?.();
              resetSession();
            }}
            className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <ul
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl shadow-slate-900/10"
        >
          {error && (
            <li className="px-3 py-2 text-xs text-red-700">
              <span>មិនអាចស្វែងរកទីតាំងបានទេ។ </span>
              <button
                type="button"
                onClick={retry}
                className="font-semibold underline hover:text-red-900"
              >
                សាកល្បងម្ដងទៀត
              </button>
            </li>
          )}
          {suggestions.map(suggestion => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => void handleSelect(suggestion)}
                  className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left text-sm text-slate-800 transition-colors hover:bg-slate-50"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span className="line-clamp-2">{pred.text.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
