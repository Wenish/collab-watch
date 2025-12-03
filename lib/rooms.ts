// src/lib/rooms.ts
export type ControlMode = 'single' | 'turns';

export type RoomMember = {
  id: string;
  name: string;
};

export type RoomState = {
  id: string;
  videos: { id: string; title: string; url: string }[];
  currentIndex: number;
  controlMode: ControlMode;
  turnDurationSec: number;     // only used for 'turns'
  turnsStartAt: number;        // timestamp ms
  members: RoomMember[];
  ownerId: string | null;
};

const rooms = new Map<string, RoomState>();

function createDefaultRoom(id: string): RoomState {
  const now = Date.now();
  return {
    id,
    currentIndex: 0,
    controlMode: 'single',
    turnDurationSec: 180, // 3 minutes
    turnsStartAt: now,
    ownerId: null,
    members: [],
    // Example YouTube Shorts — replace with your own list
    // Accepts formats like:
    // - https://youtube.com/shorts/VIDEO_ID
    // - https://www.youtube.com/shorts/VIDEO_ID
    // - https://youtu.be/VIDEO_ID
    videos: [
      { id: 's1', title: 'Cat Short', url: 'https://youtube.com/shorts/2Vv-BfVoq4g' },
      { id: 's3', title: 'Cooking Short', url: 'https://www.youtube.com/shorts/M7lc1UVf-VE' },
      { id: 's2', title: 'Parkour Short', url: 'https://youtu.be/dQw4w9WgXcQ' },
    ],
  };
}

export function getOrCreateRoom(id: string): RoomState {
  let room = rooms.get(id);
  if (!room) {
    room = createDefaultRoom(id);
    rooms.set(id, room);
  }
  return room;
}

export function updateRoom(id: string, updater: (room: RoomState) => void): RoomState {
  const room = getOrCreateRoom(id);
  updater(room);
  rooms.set(id, room);
  return room;
}
