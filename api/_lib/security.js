import { getSession } from './auth.js';
import { ensureFleetSchema, query } from './db.js';

function splitEnv(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function redactEmail(email) {
  const value = String(email || '');
  const [name, domain] = value.split('@');
  if (!name || !domain) return value ? 'redacted' : '';
  return `${name.slice(0, 2)}***@${domain}`;
}

export function redactLead(row = {}) {
  return {
    id: row.id,
    name: row.name ? `${String(row.name).slice(0, 1)}***` : '',
    email: redactEmail(row.email),
    teslaCount: row.tesla_count,
    useCase: row.use_case,
    plan: row.plan,
    createdAt: row.created_at,
  };
}

export function redactFeedback(row = {}) {
  return {
    id: row.id,
    type: row.type,
    rating: row.rating,
    title: row.title,
    detail: row.detail ? '[redacted: support detail hidden]' : '',
    route: row.route,
    email: redactEmail(row.email),
    createdAt: row.created_at,
  };
}

export function roundCoordinate(value, precision = 2) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Number(number.toFixed(precision));
}

function sanitizedPrivacyCoordinate(latitude, longitude, { round = true } = {}) {
  const lat = round ? roundCoordinate(latitude) : (latitude === null || latitude === undefined || latitude === '' ? null : Number(latitude));
  const lng = round ? roundCoordinate(longitude) : (longitude === null || longitude === undefined || longitude === '' ? null : Number(longitude));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { latitude: null, longitude: null };
  if (Math.abs(lat) < 0.001 && Math.abs(lng) < 0.001) {
    return { latitude: null, longitude: null };
  }
  return { latitude: lat, longitude: lng };
}

export function privacyMode(req) {
  const requested = String(req.query?.privacy || req.headers['x-fleetos-privacy'] || '').toLowerCase();
  if (requested === 'precise') return 'precise';
  if (requested === 'rounded') return 'rounded';
  return process.env.LOCATION_PRIVACY_MODE || 'rounded';
}

export function applyVehiclePrivacy(vehicle, mode = 'rounded') {
  const precise = mode === 'precise';
  const options = { round: !precise };
  const topLevel = sanitizedPrivacyCoordinate(vehicle?.latitude, vehicle?.longitude, options);
  const drive = vehicle?.drive_state
    ? sanitizedPrivacyCoordinate(vehicle.drive_state.latitude, vehicle.drive_state.longitude, options)
    : null;
  const location = vehicle?.location_data
    ? sanitizedPrivacyCoordinate(vehicle.location_data.latitude, vehicle.location_data.longitude, options)
    : null;

  return {
    ...vehicle,
    latitude: topLevel.latitude,
    longitude: topLevel.longitude,
    drive_state: vehicle.drive_state ? {
      ...vehicle.drive_state,
      latitude: drive.latitude,
      longitude: drive.longitude,
    } : vehicle.drive_state,
    location_data: vehicle.location_data ? {
      ...vehicle.location_data,
      latitude: location.latitude,
      longitude: location.longitude,
    } : vehicle.location_data,
  };
}

export async function auditEvent({ userId = null, action, resource = null, metadata = {} }) {
  await ensureFleetSchema();
  await query(
    `insert into fleetos_audit_events (user_id, action, resource, metadata)
     values ($1, $2, $3, $4)`,
    [userId, action, resource, JSON.stringify(metadata || {})],
  );
}

export async function requireAdmin(req, res) {
  const session = await getSession(req, res, { create: false });
  if (!session?.user) {
    const error = new Error('Admin login required.');
    error.status = 401;
    throw error;
  }

  const adminEmails = splitEnv(process.env.ADMIN_EMAILS || process.env.FLEETOS_ADMIN_EMAILS);
  const adminUserIds = splitEnv(process.env.ADMIN_USER_IDS || process.env.FLEETOS_ADMIN_USER_IDS);
  const email = String(session.user.email || '').toLowerCase();
  const userId = String(session.user.externalAuthId || session.user.id || '').toLowerCase();
  const allowed = session.user.role === 'admin' || adminEmails.includes(email) || adminUserIds.includes(userId);

  if (!allowed) {
    await auditEvent({
      userId: session.userId,
      action: 'admin_denied',
      resource: 'admin',
      metadata: { email },
    }).catch(() => {});
    const error = new Error('This account is not authorized for OwnerFleet admin.');
    error.status = 403;
    throw error;
  }

  await auditEvent({
    userId: session.userId,
    action: 'admin_access',
    resource: 'admin',
    metadata: { email },
  }).catch(() => {});

  return session;
}
