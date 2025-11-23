const express = require('express');
const http = require('http');
const socketio = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketio(server);

// Statik dosyaları sunar (index.html, script.js, style.css)
app.use(express.static(__dirname)); 

// --- SUNUCU DURUMU VE SABİTLER ---
const rooms = {}; // Aktif odaları tutar

function generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// --- Socket.IO Bağlantı Yönetimi ---

io.on('connection', (socket) => {
    console.log('Yeni bir kullanıcı bağlandı:', socket.id);

    let currentRoomId = null;

    // A. ODA KURMA İSTEĞİ (CREATE ROOM)
    socket.on('createRoom', () => {
        const roomID = generateRoomId();
        rooms[roomID] = {
            players: [socket.id],
            board: ["", "", "", "", "", "", "", "", ""],
            turn: 'X'
        };
        socket.join(roomID);
        currentRoomId = roomID;
        
        socket.emit('roomCreated', { roomID, player: 'X' });
        console.log(`Oda oluşturuldu: ${roomID}. Oyuncu X katıldı: ${socket.id}`);
    });

    // B. ODAYA KATILMA İSTEĞİ (JOIN ROOM)
    socket.on('joinRoom', (roomID) => {
        const room = rooms[roomID];

        if (room && room.players.length === 1) {
            socket.join(roomID);
            currentRoomId = roomID;
            room.players.push(socket.id);

            socket.emit('roomJoined', { roomID, player: 'O' });

            io.to(roomID).emit('gameStart', {
                board: room.board,
                starter: room.turn
            });
            console.log(`Oyuncu O katıldı: ${socket.id}. Oyun başladı!`);
        } else if (room && room.players.length === 2) {
            socket.emit('roomError', 'Hata: Oda dolu veya mevcut değil.');
        } else {
            socket.emit('roomError', 'Hata: Geçersiz Oda ID.');
        }
    });
    
    // C. HAMLE YAPMA İSTEĞİ
    socket.on('makeMove', (data) => {
        const { roomID, index, player } = data;
        const room = rooms[roomID];

        // Sunucu tarafında kazanma kontrolünü yap
        const WINNING_CONDITIONS = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6] 
        ];

        if (room && room.turn === player && room.board[index] === "") {
            room.board[index] = player;
            room.turn = player === 'X' ? 'O' : 'X';
            
            // Kazanma kontrolünü burada da yapabiliriz
            let winner = null;
            for (const condition of WINNING_CONDITIONS) {
                const [a, b, c] = condition;
                if (room.board[a] && room.board[a] === room.board[b] && room.board[a] === room.board[c]) {
                    winner = room.board[a];
                    break;
                }
            }

            // Odadaki herkese güncel durumu gönder
            io.to(roomID).emit('moveMade', {
                index: index,
                player: player,
                board: room.board,
                nextTurn: room.turn,
                winner: winner // Kazanan bilgisini de gönder
            });
        }
    });

    // D. BAĞLANTI KESME (CLEANUP)
    socket.on('disconnect', () => {
        if (currentRoomId && rooms[currentRoomId]) {
            const room = rooms[currentRoomId];
            room.players = room.players.filter(id => id !== socket.id);

            if (room.players.length > 0) {
                 socket.to(currentRoomId).emit('opponentLeft', 'Rakip oyunu terk etti.');
            } else {
                delete rooms[currentRoomId];
                console.log(`Oda silindi: ${currentRoomId}`);
            }
        }
        console.log('Bir kullanıcı ayrıldı:', socket.id);
    });
});


// --- Sunucuyu Başlatma ---
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor`);
});