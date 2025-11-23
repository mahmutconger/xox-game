// --- 1. OYUN DURUMU (STATE) VE SABİTLER ---

let gameBoard = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X"; 
let gameActive = false;
let gameMode = 'none'; // 'local', 'ai', 'network' modlarını tutar

// Zamanlayıcı değişkenleri
let timerInterval; 
const MAX_TIME = 10; 
let timeLeft = MAX_TIME; 

// Tüm olası kazanma kombinasyonları (indeksler)
const WINNING_CONDITIONS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Yatay
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Dikey
    [0, 4, 8], [2, 4, 6]            // Köşegen
];

// --- 2. DOM ELEMANLARINI SEÇME ---

const cells = document.querySelectorAll('.cell');
const statusDisplay = document.getElementById('status-message');
const resetButton = document.getElementById('reset-button');
const modeLocalButton = document.getElementById('mode-local');
const modeAIButton = document.getElementById('mode-ai'); // Yeni eklenen
const timerDisplay = document.getElementById('timer'); // Yeni eklenen

// Mesaj Fonksiyonları
const initialMessage = () => 'Mod Seçiniz...';
const drawMessage = () => 'Oyun berabere! 🤝';
const winningMessage = () => `${currentPlayer} Kazandı! 🎉`;
const turnMessage = () => `Sıra: ${currentPlayer}`;


// --- 3. TEMEL OYUN FONKSİYONLARI ---

/**
 * Belirtilen hücreye oyuncunun işaretini (X veya O) yerleştirir.
 */
function handleCellPlayed(clickedCell, clickedCellIndex) {
    // Tahta dizisini ve DOM'daki içeriği günceller
    gameBoard[clickedCellIndex] = currentPlayer;
    clickedCell.innerHTML = currentPlayer;
    // CSS stilini uygulamak için hücreye sınıf ekler (X veya O rengi için)
    clickedCell.classList.add(currentPlayer); 
}

/**
 * Zamanlayıcıyı durdurur.
 */
function stopTimer() {
    clearInterval(timerInterval);
    timerDisplay.innerHTML = `Süre: --:--`;
}

/**
 * Zamanlayıcıyı başlatır veya sıfırlar.
 */
function startTimer() {
    clearInterval(timerInterval); // Önceki sayacı durdur
    timeLeft = MAX_TIME; // Süreyi 10 saniyeye sıfırla (Bonus 10 saniye)
    timerDisplay.innerHTML = `Süre: ${timeLeft}s`;

    timerInterval = setInterval(() => {
        timeLeft--;
        timerDisplay.innerHTML = `Süre: ${timeLeft}s`;

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            gameActive = false;
            // Süre bittiğinde kazananı belirle
            statusDisplay.innerHTML = `${currentPlayer} süresini aştı! `;
            // Süreyi aşan oyuncu (current) kaybeder, yani rakip kazanır
            const winner = currentPlayer === "X" ? "O" : "X";
            statusDisplay.innerHTML += `${winner} Kazandı! 👑`;
        }
    }, 1000);
}

/**
 * Yapay zeka için rastgele hamle yapar (Kolay seviye).
 */
function handleAIPlay() {
    const emptyCells = [];
    // Boş hücrelerin indekslerini bul
    gameBoard.forEach((cell, index) => {
        if (cell === "") emptyCells.push(index);
    });

    if (emptyCells.length > 0 && gameActive) {
        // Rastgele bir boş hücre seç
        const randomIndex = Math.floor(Math.random() * emptyCells.length);
        const aiIndex = emptyCells[randomIndex];
        const aiCell = cells[aiIndex];
        
        // 500 milisaniye gecikmeyle hamleyi yap
        setTimeout(() => {
            handleCellPlayed(aiCell, aiIndex);
            checkResult(); // Hamle bitti, sonucu kontrol et ve sırayı değiştir
        }, 500); 
    }
}

/**
 * Sıradaki oyuncuyu değiştirir ve AI modunda ise AI hamlesini çağırır.
 */
function handlePlayerChange() {
    currentPlayer = currentPlayer === "X" ? "O" : "X";
    statusDisplay.innerHTML = turnMessage();
    
    // Yeni oyuncu için zamanlayıcıyı başlat
    if (gameActive) {
        startTimer(); 
    }

    // Eğer AI modundaysak ve sıra O'daysa (AI)
    if (gameMode === 'ai' && currentPlayer === 'O' && gameActive) {
        handleAIPlay();
    }
}

/**
 * Kazanma veya berabere kalma durumunu kontrol eder.
 */
function checkResult() {
    let roundWon = false;
    
    // Kazanma koşullarını kontrol et
    for (let i = 0; i < WINNING_CONDITIONS.length; i++) {
        const [a, b, c] = WINNING_CONDITIONS[i]; // Diziden çıkarma (destructuring)
        
        if (gameBoard[a] && gameBoard[a] === gameBoard[b] && gameBoard[a] === gameBoard[c]) {
            roundWon = true;
            break;
        }
    }

    if (roundWon) {
        statusDisplay.innerHTML = winningMessage();
        gameActive = false; 
        stopTimer();
        return;
    }

    // Beraberlik Kontrolü
    let roundDraw = !gameBoard.includes("");
    if (roundDraw) {
        statusDisplay.innerHTML = drawMessage();
        gameActive = false; 
        stopTimer();
        return;
    }

    // Kazanma veya beraberlik yoksa, sıra diğer oyuncuya geçer
    handlePlayerChange();
}

/**
 * Bir hücreye tıklandığında çalışır.
 */
function handleCellClick(clickedCellEvent) {
    const clickedCell = clickedCellEvent.target;
    const clickedCellIndex = parseInt(clickedCell.getAttribute('data-index'));

    // 1. Oyun başlamadıysa VEYA 2. Tıklanan hücre doluysa VEYA 3. AI modunda ve sıra AI'daysa -> İşlem yapma
    if (!gameActive || gameBoard[clickedCellIndex] !== "" || (gameMode === 'ai' && currentPlayer === 'O')) {
        return;
    }

    // Hamleyi yap
    handleCellPlayed(clickedCell, clickedCellIndex);
    // Sonucu kontrol et (Bu, içeride handlePlayerChange ve startTimer'ı çağırır)
    checkResult();
}

/**
 * Oyunu sıfırlar ve mod ayarlarına göre başlatır.
 */
function resetGame() {
    gameBoard = ["", "", "", "", "", "", "", "", ""];
    gameActive = true; 
    currentPlayer = "X"; 
    
    cells.forEach(cell => {
        cell.innerHTML = "";
        cell.classList.remove('X', 'O');
    });
    
    // Zamanlayıcıyı durdur
    stopTimer(); 

    // Durum mesajını ve zamanlayıcıyı ayarla
    statusDisplay.innerHTML = turnMessage();
    startTimer();

    // AI modunda ve sıra O'da (AI) ise AI başlasın (Bu X'in başlangıç hamlesi için gereksizdir, sadece O'ya sıra geldiğinde çağrılır)
    // if (gameMode === 'ai' && currentPlayer === 'O') {
    //     handleAIPlay();
    // } 
}


// --- 4. OLAY DİNLEYİCİLERİ (EVENT LISTENERS) ---

// Her hücreye tıklama dinleyicisi ekle
cells.forEach(cell => cell.addEventListener('click', handleCellClick));
// Yeniden Başlat butonuna tıklama dinleyicisi ekle
resetButton.addEventListener('click', resetGame);


// --- MOD SEÇİMİ VE BAŞLATMA ---

modeLocalButton.addEventListener('click', () => {
    gameMode = 'local';
    resetGame();
    statusDisplay.innerHTML = `2 Oyuncu Modu Başladı. ${turnMessage()}`;
    // Yerel modda hem X hem O insan oyuncu
});

modeAIButton.addEventListener('click', () => {
    gameMode = 'ai';
    resetGame();
    statusDisplay.innerHTML = `Bilgisayara Karşı Modu Başladı. ${turnMessage()}`;
    // AI modunda, her zaman X insan, O bilgisayardır.
});


// Başlangıçta durumu göster
statusDisplay.innerHTML = initialMessage();
timerDisplay.innerHTML = `Süre: ${MAX_TIME}s`;