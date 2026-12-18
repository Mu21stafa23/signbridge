import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type Entry = { ts: number; data: unknown };
// In-memory room bus. Works on a single server instance (fine for demo /
// small deployments); swap for Redis/Pusher for multi-instance scale.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const g = globalThis as any;
if (!g.__sbRooms) g.__sbRooms = new Map<string, Entry[]>();
const rooms: Map<string, Entry[]> = g.__sbRooms;

function prune(room: string) {
  const cutoff = Date.now() - 10 * 60 * 1000;
  const list = (rooms.get(room) ?? []).filter((e) => e.ts > cutoff);
  rooms.set(room, list);
  return list;
}

export async function POST(req: NextRequest) {
  const { room, data } = await req.json();
  if (!room || !data) return NextResponse.json({ ok: false }, { status: 400 });
  const list = prune(String(room));
  list.push({ ts: Date.now(), data });
  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest) {
  const room = req.nextUrl.searchParams.get("room") ?? "";
  const since = Number(req.nextUrl.searchParams.get("since") ?? 0);
  const list = prune(room).filter((e) => e.ts > since);
  return NextResponse.json({ messages: list, now: Date.now() });
}
