import { getBillingStatusForSession, getDefaultFleetForSession, getSession, teslaRequestForSession } from './_lib/auth.js';
import { ensureFleetSchema, hasPostgres, query } from './_lib/db.js';
import { isProductionRuntime, vehiclesDebugAccess } from './_lib/prodGuards.js';
import { RATE_LIMITS } from './_lib/rateLimits.js';
import { applyVehiclePrivacy, auditEvent, privacyMode } from './_lib/security.js';
import { notifyOwnerAlertsForUser } from './_lib/ownerAlertNotify.js';
import { teslaSyncFailurePayload } from './_lib/teslaSyncErrors.js';
import { enrichVehicleTelemetry } from './_lib/teslaVehicleTelemetry.js';
import { readLatLngPair } from '../src/utils/nearestCity.js';
import { isTransitionalTeslaStatus } from './_lib/teslaWake.js';

const DEFAULT_FLEET_API_BASE = process.env.TESLA_API_BASE || 'https://fleet-api.prd.na.vn.cloud.tesla.com';

async function saveVehicleTelemetry(fleetId, vehicles) {
  if (!hasPostgres()) return;
  await ensureFleetSchema();

  await Promise.all(vehicles.map(async (vehicle) => {
    const vehicleId = String(vehicle.id || vehicle.vin || `vehicle-${Date.now()}`);
    await query(
      `insert into fleetos_vehicles (
        id, vin, tesla_vehicle_id, display_name, state, status, battery_level,
        fleet_id,
        latitude, longitude, heading, speed, odometer, charging_state,
        software_version, locked, service_mode, raw, last_synced_at, updated_at
      ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, now())
      on conflict (id) do update set
        vin = excluded.vin,
        tesla_vehicle_id = excluded.tesla_vehicle_id,
        display_name = excluded.display_name,
        fleet_id = excluded.fleet_id,
        state = excluded.state,
        status = excluded.status,
        battery_level = coalesce(excluded.battery_level, fleetos_vehicles.battery_level),
        latitude = coalesce(excluded.latitude, fleetos_vehicles.latitude),
        longitude = coalesce(excluded.longitude, fleetos_vehicles.longitude),
        heading = coalesce(excluded.heading, fleetos_vehicles.heading),
        speed = coalesce(excluded.speed, fleetos_vehicles.speed),
        odometer = coalesce(excluded.odometer, fleetos_vehicles.odometer),
        charging_state = coalesce(excluded.charging_state, fleetos_vehicles.charging_state),
        software_version = coalesce(excluded.software_version, fleetos_vehicles.software_version),
        locked = coalesce(excluded.locked, fleetos_vehicles.locked),
        service_mode = coalesce(excluded.service_mode, fleetos_vehicles.service_mode),
        raw = excluded.raw,
        last_synced_at = excluded.last_synced_at,
        updated_at = now()`,
      [
        vehicleId,
        vehicle.vin || null,
        String(vehicle.id || '') || null,
        vehicle.display_name || null,
        vehicle.state || null,
        vehicle.status || null,
        vehicle.battery ?? null,
        fleetId,
        readLatLngPair(vehicle.latitude, vehicle.longitude)?.latitude ?? null,
        readLatLngPair(vehicle.latitude, vehicle.longitude)?.longitude ?? null,
        vehicle.heading ?? null,
        vehicle.speed ?? null,
        vehicle.odometer ?? null,
        vehicle.chargingState || null,
        vehicle.softwareVersion || null,
        vehicle.locked ?? null,
        vehicle.serviceMode ?? null,
        JSON.stringify(vehicle),
        vehicle.syncedAt || new Date().toISOString(),
      ],
    );

    await query(
      `insert into fleetos_telemetry_snapshots (
        vehicle_id, vin, captured_at, state, status, battery_level, latitude, longitude,
        heading, speed, odometer, charging_state, software_version, locked, service_mode, raw
      ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        vehicleId,
        vehicle.vin || null,
        vehicle.syncedAt || new Date().toISOString(),
        vehicle.state || null,
        vehicle.status || null,
        vehicle.battery ?? null,
        readLatLngPair(vehicle.latitude, vehicle.longitude)?.latitude ?? null,
        readLatLngPair(vehicle.latitude, vehicle.longitude)?.longitude ?? null,
        vehicle.heading ?? null,
        vehicle.speed ?? null,
        vehicle.odometer ?? null,
        vehicle.chargingState || null,
        vehicle.softwareVersion || null,
        vehicle.locked ?? null,
        vehicle.serviceMode ?? null,
        JSON.stringify(vehicle),
      ],
    );
  }));
}

async function getCachedVehicles(fleetId, maxAgeSeconds = RATE_LIMITS.telemetry_cache_seconds) {
  const { rows } = await query(
    `select raw
     from fleetos_vehicles
     where fleet_id = $1
       and last_synced_at is not null
       and last_synced_at > now() - ($2::text || ' seconds')::interval
     order by last_synced_at desc`,
    [fleetId, maxAgeSeconds],
  );

  return rows.map((row) => row.raw).filter(Boolean);
}

async function getLastKnownVehicles(fleetId) {
  if (!hasPostgres()) return [];
  const { rows } = await query(
    `select raw
     from fleetos_vehicles
     where fleet_id = $1
     order by last_synced_at desc nulls last`,
    [fleetId],
  );
  return rows.map((row) => row.raw).filter(Boolean);
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  if (req.query?.debug === '1') {
    const session = await getSession(req, res, { create: false }).catch(() => null);
    const debugAccess = vehiclesDebugAccess({
      debug: req.query.debug,
      authenticated: Boolean(session?.userId),
      production: isProductionRuntime(),
    });
    if (!debugAccess.allow) {
      res.status(debugAccess.status || 404).json({
        error: debugAccess.error || 'NOT_FOUND',
        message: debugAccess.message || 'Debug is not available.',
      });
      return;
    }
    res.status(200).json({
      ok: true,
      authenticated: true,
      teslaConfigured: Boolean(process.env.TESLA_CLIENT_ID),
    });
    return;
  }

  if (!hasPostgres()) {
    res.status(503).json({
      error: 'DATABASE_REQUIRED',
      message: 'Postgres DATABASE_URL is required before syncing Tesla telemetry.',
    });
    return;
  }

  if (!process.env.TESLA_CLIENT_ID) {
    res.status(503).json({
      error: 'TESLA_CONFIG_MISSING',
      message: 'TESLA_CLIENT_ID is not configured in Vercel.',
    });
    return;
  }

  let context = null;
  try {
    context = await getDefaultFleetForSession(req, res);
    if (!context?.fleet?.id) {
      res.status(401).json({ error: 'LOGIN_REQUIRED', message: 'Sign in before syncing Tesla telemetry.' });
      return;
    }

    const forceRefresh = req.query?.force === '1';
    const mode = privacyMode(req);
    if (!forceRefresh) {
      const cached = await getCachedVehicles(context.fleet.id);
      if (cached.length > 0) {
        res.status(200).json({
          response: cached.map((vehicle) => applyVehiclePrivacy(vehicle, mode)),
          postgres: hasPostgres(),
          cached: true,
          cacheTtlSeconds: RATE_LIMITS.telemetry_cache_seconds,
          warnings: [
            {
              type: 'telemetry_cache',
              message: `Using last known Tesla state cached for ${RATE_LIMITS.telemetry_cache_seconds} seconds to reduce API calls and wakes.`,
            },
          ],
          privacy: { location: mode },
        });
        return;
      }
    }

    const vehiclesPayload = await teslaRequestForSession(req, res, '/api/1/vehicles', {
      baseURL: DEFAULT_FLEET_API_BASE,
    });
    const vehicles = vehiclesPayload.response || [];
    const billing = await getBillingStatusForSession(req, res);

    if (vehicles.length > billing.coveredVehicles) {
      res.status(402).json({
        error: 'BILLING_REQUIRED',
        message: 'This OwnerFleet beta account includes the first Tesla free. Add a paid vehicle plan before syncing additional Teslas.',
        billing,
      });
      return;
    }

    const previousVehicles = await getLastKnownVehicles(context.fleet.id).catch(() => []);
    const response = await Promise.all(
      vehicles.map(async (vehicle) => {
        const previous = previousVehicles.find((item) => (
          (vehicle.vin && item.vin === vehicle.vin)
          || String(item.id) === String(vehicle.id_s || vehicle.id)
        )) || null;

        return enrichVehicleTelemetry({
          vehicle,
          previous,
          baseURL: DEFAULT_FLEET_API_BASE,
          request: (path, options) => teslaRequestForSession(req, res, path, options),
        });
      }),
    );

    await saveVehicleTelemetry(context.fleet.id, response);
    await notifyOwnerAlertsForUser(context.session.userId, context.fleet.id, { vehicles: response }).catch(() => {});
    await auditEvent({
      userId: context.session.userId,
      action: 'tesla_telemetry_synced',
      resource: 'vehicles',
      metadata: {
        vehicleCount: response.length,
        locationPrivacy: mode,
        cacheTtlSeconds: RATE_LIMITS.telemetry_cache_seconds,
      },
    }).catch(() => {});
    res.status(200).json({
      response: response.map((vehicle) => applyVehiclePrivacy(vehicle, mode)),
      postgres: hasPostgres(),
      cached: false,
      cacheTtlSeconds: RATE_LIMITS.telemetry_cache_seconds,
      privacy: { location: mode },
    });
  } catch (error) {
    if (isTransitionalTeslaStatus(error.status) && context?.fleet?.id) {
      try {
        const previous = await getLastKnownVehicles(context.fleet.id);
        if (previous.length > 0) {
          const mode = privacyMode(req);
          res.status(200).json({
            response: previous.map((vehicle) => applyVehiclePrivacy(vehicle, mode)),
            postgres: hasPostgres(),
            cached: true,
            waking: true,
            retryable: true,
            cacheTtlSeconds: RATE_LIMITS.telemetry_cache_seconds,
            warnings: [
              {
                type: 'tesla_waking',
                message: 'Tesla is still waking. Showing last known state while OwnerFleet keeps checking.',
              },
            ],
            privacy: { location: mode },
          });
          return;
        }
      } catch {
        // Fall through to the normal Tesla sync error payload.
      }
    }

    const failure = teslaSyncFailurePayload(error);
    res.status(failure.status).json(failure.body);
  }
}
