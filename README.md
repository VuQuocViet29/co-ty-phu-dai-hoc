# Cờ tỷ phú đại học — Multiplayer starter

Bản khởi đầu cho game online nhiều người: tạo phòng, tham gia bằng mã 6 ký tự, phòng chờ, bàn cờ 48 ô, đồng bộ trạng thái qua Socket.IO, lượt chơi, xúc xắc, mua đất và tiền thuê cơ bản.

> Đây là prototype kỹ thuật để phát triển tiếp, chưa phải bản phát hành công khai. Một số luật trong bản thiết kế chưa được triển khai: đấu giá thật, thẻ Cơ hội/Khí vận, vòng quay, xây cơ sở, thế chấp, lưu trữ bền vững, xác thực và chống gian lận đầy đủ. Bản đồ ô hiện dùng dữ liệu giá/tiền thuê mẫu cho các ô chưa được cấu hình chi tiết.

## Yêu cầu
- Node.js 20 trở lên
- npm

## Chạy trên máy của bạn

```bash
npm install
npm run dev
```

- Frontend: http://localhost:5173
- Server: http://localhost:3001/health
- Mở frontend bằng hai trình duyệt hoặc hai thiết bị trong cùng mạng để thử. Muốn bạn bè ở xa truy cập, cần deploy server và frontend lên hosting có hỗ trợ WebSocket, sau đó đặt `VITE_SERVER_URL` thành URL server công khai.

## Deploy
- Deploy `server` lên dịch vụ Node.js hỗ trợ WebSocket; đặt biến `PORT` (hosting thường tự cấp) và `CLIENT_ORIGIN` là domain frontend.
- Deploy `client` như static site; đặt biến build `VITE_SERVER_URL` là URL server.
- Dùng HTTPS cho frontend và WSS cho kết nối socket trên môi trường production.

## Cấu trúc
- `server/index.js`: server authoritative, giữ trạng thái phòng trong RAM.
- `client/src/main.jsx`: giao diện React và Socket.IO client.
- `client/src/style.css`: giao diện responsive.

## Lưu ý kỹ thuật trước khi mở public
Trạng thái phòng hiện nằm trong RAM nên mất khi server khởi động lại; chưa có reconnect/resume an toàn, xác thực người chơi, rate limiting, database, hay cơ chế chống giả mạo danh tính. Cần hoàn thiện các phần này trước khi phát hành rộng rãi.
