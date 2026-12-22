import { Suspense, lazy } from 'react';
import MonumentSheet from './MonumentSheet';
import { monument, monumentType } from './monumentTokens';

const CommandMapPreview = lazy(() => import('../home/CommandMapPreview'));

export default function MapDetailSheet({
  open,
  onClose,
  fleet,
  realFleet,
  totalEarnings,
  syncState,
  teslaConnected = false,
  mock = false,
  preview = false,
  hubs = [],
  spots = [],
  fallbackView = null,
  superchargers = [],
  fitChargers = false,
  focusPoint = null,
}) {
  if (!open) return null;

  return (
    <MonumentSheet
      open={open}
      onClose={onClose}
      maxWidth="max-w-lg"
      footer={(
        <button
          type="button"
          onClick={onClose}
          className={`w-full rounded-xl py-3 ${monumentType.buttonPrimary} text-white transition active:scale-[0.98]`}
          style={{ backgroundColor: monument.action }}
          data-testid="monument-sheet-close"
        >
          Done
        </button>
      )}
    >
      <div className="px-2">
        <Suspense fallback={<div className="flex h-[min(40dvh,360px)] items-center justify-center text-sm text-white/50">Loading map…</div>}>
          <CommandMapPreview
            fleet={fleet}
            realFleet={realFleet}
            totalEarnings={totalEarnings}
            syncState={syncState}
            teslaConnected={teslaConnected}
            mock={mock}
            preview={preview}
            hubs={hubs}
            spots={spots}
            fallbackView={fallbackView}
            superchargers={superchargers}
            fitChargers={fitChargers}
            focusPoint={focusPoint}
            mapHeightClass="h-[min(52dvh,460px)]"
            bare
            showChromeFooter={false}
          />
        </Suspense>
      </div>
    </MonumentSheet>
  );
}
