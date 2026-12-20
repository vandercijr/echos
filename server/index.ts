import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { Room } from './room.js';
import { ClientMsg } from './protocol.js';

const PORT = Number(process.env.PORT) || 3001;
const rooms = new Map<string, Room>();
const clientRoom = new Map<WebSocket, Room>();

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function send(ws: WebSocket, msg: Record<string, unknown>): void {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

const server = createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('ECHOS server');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let msg: ClientMsg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    switch (msg.type) {
      case 'create': {
        let code: string;
        do { code = generateCode(); } while (rooms.has(code));

        const room = new Room(code);
        rooms.set(code, room);

        const team = room.addParticipant(ws, msg.name);
        clientRoom.set(ws, room);

        send(ws, { type: 'room_created', code });
        send(ws, { type: 'waiting', code });
        console.log(`Room ${code} created by ${msg.name} (${team})`);
        break;
      }

      case 'join': {
        const room = rooms.get(msg.room.toUpperCase());
        if (!room) {
          send(ws, { type: 'error', msg: 'Room not found' });
          return;
        }
        if (room.isFull()) {
          send(ws, { type: 'error', msg: 'Room is full' });
          return;
        }

        const team = room.addParticipant(ws, msg.name);
        clientRoom.set(ws, room);

        send(ws, { type: 'player_joined', name: msg.name, team });

        console.log(`${msg.name} joined room ${msg.room} (${team})`);

        if (room.isFull()) {
          room.start();
          console.log(`Room ${msg.room} started`);
        }
        break;
      }

      case 'input': {
        const room = clientRoom.get(ws);
        if (room) {
          room.handleInput(ws, msg.dir, msg.switchPlayer);
        }
        break;
      }
    }
  });

  ws.on('close', () => {
    const room = clientRoom.get(ws);
    if (room) {
      const empty = room.removeParticipant(ws);
      clientRoom.delete(ws);
      if (empty) {
        rooms.delete(room.code);
        console.log(`Room ${room.code} destroyed`);
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`ECHOS server listening on port ${PORT}`);
});
