// src/app/api/rooms/[roomId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateRoom, updateRoom, RoomState, ControlMode } from '@/lib/rooms';

export const dynamic = 'force-dynamic';

type JoinBody = {
  type: 'join';
  memberId: string;
  name: string;
};

type UpdateVideoBody = {
  type: 'updateVideo';
  currentIndex: number;
};

type UpdateConfigBody = {
  type: 'updateConfig';
  controlMode?: ControlMode;
  turnDurationSec?: number;
};

type Body = JoinBody | UpdateVideoBody | UpdateConfigBody;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ roomId: string }> },
) {
  const { roomId } = await context.params;
  const room = getOrCreateRoom(roomId);
  return NextResponse.json(room);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ roomId: string }> },
) {
  const body = (await req.json()) as Body;
  const { roomId } = await context.params;

  let room: RoomState;

  switch (body.type) {
    case 'join': {
      room = updateRoom(roomId, (room) => {
        const exists = room.members.some((m) => m.id === body.memberId);
        if (!exists) {
          room.members.push({ id: body.memberId, name: body.name });
        }
        if (!room.ownerId) {
          room.ownerId = body.memberId;
        }
      });
      break;
    }

    case 'updateVideo': {
      room = updateRoom(roomId, (room) => {
        const maxIndex = room.videos.length - 1;
        const idx = Math.max(0, Math.min(maxIndex, body.currentIndex));
        room.currentIndex = idx;
      });
      break;
    }

    case 'updateConfig': {
      room = updateRoom(roomId, (room) => {
        if (body.controlMode) {
          room.controlMode = body.controlMode;
          room.turnsStartAt = Date.now(); // restart turns when mode changes
        }
        if (typeof body.turnDurationSec === 'number') {
          room.turnDurationSec = Math.max(10, body.turnDurationSec); // at least 10s
        }
      });
      break;
    }

    default:
      return new NextResponse('Invalid action', { status: 400 });
  }

  return NextResponse.json(room);
}
