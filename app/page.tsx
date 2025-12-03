// src/app/page.tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

export default function HomePage() {
  const router = useRouter();
  const [roomId, setRoomId] = useState('');

  const createRoom = () => {
    const id = randomId();
    router.push(`/room/${id}`);
  };

  const joinRoom = () => {
    if (!roomId.trim()) return;
    router.push(`/room/${roomId.trim()}`);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
      <div className="w-full max-w-md space-y-6 p-8 bg-slate-800 rounded-2xl shadow-lg">
        <h1 className="text-2xl font-bold text-center">
          Collaborative Short-Video Watch
        </h1>

        <button
          onClick={createRoom}
          className="w-full rounded-xl px-4 py-3 font-semibold bg-white text-slate-900 hover:bg-slate-200 transition"
        >
          Create new room
        </button>

        <div className="h-px bg-slate-700" />

        <div className="space-y-3">
          <label className="block text-sm font-medium">
            Join existing room
          </label>
          <input
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            placeholder="Enter room ID"
            className="w-full rounded-xl px-3 py-2 bg-slate-900 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <button
            onClick={joinRoom}
            className="w-full rounded-xl px-4 py-2 font-semibold bg-sky-500 text-white hover:bg-sky-400 transition"
          >
            Join
          </button>
        </div>
      </div>
    </main>
  );
}
