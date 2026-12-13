import { randomUUID } from 'node:crypto';
import { AccessToken } from 'livekit-server-sdk';

export const runtime = 'nodejs';

type TokenRequest = { room?: unknown; name?: unknown };

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const tokenRequest = body as TokenRequest | null;
  const room = typeof tokenRequest?.room === 'string' ? tokenRequest.room.trim() : '';
  const name = typeof tokenRequest?.name === 'string' ? tokenRequest.name.trim().slice(0, 32) : '';
  if (!/^[a-z0-9-]{1,24}$/i.test(room) || !name) {
    return Response.json({ error: 'A valid room code and name are required.' }, { status: 400 });
  }

  const url = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!url || !apiKey || !apiSecret) {
    return Response.json({ error: 'LiveKit is not configured on the server.' }, { status: 503 });
  }

  const token = new AccessToken(apiKey, apiSecret, {
    identity: randomUUID(),
    name,
    ttl: '1h',
  });
  token.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true });

  return Response.json({ url, token: await token.toJwt() }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
