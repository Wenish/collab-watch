// src/app/room/[roomId]/page.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import type { RoomState, ControlMode } from '@/lib/rooms';

type ClientRoomState = RoomState;

function ensureClientId(): string | null {
  if (typeof window === 'undefined') return null;
  let id = window.localStorage.getItem('collab-client-id');
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem('collab-client-id', id);
  }
  return id;
}

export default function RoomPage() {
  const { roomId } = useParams() as { roomId: string };
  const [clientId, setClientId] = useState<string | null>(null);
  const [room, setRoom] = useState<ClientRoomState | null>(null);
  const [loading, setLoading] = useState(true);
  const [controlMode, setControlMode] = useState<ControlMode>('single');
  const [turnDurationSec, setTurnDurationSec] = useState(10);

  // 1) Init client ID
  useEffect(() => {
    const id = ensureClientId();
    setClientId(id);
  }, []);

  // 2) Join room once we have client ID
  useEffect(() => {
    if (!clientId || !roomId) return;

    const join = async () => {
      await fetch(`/api/rooms/${roomId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'join',
          memberId: clientId,
          name: 'Guest-' + clientId.slice(0, 4),
        }),
      });
    };
    join();
  }, [clientId, roomId]);

  // 3) Poll room state
  useEffect(() => {
    if (!roomId) return;
    let cancel = false;

    const fetchState = async () => {
      try {
        const res = await fetch(`/api/rooms/${roomId}`);
        const data = (await res.json()) as ClientRoomState;
        if (!cancel) {
          setRoom(data);
          setControlMode(data.controlMode);
          setTurnDurationSec(data.turnDurationSec);
          setLoading(false);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchState();
    const interval = setInterval(fetchState, 1000); // 1s polling

    return () => {
      cancel = true;
      clearInterval(interval);
    };
  }, [roomId]);

  // Compute current controller (for UI only)
  const activeControllerId = useMemo(() => {
    if (!room || room.members.length === 0) return null;

    if (room.controlMode === 'single') {
      return room.ownerId ?? room.members[0].id;
    }

    const elapsedSec = (Date.now() - room.turnsStartAt) / 1000;
    const turnIndex = Math.floor(elapsedSec / room.turnDurationSec);
    const idx = ((turnIndex % room.members.length) + room.members.length) % room.members.length;
    return room.members[idx].id;
  }, [room]);

  const canControl = clientId && activeControllerId === clientId;
  const me = room?.members.find((m) => m.id === clientId) ?? null;

  const currentVideo = room ? room.videos[room.currentIndex] : null;

  const toYouTubeEmbedSrc = (url: string | undefined) => {
    if (!url) return '';
    try {
      const u = new URL(url);
      const buildEmbed = (id: string) => {
        const params = new URLSearchParams({
          autoplay: '1',
          mute: '0', // autoplay usually requires muted
          playsinline: '1',
          rel: '0',
          modestbranding: '1',
          enablejsapi: '0',
        });
        return `https://www.youtube.com/embed/${id}?${params.toString()}`;
      };
      // shorts path
      if (u.hostname.includes('youtube.com') && u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.split('/')[2] || '';
        return buildEmbed(id);
      }
      // youtu.be short link
      if (u.hostname === 'youtu.be') {
        const id = u.pathname.replace('/', '');
        return buildEmbed(id);
      }
      // fallback: if it's already an embed or watch?v=ID
      if (u.hostname.includes('youtube.com')) {
        const vid = u.searchParams.get('v');
        if (vid) return buildEmbed(vid);
      }
      return url;
    } catch {
      return url;
    }
  };

  const sendVideoUpdate = async (newIndex: number) => {
    if (!room) return;
    await fetch(`/api/rooms/${roomId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'updateVideo',
        currentIndex: newIndex,
      }),
    });
  };

  const handlePrev = () => {
    if (!room || !canControl) return;
    const idx = (room.currentIndex - 1 + room.videos.length) % room.videos.length;
    sendVideoUpdate(idx);
  };

  const handleNext = () => {
    if (!room || !canControl) return;
    const idx = (room.currentIndex + 1) % room.videos.length;
    sendVideoUpdate(idx);
  };

  const saveConfig = async () => {
    await fetch(`/api/rooms/${roomId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'updateConfig',
        controlMode,
        turnDurationSec,
      }),
    });
  };

  if (loading || !room) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="text-lg">Loading room...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-900 text-white flex flex-col items-center py-8 px-4">
      <div className="w-full max-w-5xl space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">Room: {room.id}</h1>
            <p className="text-sm text-slate-400">
              You are {me ? me.name : 'an anonymous viewer'}.
            </p>
          </div>
          <div className="text-sm text-right">
            <div>
              Mode:{' '}
              <span className="font-semibold">
                {room.controlMode === 'single' ? 'Single controller' : 'Turn-based'}
              </span>
            </div>
            <div>
              Controller:{' '}
              <span className="font-semibold">
                {activeControllerId
                  ? room.members.find((m) => m.id === activeControllerId)?.name ?? 'Unknown'
                  : '—'}
              </span>
            </div>
          </div>
        </header>

        {/* Main viewer */}
        <section className="grid md:grid-cols-[2fr,1fr] gap-6">
          <div className="space-y-4">
            <div className="relative aspect-video bg-black rounded-2xl overflow-hidden">
              {currentVideo ? (
                <iframe
                  className="w-full h-full"
                  src={toYouTubeEmbedSrc(currentVideo.url)}
                  title={currentVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              ) : (
                <div className="flex items-center justify-center w-full h-full text-center">
                  <div>
                    <div className="text-lg font-semibold mb-2">No video</div>
                    <div className="text-xs text-slate-400">Add some Shorts to the list</div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-4">
              <button
                onClick={handlePrev}
                disabled={!canControl}
                className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40"
              >
                ◀ Prev
              </button>
              <div className="text-sm text-slate-400">
                {room.currentIndex + 1} / {room.videos.length}
              </div>
              <button
                onClick={handleNext}
                disabled={!canControl}
                className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40"
              >
                Next ▶
              </button>
            </div>

            {!canControl && (
              <p className="text-xs text-amber-400">
                You can&apos;t control playback right now – wait for your turn or switch mode.
              </p>
            )}
          </div>

          {/* Sidebar: members + settings */}
          <div className="space-y-4">
            <div className="p-4 bg-slate-800 rounded-2xl">
              <h2 className="font-semibold mb-2">People in this room</h2>
              <ul className="space-y-1 text-sm">
                {room.members.map((m) => (
                  <li key={m.id} className="flex items-center justify-between">
                    <span>
                      {m.name}
                      {m.id === room.ownerId && (
                        <span className="ml-1 text-[10px] px-1 py-0.5 rounded bg-slate-700">
                          owner
                        </span>
                      )}
                      {m.id === activeControllerId && (
                        <span className="ml-1 text-[10px] px-1 py-0.5 rounded bg-sky-600">
                          controlling
                        </span>
                      )}
                      {m.id === clientId && (
                        <span className="ml-1 text-[10px] px-1 py-0.5 rounded bg-emerald-600">
                          you
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-slate-800 rounded-2xl space-y-3">
              <h2 className="font-semibold">Control settings</h2>

              <div className="space-y-2 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="mode"
                    value="single"
                    checked={controlMode === 'single'}
                    onChange={() => setControlMode('single')}
                  />
                  <span>Single controller (room owner only)</span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="mode"
                    value="turns"
                    checked={controlMode === 'turns'}
                    onChange={() => setControlMode('turns')}
                  />
                  <span>Take turns controlling</span>
                </label>

                {controlMode === 'turns' && (
                  <div className="flex items-center gap-2">
                    <span>Turn length:</span>
                    <input
                      type="number"
                      min={10}
                      value={turnDurationSec}
                      onChange={(e) => setTurnDurationSec(Number(e.target.value))}
                      className="w-20 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs"
                    />
                    <span>s</span>
                  </div>
                )}
              </div>

              <button
                onClick={saveConfig}
                className="w-full mt-2 px-4 py-2 rounded-xl bg-sky-500 text-sm font-semibold hover:bg-sky-400"
              >
                Save settings (anyone)
              </button>

              <p className="text-[11px] text-slate-400 mt-1">
                In turn-based mode, control jumps to the next person every{' '}
                {room.turnDurationSec} seconds, based on when the mode was last changed.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
