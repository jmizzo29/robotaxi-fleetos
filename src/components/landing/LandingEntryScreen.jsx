import { Loader2 } from 'lucide-react';
import LandingHeader from './LandingHeader';
import LandingHeroAmbience from './LandingHeroAmbience';
import LandingLegalLinks from './LandingLegalLinks';
import RoboLogo from '../RoboLogo';
import MonumentBetaBadge from '../monument/MonumentBetaBadge';
import { monument, monumentType } from '../monument/monumentTokens';

export default function LandingEntryScreen({
  onNavigate,
  onConnect,
  connectDisabled = false,
  oauthError = '',
}) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-[#08090B] text-[#F7F7F5]">
      <LandingHeroAmbience scene="depot" />
      <LandingHeader onNavigate={onNavigate} variant="cinematic" showBrand={false} />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-[4.75rem]">
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center text-center">
          <RoboLogo className="mb-4 h-16 w-16 sm:mb-5 sm:h-20 sm:w-20" title="OwnerFleet" />
          <MonumentBetaBadge className="mb-4 sm:mb-5" />
          <h1 className="max-w-[16ch] text-[clamp(3.2rem,13vw,8.4rem)] font-medium leading-[0.86] tracking-[-0.055em] text-white">
            OwnerFleet
          </h1>
          <p className="mt-6 text-[17px] font-normal tracking-[-0.01em] text-white/70 sm:text-[19px]">
            Command your fleet.
          </p>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-md shrink-0 text-center">
          <button
            type="button"
            onClick={onConnect}
            disabled={connectDisabled}
            className="w-full rounded-full bg-white py-3.5 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#0E0F12] transition hover:bg-white/92 active:scale-[0.985] disabled:cursor-wait disabled:opacity-60"
          >
            {connectDisabled ? (
              <span className="inline-flex items-center justify-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                Connecting…
              </span>
            ) : (
              'Connect Tesla'
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('preview')}
            className="mt-3 w-full rounded-full border border-white/25 py-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-white/85 transition hover:border-white/50 hover:text-white"
            data-testid="pre-delivery-cta"
          >
            Preview before delivery
          </button>
          {oauthError ? (
            <p className="mt-3 text-sm text-[#C45C4A]" role="alert">
              {oauthError}
            </p>
          ) : null}
          <div className="mt-5 pb-1">
            <LandingLegalLinks onNavigate={onNavigate} layout="inline" />
          </div>
          <p className={`mt-2 ${monumentType.revealHint}`} style={{ color: monument.inkGhost }}>
            Not affiliated with Tesla, Inc.
          </p>
        </div>
      </div>
    </div>
  );
}
