import CommandDesk from './CommandDesk';
import CostBreakEvenLedger from './CostBreakEvenLedger';
import DayOneReadyChecklist from './DayOneReadyChecklist';
import FleetMonumentPanel from './FleetMonumentPanel';
import MonumentActionFooter from './MonumentActionFooter';
import MonumentHero from './MonumentHero';
import { extractOdometerMiles } from '../../utils/teslaVehicleHealth';
import { monument, monumentType } from './monumentTokens';

export default function MonumentCommandSlide({
  page,
  strip,
  realFleet = [],
  totalEarnings = 0,
  syncState = 'idle',
  onHeroTap,
  onDoIt,
  onFleetStatusSelect,
  onWake,
  onQueueCharge,
  onOpenVehicle,
  mock = false,
  preview = false,
  realSyncStatus = null,
  teslaConnectNeeded = false,
  teslaAccountConnected = null,
  onSync,
  syncProgress = '',
  syncError = '',
  onConnectTesla,
  onViewTelemetry,
  onSeeAllOwnerBrief,
  onOpenCostLedger,
  onOpenCrew,
}) {
  if (!page) return null;

  if (page.id === 'today') {
    return (
      <div className="h-full min-h-0 overflow-x-hidden overflow-y-auto" style={{ backgroundColor: monument.canvas, backgroundImage: monument.canvasWash }} data-testid="command-today">
        <CommandDesk
          realFleet={realFleet}
          totalEarnings={totalEarnings}
          syncState={syncState}
          realSyncStatus={realSyncStatus}
          teslaConnectNeeded={teslaConnectNeeded}
          teslaAccountConnected={teslaAccountConnected}
          footer={page.footer}
          onDoIt={page.footer?.onDoItOverride || (() => onDoIt?.(page.id))}
          onWake={onWake}
          onQueueCharge={onQueueCharge}
          onOpenVehicle={onOpenVehicle}
          onSync={onSync}
          syncProgress={syncProgress}
          syncError={syncError}
          onConnectTesla={onConnectTesla}
          onViewTelemetry={onViewTelemetry}
          onSeeAllOwnerBrief={onSeeAllOwnerBrief}
          onOpenCostLedger={onOpenCostLedger}
          mock={mock}
          preview={preview}
        />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-x-hidden overflow-y-auto" style={{ backgroundColor: monument.canvas, backgroundImage: monument.canvasWash }} data-testid={page.id === 'fleet' ? 'command-fleet' : undefined}>
      <MonumentHero
        {...page.hero}
        onTapAmount={() => onHeroTap(page.id)}
      />
      {page.showFleetPanel && (
        <FleetMonumentPanel
          strip={strip}
          onSelectStatus={onFleetStatusSelect}
        />
      )}
      {page.id === 'fleet' && (
        <div className="flex min-w-0 flex-col gap-4 px-5 pb-4">
          {realFleet.some((vehicle) => extractOdometerMiles(vehicle) != null) && (
            <ul className="min-w-0" data-testid="fleet-odometer-summary">
              {realFleet.map((vehicle) => {
                const miles = extractOdometerMiles(vehicle);
                if (miles == null) return null;
                return (
                  <li key={vehicle.vin || vehicle.id} className={`truncate ${monumentType.monoSm}`} style={{ color: monument.inkMuted }}>
                    {(vehicle.name || vehicle.display_name || 'Tesla')} · {miles.toLocaleString()} mi
                  </li>
                );
              })}
            </ul>
          )}
          <CostBreakEvenLedger
            vehicles={realFleet}
            compact
            preview={preview}
            teslaConnected={teslaAccountConnected === true || realFleet.length > 0}
          />
          <DayOneReadyChecklist onOpenCrew={onOpenCrew} />
        </div>
      )}
      <MonumentActionFooter
        line={page.footer.line}
        onDoIt={page.footer.onDoItOverride || (() => onDoIt(page.id))}
        doItLabel={page.footer.doItLabel}
        secondaryLabel={page.footer.secondaryLabel}
        onSecondary={page.footer.onSecondary}
        tertiaryLabel={page.footer.tertiaryLabel}
        onTertiary={page.footer.onTertiary}
      />
    </div>
  );
}
