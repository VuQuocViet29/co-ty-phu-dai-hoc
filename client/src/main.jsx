import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';
import './style.css';

const SERVER = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
const socket = io(SERVER, { autoConnect: true, reconnection: true });
const money = n => `${Number(n || 0).toLocaleString('vi-VN')} tr`;

function App() {
  const [name,setName] = useState('');
  const [code,setCode] = useState('');
  const [room,setRoom] = useState(null);
  const [myId,setMyId] = useState(null);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const me = room?.players.find(p => p.id === myId);
  const current = room?.players.find(p => p.id === room.currentPlayerId);
  const tileById = useMemo(() => Object.fromEntries((room?.board || []).map(t => [t.id,t])), [room]);

  useEffect(() => {
    const onJoined = data => { setMyId(data.playerId); setCode(data.code); setBusy(false); setError(''); };
    const onUpdate = data => { setRoom(data); setBusy(false); };
    const onError = message => { setError(message); setBusy(false); };
    socket.on('room:joined',onJoined); socket.on('room:update',onUpdate); socket.on('error:message',onError);
    return () => { socket.off('room:joined',onJoined); socket.off('room:update',onUpdate); socket.off('error:message',onError); };
  },[]);

  const createRoom = () => { setError(''); setBusy(true); socket.emit('room:create',{name}); };
  const joinRoom = () => { setError(''); setBusy(true); socket.emit('room:join',{name,code}); };
  const isMyTurn = room?.status === 'playing' && room.currentPlayerId === myId;
  const pending = room?.pending;
  const pendingTile = pending ? tileById[pending.tileId] : null;

  if (!room) return <main className="landing"><div className="hero"><div className="logo">🎓</div><p className="eyebrow">MULTIPLAYER • 2–6 NGƯỜI</p><h1>CỜ TỶ PHÚ<br/><span>ĐẠI HỌC</span></h1><p className="sub">Săn trường – gom tài sản – khiến hội bạn phá sản.</p></div><section className="join-card"><label>Tên người chơi</label><input value={name} maxLength={18} onChange={e=>setName(e.target.value)} placeholder="Ví dụ: Việt"/><button disabled={!name.trim() || busy} onClick={createRoom} className="primary">＋ Tạo phòng mới</button><div className="or">HOẶC THAM GIA PHÒNG</div><label>Mã phòng</label><div className="join-row"><input value={code} maxLength={6} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="ABC123"/><button disabled={!name.trim() || code.trim().length!==6 || busy} onClick={joinRoom}>Vào phòng</button></div>{error && <p className="error">{error}</p>}<p className="hint">Mỗi người chơi dùng một thiết bị riêng. Chia sẻ mã phòng cho bạn bè ở bất cứ đâu.</p></section><footer>Phiên bản thử nghiệm 0.1 • Chưa phải máy chủ phát hành công khai</footer></main>;

  return <main className="game-shell"><header className="topbar"><div><span className="mini-logo">🎓</span><b>CỜ TỶ PHÚ ĐẠI HỌC</b></div><div className="room-pill">PHÒNG <strong>{room.code}</strong><button onClick={()=>navigator.clipboard?.writeText(room.code)}>Sao chép</button></div></header>
    <div className="game-layout"><section className="board-panel"><div className="board-head"><div><p className="eyebrow">BÀN CỜ 48 Ô</p><h2>{room.status==='lobby'?'Phòng chờ':room.status==='finished'?'Ván đấu kết thúc':'Cuộc đua giành giảng đường'}</h2></div><span className={`status ${room.status}`}>{room.status==='lobby'?'ĐANG CHỜ':room.status==='playing'?'ĐANG CHƠI':'KẾT THÚC'}</span></div>
      <div className="board-grid"><div className="board-center"><div className="center-mark">🎓</div><h2>ĐẠI HỌC<br/>ĐẠI CHIẾN</h2><p>Đất của ai – người đó thắng?</p><div className="center-players">{room.players.map(p=><span key={p.id} className={`player-dot c${p.colorIndex}`} title={p.name}>{p.name.slice(0,1).toUpperCase()}</span>)}</div><small>{room.status==='lobby'?'Đợi đủ đồng đội để khai cuộc':current?`Đến lượt: ${current.name}`:'Ván chơi đã hoàn tất'}</small></div>{room.board.map(tile=><div key={tile.id} className={`tile tile-${tile.id} ${tile.type}`}><small>{tile.id}</small><b>{tile.name}</b>{tile.price && <span>{tile.price} tr</span>}{room.players.filter(p=>p.position===tile.id).map(p=><i key={p.id} className={`pawn c${p.colorIndex}`} title={p.name}>{p.name.slice(0,1)}</i>)}{room.players.find(p=>p.id===room.ownership[tile.id]) && <em>● {room.players.find(p=>p.id===room.ownership[tile.id]).name}</em>}</div>)}</div>
    </section><aside className="sidebar"><section className="side-card"><div className="side-title"><h3>Người chơi</h3><span>{room.players.length}/6</span></div>{room.players.map(p=><div className={`player-row ${p.id===room.currentPlayerId?'active':''}`} key={p.id}><span className={`avatar c${p.colorIndex}`}>{p.name.slice(0,1).toUpperCase()}</span><div className="player-info"><b>{p.name} {p.id===room.hostId?'👑':''} {p.id===myId?'(Bạn)':''}</b><small>{p.bankrupt?'Đã phá sản':p.connected?'Đang kết nối':'Mất kết nối'}</small></div><strong>{money(p.cash)}</strong></div>)}</section>
      {room.status==='lobby' && <section className="side-card lobby-actions"><h3>Phòng chờ</h3><p>Gửi mã <b>{room.code}</b> cho bạn bè để họ tham gia. Cần ít nhất 2 người.</p>{myId===room.hostId?<button className="primary" disabled={room.players.length<2} onClick={()=>socket.emit('room:start')}>Bắt đầu ván chơi</button>:<div className="waiting">⏳ Đang chờ chủ phòng bắt đầu…</div>}</section>}
      {room.status==='playing' && <section className="side-card turn-card"><p className="eyebrow">LƯỢT HIỆN TẠI</p><h3>{current?.name || '—'}</h3>{isMyTurn?<><button className="primary roll" disabled={!!pending} onClick={()=>socket.emit('game:roll')}>🎲 ĐỔ XÚC XẮC</button>{pending && pending.playerId===myId && <div className="pending"><b>Đất chưa có chủ!</b><p>{pendingTile?.name} · {money(pending.price)}</p><div className="action-row"><button className="primary" onClick={()=>socket.emit('game:buy')}>Mua đất</button><button className="secondary" onClick={()=>socket.emit('game:pass')}>Bỏ qua</button></div></div>}{!pending && <button className="text-button" onClick={()=>socket.emit('game:end-turn')}>Kết thúc lượt</button>}</>:<p className="waiting">Đang chờ người chơi thực hiện lượt…</p>}</section>}
      <section className="side-card"><div className="side-title"><h3>Nhật ký ván đấu</h3><span>LIVE</span></div><div className="logs">{room.log.slice().reverse().map(item=><p key={item.id}>{item.message}</p>)}</div></section>
    </aside></div><div className="mobile-note">Game đang đồng bộ trực tuyến. Đừng đóng tab nếu muốn tiếp tục lượt chơi.</div>
    {room.status==='finished' && <div className="winner-banner">🏆 VÁN ĐẤU KẾT THÚC — {room.players.filter(p=>!p.bankrupt).map(p=>p.name).join(', ') || 'Không có người thắng'}</div>}
  </main>;
}

createRoot(document.getElementById('root')).render(<App/>);
