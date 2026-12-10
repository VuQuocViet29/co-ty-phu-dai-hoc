import express from 'express';
import cors from 'cors';
import http from 'node:http';
import { Server } from 'socket.io';
import { randomInt, randomUUID } from 'node:crypto';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') ?? '*' }));
app.get('/health', (_req, res) => res.json({ ok: true, service: 'co-ty-phu-dai-hoc' }));
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: process.env.CLIENT_ORIGIN?.split(',') ?? '*', methods: ['GET', 'POST'] } });
const rooms = new Map();
const START_CASH = 1500;
const BOARD_SIZE = 48;

const board = [
  {id:0,name:'Khai giảng',type:'start'},
  {id:1,name:'ĐH Mỏ - Địa chất',type:'property',price:60,rent:6,color:'brown'},
  {id:2,name:'Khí vận',type:'chance'},
  {id:3,name:'ĐH Thủy lợi',type:'property',price:60,rent:6,color:'brown'},
  {id:4,name:'Cơ hội',type:'chance'},
  {id:5,name:'Đóng học phí',type:'tax',amount:200},
  {id:6,name:'Bến xe Mỹ Đình',type:'station',price:200},
  {id:7,name:'ĐH Công đoàn',type:'property',price:100,rent:10,color:'lightblue'},
  {id:8,name:'Cơ hội',type:'chance'},
  {id:9,name:'ĐH Lâm nghiệp',type:'property',price:100,rent:10,color:'lightblue'},
  {id:10,name:'Royal City',type:'estate',price:250,rent:40},
  {id:11,name:'HV Nông nghiệp Việt Nam',type:'property',price:120,rent:12,color:'lightblue'},
  {id:12,name:'Phòng thi lại',type:'jail'},
  {id:13,name:'ĐH Hà Nội',type:'property',price:140,rent:14,color:'pink'},
  {id:14,name:'Vinhomes Smart City',type:'estate',price:250,rent:40},
  {id:15,name:'HV Báo chí và Tuyên truyền',type:'property',price:140,rent:14,color:'pink'},
  {id:16,name:'Khí vận',type:'chance'},
  {id:17,name:'ĐH Văn hóa Hà Nội',type:'property',price:160,rent:16,color:'pink'},
  {id:18,name:'Bến xe Giáp Bát',type:'station',price:200},
  {id:19,name:'ĐH Công nghiệp Hà Nội',type:'property',price:180,rent:18,color:'orange'},
  {id:20,name:'Khí vận',type:'chance'},
  {id:21,name:'ĐH Giao thông Vận tải',type:'property',price:180,rent:18,color:'orange'},
  {id:22,name:'Cơ hội',type:'chance'},
  {id:23,name:'ĐH Xây dựng Hà Nội',type:'property',price:200,rent:20,color:'orange'},
  {id:24,name:'Sân trường: nghỉ ngơi',type:'free'},
  {id:25,name:'ĐH Sư phạm Hà Nội',type:'property',price:220,rent:22,color:'red'},
  {id:26,name:'Cơ hội',type:'chance'},
  {id:27,name:'ĐH Luật Hà Nội',type:'property',price:220,rent:22,color:'red'},
  {id:28,name:'Khí vận',type:'chance'},
  {id:29,name:'HV Ngân hàng',type:'property',price:240,rent:24,color:'red'},
  {id:30,name:'Bến xe Yên Nghĩa',type:'station',price:200},
  {id:31,name:'ĐH Bách khoa TP.HCM',type:'property',price:260,rent:26,color:'yellow'},
  {id:32,name:'Vòng quay may mắn',type:'wheel'},
  {id:33,name:'ĐH Đà Nẵng',type:'property',price:260,rent:26,color:'yellow'},
  {id:34,name:'Starlake Tây Hồ Tây',type:'estate',price:250,rent:40},
  {id:35,name:'ĐH Cần Thơ',type:'property',price:280,rent:28,color:'yellow'},
  {id:36,name:'Quay cóp: đi thi lại',type:'gotojail'},
  {id:37,name:'ĐH Kinh tế Quốc dân',type:'property',price:300,rent:30,color:'green'},
  {id:38,name:'HV Ngoại giao',type:'property',price:300,rent:30,color:'green'},
  {id:39,name:'Khí vận',type:'chance'},
  {id:40,name:'Ciputra',type:'estate',price:250,rent:40},
  {id:41,name:'ĐH Y Hà Nội',type:'property',price:320,rent:32,color:'green'},
  {id:42,name:'Bến xe Sơn Tây',type:'station',price:200},
  {id:43,name:'Cơ hội',type:'chance'},
  {id:44,name:'ĐH Ngoại thương',type:'property',price:360,rent:36,color:'darkblue'},
  {id:45,name:'Cơ hội',type:'chance'},
  {id:46,name:'Phí gửi xe',type:'tax',amount:100},
  {id:47,name:'ĐH Bách khoa Hà Nội',type:'property',price:400,rent:40,color:'darkblue'}
];

function publicRoom(room) {
  return {
    code: room.code, hostId: room.hostId, status: room.status,
    players: [...room.players.values()].map(({ socketId, ...p }) => ({ ...p, connected: Boolean(socketId) })),
    currentPlayerId: room.currentPlayerId, board, ownership: { ...room.ownership }, log: room.log.slice(-12), pending: room.pending
  };
}
function emitRoom(room) { io.to(room.code).emit('room:update', publicRoom(room)); }
function addLog(room, message) { room.log.push({ id: randomUUID(), message, at: Date.now() }); }
function nextActive(room, fromId) {
  const ids = [...room.players.keys()];
  if (!ids.length) return;
  let index = ids.indexOf(fromId);
  for (let i = 1; i <= ids.length; i++) {
    const candidate = ids[(index + i) % ids.length];
    const p = room.players.get(candidate);
    if (p && !p.bankrupt) return candidate;
  }
}
function movePlayer(room, player, steps) {
  const old = player.position;
  player.position = (old + steps) % BOARD_SIZE;
  if (old + steps >= BOARD_SIZE) { player.cash += 200; addLog(room, `${player.name} đi qua Khai giảng và nhận 200 tr.`); }
  const tile = board[player.position];
  addLog(room, `${player.name} đến ô ${tile.name}.`);
  if (tile.type === 'tax') { player.cash -= tile.amount; room.bank += tile.amount; addLog(room, `${player.name} nộp ${tile.amount} tr.`); }
  if (tile.type === 'gotojail') { player.position = 12; player.inJail = true; player.jailTurns = 0; addLog(room, `${player.name} phải vào phòng thi lại.`); }
  if (tile.type === 'property' || tile.type === 'station' || tile.type === 'estate') {
    const ownerId = room.ownership[tile.id];
    if (!ownerId) room.pending = { type: 'purchase', playerId: player.id, tileId: tile.id, price: tile.price };
    else if (ownerId !== player.id) {
      const owner = room.players.get(ownerId);
      if (owner && !owner.bankrupt) {
        let rent = tile.rent ?? 25;
        if (tile.type === 'station') {
          const count = Object.entries(room.ownership).filter(([id, owner]) => owner === ownerId && board[Number(id)].type === 'station').length;
          rent = [0,25,50,100,200][count] ?? 25;
        } else if (tile.type === 'estate') {
          const count = Object.entries(room.ownership).filter(([id, owner]) => owner === ownerId && board[Number(id)].type === 'estate').length;
          rent = [0,40,80,160,320][count] ?? 40;
        }
        const paid = Math.min(player.cash, rent);
        player.cash -= paid; owner.cash += paid;
        addLog(room, `${player.name} trả ${paid} tr tiền thuê cho ${owner.name}.`);
        if (player.cash <= 0) { player.bankrupt = true; addLog(room, `${player.name} đã phá sản!`); }
      }
    }
  }
}
function finishTurn(room, player) {
  room.pending = null;
  room.currentPlayerId = nextActive(room, player.id);
  if (!room.currentPlayerId) room.status = 'finished';
  const alive = [...room.players.values()].filter(p => !p.bankrupt);
  if (alive.length <= 1) { room.status = 'finished'; addLog(room, `${alive[0]?.name ?? 'Không có ai'} chiến thắng!`); }
  emitRoom(room);
}

io.on('connection', socket => {
  socket.on('room:create', ({ name }) => {
    const clean = String(name || '').trim().slice(0, 18);
    if (!clean) return socket.emit('error:message', 'Nhập tên trước khi tạo phòng.');
    let code;
    do { code = randomInt(0, 36 ** 6).toString(36).toUpperCase().padStart(6, '0'); } while (rooms.has(code));
    const player = { id: randomUUID(), name: clean, socketId: socket.id, cash: START_CASH, position: 0, colorIndex: 0, bankrupt: false, inJail: false, jailTurns: 0, doubles: 0 };
    const room = { code, hostId: player.id, status: 'lobby', players: new Map([[player.id, player]]), currentPlayerId: null, ownership: {}, bank: 0, pending: null, log: [] };
    rooms.set(code, room); socket.join(code); socket.data.roomCode = code; socket.data.playerId = player.id;
    addLog(room, `${clean} đã tạo phòng.`); socket.emit('room:joined', { playerId: player.id, code }); emitRoom(room);
  });

  socket.on('room:join', ({ code, name }) => {
    const room = rooms.get(String(code || '').trim().toUpperCase());
    const clean = String(name || '').trim().slice(0, 18);
    if (!room) return socket.emit('error:message', 'Không tìm thấy phòng. Kiểm tra lại ID nhé.');
    if (!clean) return socket.emit('error:message', 'Nhập tên trước khi vào phòng.');
    if (room.status !== 'lobby') return socket.emit('error:message', 'Ván chơi đã bắt đầu, không thể tham gia.');
    if (room.players.size >= 6) return socket.emit('error:message', 'Phòng đã đủ 6 người.');
    const player = { id: randomUUID(), name: clean, socketId: socket.id, cash: START_CASH, position: 0, colorIndex: room.players.size, bankrupt: false, inJail: false, jailTurns: 0, doubles: 0 };
    room.players.set(player.id, player); socket.join(room.code); socket.data.roomCode = room.code; socket.data.playerId = player.id;
    addLog(room, `${clean} đã tham gia phòng.`); socket.emit('room:joined', { playerId: player.id, code: room.code }); emitRoom(room);
  });

  socket.on('room:start', () => {
    const room = rooms.get(socket.data.roomCode); if (!room) return;
    if (room.hostId !== socket.data.playerId) return socket.emit('error:message', 'Chỉ chủ phòng mới được bắt đầu.');
    if (room.status !== 'lobby' || room.players.size < 2) return socket.emit('error:message', 'Cần ít nhất 2 người và phòng chưa bắt đầu.');
    room.status = 'playing'; room.currentPlayerId = room.players.keys().next().value;
    addLog(room, 'Ván chơi bắt đầu! Chúc may mắn.'); emitRoom(room);
  });

  socket.on('game:roll', () => {
    const room = rooms.get(socket.data.roomCode); if (!room || room.status !== 'playing') return;
    const player = room.players.get(socket.data.playerId);
    if (!player || room.currentPlayerId !== player.id || room.pending) return socket.emit('error:message', 'Chưa đến lượt hoặc đang có thao tác cần xử lý.');
    const d1 = randomInt(1,7), d2 = randomInt(1,7), isDouble = d1 === d2;
    if (player.inJail) {
      player.jailTurns++;
      if (!isDouble && player.jailTurns < 3) { addLog(room, `${player.name} đổ ${d1}+${d2}, chưa ra khỏi phòng thi lại.`); finishTurn(room, player); return; }
      if (!isDouble) { if (player.cash < 50) { player.bankrupt = true; addLog(room, `${player.name} không đủ 50 tr để ra khỏi phòng thi lại và phá sản.`); finishTurn(room, player); return; } player.cash -= 50; room.bank += 50; }
      player.inJail = false; player.jailTurns = 0; addLog(room, `${player.name} đã ra khỏi phòng thi lại.`);
    }
    if (isDouble) player.doubles++; else player.doubles = 0;
    if (player.doubles >= 3) { player.position = 12; player.inJail = true; player.jailTurns = 0; player.doubles = 0; addLog(room, `${player.name} ra đôi 3 lần liên tiếp và phải thi lại.`); finishTurn(room, player); return; }
    addLog(room, `${player.name} đổ được ${d1} và ${d2}.`);
    movePlayer(room, player, d1+d2);
    room.lastRoll = { playerId: player.id, dice: [d1,d2], isDouble };
    if (!room.pending && (!isDouble || player.inJail)) finishTurn(room, player); else emitRoom(room);
  });

  socket.on('game:buy', () => {
    const room = rooms.get(socket.data.roomCode); if (!room || !room.pending || room.pending.type !== 'purchase') return;
    const player = room.players.get(socket.data.playerId), pending = room.pending;
    if (!player || pending.playerId !== player.id || room.currentPlayerId !== player.id) return socket.emit('error:message', 'Không phải lượt mua của bạn.');
    if (player.cash < pending.price) return socket.emit('error:message', 'Bạn không đủ tiền mua ô này.');
    player.cash -= pending.price; room.ownership[pending.tileId] = player.id;
    addLog(room, `${player.name} mua ${board[pending.tileId].name} với giá ${pending.price} tr.`);
    const wasDouble = room.lastRoll?.isDouble; room.pending = null;
    if (!wasDouble) finishTurn(room, player); else emitRoom(room);
  });
  socket.on('game:pass', () => {
    const room = rooms.get(socket.data.roomCode); if (!room || !room.pending || room.pending.type !== 'purchase') return;
    const player = room.players.get(socket.data.playerId);
    if (!player || room.pending.playerId !== player.id) return;
    addLog(room, `${player.name} bỏ qua quyền mua ${board[room.pending.tileId].name}. (Đấu giá sẽ được bổ sung ở bước tiếp theo.)`);
    finishTurn(room, player);
  });
  socket.on('game:end-turn', () => {
    const room = rooms.get(socket.data.roomCode); if (!room || room.status !== 'playing' || room.pending) return;
    const player = room.players.get(socket.data.playerId);
    if (!player || room.currentPlayerId !== player.id) return;
    finishTurn(room, player);
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.roomCode); if (!room) return;
    const player = room.players.get(socket.data.playerId); if (player) { player.socketId = null; addLog(room, `${player.name} mất kết nối.`); emitRoom(room); }
  });
});

const PORT = Number(process.env.PORT || 3001);
httpServer.listen(PORT, () => console.log(`Cờ tỷ phú đại học server listening on ${PORT}`));
