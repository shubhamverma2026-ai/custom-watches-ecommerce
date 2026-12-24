import type { CustomDialDesign, DialConfig, WatchHandsStyle } from '../../types';

interface WatchDialOverlayProps {
  dialConfig: DialConfig;
  customDial?: CustomDialDesign | null;
  /** Optional raw coordinates preview for Admin calibration */
  calibrationRingOnly?: boolean;
}

const HANDS_PALETTE: Record<
  Exclude<WatchHandsStyle, 'none'>,
  { primary: string; second: string; tick: string }
> = {
  silver: { primary: '#e5e7eb', second: '#f9fafb', tick: 'rgba(255,255,255,0.75)' },
  gold: { primary: '#e6c575', second: '#f7e5ad', tick: 'rgba(247,229,173,0.85)' },
  'rose-gold': { primary: '#e2ab8e', second: '#f3d2be', tick: 'rgba(243,210,190,0.85)' },
  dark: { primary: '#1f2937', second: '#1d4ed8', tick: 'rgba(17,24,39,0.65)' },
  white: { primary: '#ffffff', second: '#f8fafc', tick: 'rgba(255,255,255,0.88)' },
};

/**
 * Renders the customer's cropped/positioned photo inside the exact circular dial region
 * of the watch product image, complete with glass reflection and watch hands.
 */
export function WatchDialOverlay({
  dialConfig,
  customDial,
  calibrationRingOnly = false,
}: WatchDialOverlayProps) {
  if (!calibrationRingOnly && !customDial) {
    return null;
  }

  const showHands =
    !calibrationRingOnly &&
    Boolean(customDial?.showHands) &&
    dialConfig.hands_style !== 'none';

  const palette =
    dialConfig.hands_style !== 'none'
      ? HANDS_PALETTE[dialConfig.hands_style]
      : HANDS_PALETTE.silver;

  const imgSrc = customDial?.sourceDataUrl || customDial?.previewDataUrl;
  const isRoundedSquare = dialConfig.frame_shape === 'rounded-square';
  const borderRadius = isRoundedSquare
    ? `${dialConfig.corner_radius_pct ?? 18}%`
    : '9999px';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute overflow-hidden"
      style={{
        left: `${dialConfig.center_x_pct}%`,
        top: `${dialConfig.center_y_pct}%`,
        width: `${dialConfig.size_pct}%`,
        aspectRatio: '1 / 1',
        borderRadius,
        transform: 'translate(-50%, -50%)',
        boxShadow: calibrationRingOnly
          ? '0 0 0 2px #8b1e3f, inset 0 0 0 2px rgba(255,255,255,0.9)'
          : 'inset 0 2px 10px rgba(0,0,0,0.55), 0 0 0 1px rgba(0,0,0,0.2)',
        backgroundColor: calibrationRingOnly ? 'rgba(139,30,63,0.16)' : '#111111',
      }}
    >
      {calibrationRingOnly ? (
        <div className="relative h-full w-full flex items-center justify-center">
          <div className="h-2.5 w-2.5 rounded-full bg-brand-burgundy ring-2 ring-white" />
        </div>
      ) : (
        <>
          {/* Exact CSS-transformed image matching <canvas> matrix order */}
          {imgSrc && (
            <div
              className="absolute inset-0"
              style={
                customDial?.sourceDataUrl
                  ? {
                      transform: `translate(${customDial.offsetX}%, ${customDial.offsetY}%) rotate(${customDial.rotation}deg) scale(${customDial.zoom})`,
                      transformOrigin: 'center center',
                    }
                  : undefined
              }
            >
              <img
                src={imgSrc}
                alt="Custom printed watch dial preview"
                className="h-full w-full object-cover select-none"
              />
            </div>
          )}

          {/* Subtle sapphire crystal sheen & edge vignette */}
          <div
            className="absolute inset-0"
            style={{
              borderRadius,
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 38%, rgba(0,0,0,0.16) 100%)',
              boxShadow: 'inset 0 0 12px rgba(0,0,0,0.45)',
            }}
          />

          {/* Crisp SVG Watch Hour/Minute/Second Hands + Indices */}
          {showHands && (
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 h-full w-full drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.65)]"
            >
              {/* Minimalist hour markers around perimeter */}
              {Array.from({ length: 12 }).map((_, idx) => {
                const angle = idx * 30;
                const isMajor = idx % 3 === 0;
                return (
                  <line
                    key={angle}
                    x1="50"
                    y1={isMajor ? '4' : '5'}
                    x2="50"
                    y2={isMajor ? '11' : '9'}
                    stroke={palette.tick}
                    strokeWidth={isMajor ? '1.8' : '1.1'}
                    strokeLinecap="round"
                    transform={`rotate(${angle} 50 50)`}
                  />
                );
              })}

              {/* Hour Hand (10 o'clock position for classic horology display) */}
              <line
                x1="50"
                y1="52"
                x2="50"
                y2="25"
                stroke={palette.primary}
                strokeWidth="3"
                strokeLinecap="round"
                transform="rotate(-58 50 50)"
              />

              {/* Minute Hand (2 o'clock position) */}
              <line
                x1="50"
                y1="54"
                x2="50"
                y2="14"
                stroke={palette.primary}
                strokeWidth="2.1"
                strokeLinecap="round"
                transform="rotate(58 50 50)"
              />

              {/* Sweeping Second Hand */}
              <line
                x1="50"
                y1="62"
                x2="50"
                y2="11"
                stroke={palette.second}
                strokeWidth="0.95"
                strokeLinecap="round"
                transform="rotate(202 50 50)"
              />

              {/* Center Pinion Cap */}
              <circle cx="50" cy="50" r="3.2" fill={palette.primary} />
              <circle cx="50" cy="50" r="1.3" fill="rgba(0,0,0,0.45)" />
            </svg>
          )}
        </>
      )}
    </div>
  );
}
