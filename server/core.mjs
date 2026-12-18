import crypto from 'node:crypto';
import { AccessToken } from 'livekit-server-sdk';

export const roomPattern = /^[a-zA-Z0-9_-]{3,48}$/;
const nameMaxLength = 40;

function env(name) {
  return (process.env[name] || '').trim();
}

export function isConfigured() {
  return Boolean(env('LIVEKIT_URL') && env('LIVEKIT_API_KEY') && env('LIVEKIT_API_SECRET'));
}

export function getPublicConfig() {
  return { configured: isConfigured(), url: env('LIVEKIT_URL') || null };
}

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function mintToken(roomRaw, nameRaw) {
  if (!isConfigured()) {
    throw httpError(
      'LiveKit is not configured. Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET.',
      503,
    );
  }

  const room = String(roomRaw || '').trim();
  const name = String(nameRaw || '').trim().slice(0, nameMaxLength);

  if (!roomPattern.test(room)) {
    throw httpError('Room codes must be 3–48 letters, numbers, dashes or underscores.', 400);
  }
  if (!name) {
    throw httpError('Please enter your name.', 400);
  }

  const identity = `${crypto.randomUUID()}-${Date.now().toString(36)}`;
  const token = new AccessToken(env('LIVEKIT_API_KEY'), env('LIVEKIT_API_SECRET'), {
    identity,
    name,
    ttl: '2h',
  });
  token.addGrant({
    roomJoin: true,
    room,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  return {
    token: await token.toJwt(),
    url: env('LIVEKIT_URL'),
    room,
    name,
  };
}
