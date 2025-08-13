class SudokuGame {
    constructor() {
        this.board = Array(16).fill().map(() => Array(16).fill(0));
        this.solution = Array(16).fill().map(() => Array(16).fill(0));
        this.fixed = Array(16).fill().map(() => Array(16).fill(false));
        this.selectedCell = null;
        this.moves = 0;
        this.hintsLeft = 5;
        this.lastCheckTime = 0;
        this.checkCooldown = 30 * 60 * 1000; // 30 минут в миллисекундах
        this.markedCells = Array(16).fill().map(() => Array(16).fill(false));
        this.startTime = Date.now();
        this.timerInterval = null;
        this.lastHintRestoreTime = Date.now();
        this.hintRestoreInterval = 15 * 60 * 1000; // 15 минут в миллисекундах
        this.maxHints = 10; // Максимальное количество подсказок
        
        this.initializeGame();
        this.setupEventListeners();
        this.startTimer();
    }

    initializeGame() {
        // Пытаемся загрузить сохраненную игру
        if (this.loadGame()) {
            this.renderBoard();
            this.updateDisplay();
            this.updateHintButton();
            this.updateCheckButton();
            this.showMessage('Игра загружена!', 'info');
        } else {
            this.createBoard();
            this.renderBoard();
            this.updateDisplay();
            this.updateHintButton();
            this.updateCheckButton();
        }
    }

    saveGame() {
        const gameState = {
            board: this.board,
            solution: this.solution,
            fixed: this.fixed,
            markedCells: this.markedCells,
            moves: this.moves,
            hintsLeft: this.hintsLeft,
            lastCheckTime: this.lastCheckTime,
            startTime: this.startTime,
            lastHintRestoreTime: this.lastHintRestoreTime,
            timestamp: Date.now()
        };
        
        try {
            localStorage.setItem('sudoku16x16_save', JSON.stringify(gameState));
            return true;
        } catch (error) {
            console.error('Ошибка сохранения игры:', error);
            return false;
        }
    }

    loadGame() {
        try {
            const savedGame = localStorage.getItem('sudoku16x16_save');
            if (!savedGame) {
                return false;
            }

            const gameState = JSON.parse(savedGame);
            
            // Проверяем, что сохранение не слишком старое (не старше 7 дней)
            const oneWeek = 7 * 24 * 60 * 60 * 1000;
            if (Date.now() - gameState.timestamp > oneWeek) {
                localStorage.removeItem('sudoku16x16_save');
                return false;
            }

            this.board = gameState.board;
            this.solution = gameState.solution;
            this.fixed = gameState.fixed;
            this.markedCells = gameState.markedCells;
            this.moves = gameState.moves;
            this.hintsLeft = gameState.hintsLeft;
            this.lastCheckTime = gameState.lastCheckTime;
            this.startTime = gameState.startTime;
            this.lastHintRestoreTime = gameState.lastHintRestoreTime || Date.now();
            
            // Проверяем, нужно ли восстановить подсказки при загрузке
            this.checkAndRestoreHints();
            
            return true;
        } catch (error) {
            console.error('Ошибка загрузки игры:', error);
            localStorage.removeItem('sudoku16x16_save');
            return false;
        }
    }

    clearSavedGame() {
        localStorage.removeItem('sudoku16x16_save');
    }

    checkAndRestoreHints() {
        const currentTime = Date.now();
        const timeSinceLastRestore = currentTime - this.lastHintRestoreTime;
        
        // Проверяем, прошло ли 15 минут с последнего восстановления
        if (timeSinceLastRestore >= this.hintRestoreInterval) {
            // Вычисляем, сколько раз нужно восстановить подсказки
            const restoreCount = Math.floor(timeSinceLastRestore / this.hintRestoreInterval);
            
            // Добавляем подсказки, но не больше максимального количества
            const oldHints = this.hintsLeft;
            this.hintsLeft = Math.min(this.maxHints, this.hintsLeft + restoreCount);
            
            // Обновляем время последнего восстановления
            this.lastHintRestoreTime = currentTime - (timeSinceLastRestore % this.hintRestoreInterval);
            
            // Обновляем отображение
            this.updateDisplay();
            this.updateHintButton();
            
            // Показываем сообщение, если подсказки были добавлены
            if (this.hintsLeft > oldHints) {
                const addedHints = this.hintsLeft - oldHints;
                this.showMessage(`Восстановлено ${addedHints} подсказок!`, 'success');
            }
        }
    }

    createBoard() {
        // Генерируем полное решение
        this.generateSolution();
        
        // Копируем решение
        for (let i = 0; i < 16; i++) {
            for (let j = 0; j < 16; j++) {
                this.solution[i][j] = this.board[i][j];
            }
        }

        // Удаляем некоторые числа для создания головоломки
        this.createPuzzle();
    }

    generateSolution() {
        // Используем алгоритм заполнения судоку 16x16
        // Начинаем с пустой доски
        for (let i = 0; i < 16; i++) {
            for (let j = 0; j < 16; j++) {
                this.board[i][j] = 0;
            }
        }

        // Заполняем доску с помощью backtracking
        this.solveSudoku(this.board);
    }

    solveSudoku(board) {
        for (let row = 0; row < 16; row++) {
            for (let col = 0; col < 16; col++) {
                if (board[row][col] === 0) {
                    // Пробуем числа от 1 до 16
                    const numbers = this.shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
                    
                    for (let num of numbers) {
                        if (this.isValidPlacement(board, row, col, num)) {
                            board[row][col] = num;
                            
                            if (this.solveSudoku(board)) {
                                return true;
                            }
                            
                            board[row][col] = 0;
                        }
                    }
                    return false;
                }
            }
        }
        return true;
    }

    isValidPlacement(board, row, col, num) {
        // Проверяем строку
        for (let j = 0; j < 16; j++) {
            if (board[row][j] === num) {
                return false;
            }
        }

        // Проверяем столбец
        for (let i = 0; i < 16; i++) {
            if (board[i][col] === num) {
                return false;
            }
        }

        // Проверяем квадрат 4x4
        const boxRow = Math.floor(row / 4) * 4;
        const boxCol = Math.floor(col / 4) * 4;
        
        for (let i = boxRow; i < boxRow + 4; i++) {
            for (let j = boxCol; j < boxCol + 4; j++) {
                if (board[i][j] === num) {
                    return false;
                }
            }
        }

        return true;
    }

    isNumberCorrect(row, col, num) {
        // Сравниваем с правильным решением
        return this.solution[row][col] === num;
    }

    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    createPuzzle() {
        // Удаляем случайные числа, оставляя около 80-100 чисел из 256
        const cellsToRemove = 156 + Math.floor(Math.random() * 40); // 156-195 чисел удаляем
        
        for (let i = 0; i < cellsToRemove; i++) {
            const row = Math.floor(Math.random() * 16);
            const col = Math.floor(Math.random() * 16);
            this.board[row][col] = 0;
        }

        // Отмечаем оставшиеся числа как фиксированные
        for (let i = 0; i < 16; i++) {
            for (let j = 0; j < 16; j++) {
                this.fixed[i][j] = this.board[i][j] !== 0;
            }
        }
    }

    renderBoard() {
        const boardElement = document.getElementById('sudokuBoard');
        boardElement.innerHTML = '';

        // Добавляем линии разделения на квадраты 4x4
        for (let i = 0; i < 3; i++) {
            const horizontalLine = document.createElement('div');
            horizontalLine.className = 'horizontal-line';
            boardElement.appendChild(horizontalLine);
        }

        for (let i = 0; i < 3; i++) {
            const verticalLine = document.createElement('div');
            verticalLine.className = 'vertical-line';
            boardElement.appendChild(verticalLine);
        }

        for (let i = 0; i < 16; i++) {
            for (let j = 0; j < 16; j++) {
                const cell = document.createElement('button');
                cell.className = 'cell';
                cell.dataset.row = i;
                cell.dataset.col = j;
                
                if (this.board[i][j] !== 0) {
                    cell.textContent = this.board[i][j];
                }
                
                if (this.fixed[i][j]) {
                    cell.classList.add('fixed');
                } else if (this.markedCells[i][j]) {
                    // Добавляем пометку только для нефиксированных ячеек
                    cell.classList.add('marked');
                }
                
                cell.addEventListener('click', () => this.selectCell(i, j));
                cell.addEventListener('dblclick', () => this.toggleMark(i, j));
                boardElement.appendChild(cell);
            }
        }
    }

    selectCell(row, col) {
        if (this.fixed[row][col]) return;

        // Убираем выделение с предыдущей ячейки
        if (this.selectedCell) {
            const prevCell = document.querySelector(`[data-row="${this.selectedCell.row}"][data-col="${this.selectedCell.col}"]`);
            if (prevCell) {
                prevCell.classList.remove('selected');
            }
        }

        // Выделяем новую ячейку
        this.selectedCell = { row, col };
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (cell) {
            cell.classList.add('selected');
        }
    }

    toggleMark(row, col) {
        if (this.fixed[row][col]) return;

        // Переключаем пометку
        this.markedCells[row][col] = !this.markedCells[row][col];
        
        // Обновляем отображение
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (cell) {
            if (this.markedCells[row][col]) {
                cell.classList.add('marked');
            } else {
                cell.classList.remove('marked');
            }
        }
        
        // Сохраняем игру после изменения пометки
        this.saveGame();
    }

    placeNumber(number) {
        if (!this.selectedCell) {
            this.showMessage('Сначала выберите ячейку!', 'error');
            return;
        }

        const { row, col } = this.selectedCell;
        
        // Очищаем временную подсветку при новом ходе
        this.clearTempHighlighting();
        
        // Просто устанавливаем число без проверки
        this.board[row][col] = number;
        this.moves++;
        this.updateDisplay();
        this.renderBoard();
        
        // Автоматически сохраняем игру после каждого хода
        this.saveGame();
        
        // Проверяем, решена ли головоломка
        if (this.isComplete()) {
            this.showMessage('Поздравляем! Головоломка решена!', 'success');
            this.stopTimer();
            // Очищаем сохранение после завершения игры
            this.clearSavedGame();
        }
    }

    isValidMove(row, col, number) {
        // Временно устанавливаем число для проверки
        const originalValue = this.board[row][col];
        this.board[row][col] = number;
        
        // Проверяем, можно ли поставить это число
        const isValid = this.isValidPlacement(this.board, row, col, number);
        
        // Возвращаем исходное значение
        this.board[row][col] = originalValue;
        
        return isValid;
    }

    isComplete() {
        // Проверяем, что все ячейки заполнены
        for (let i = 0; i < 16; i++) {
            for (let j = 0; j < 16; j++) {
                if (this.board[i][j] === 0) {
                    return false;
                }
            }
        }
        
        // Проверяем правильность решения
        for (let i = 0; i < 16; i++) {
            for (let j = 0; j < 16; j++) {
                const tempBoard = this.board.map(row => [...row]);
                tempBoard[i][j] = 0;
                
                if (!this.isValidPlacement(tempBoard, i, j, this.board[i][j])) {
                    return false;
                }
            }
        }
        
        return true;
    }

    checkSolution() {
        const currentTime = Date.now();
        const timeSinceLastCheck = currentTime - this.lastCheckTime;
        
        if (timeSinceLastCheck < this.checkCooldown) {
            const remainingTime = Math.ceil((this.checkCooldown - timeSinceLastCheck) / 1000 / 60);
            this.showMessage(`Проверка будет доступна через ${remainingTime} минут`, 'error');
            return;
        }

        let hasErrors = false;
        
        // Убираем все предыдущие подсветки
        document.querySelectorAll('.cell').forEach(cell => {
            cell.classList.remove('error', 'correct', 'temp-error', 'temp-correct');
        });

        // Проверяем каждую ячейку
        for (let i = 0; i < 16; i++) {
            for (let j = 0; j < 16; j++) {
                if (this.board[i][j] !== 0 && !this.fixed[i][j]) {
                    // Проверяем только ячейки, заполненные пользователем
                    const cell = document.querySelector(`[data-row="${i}"][data-col="${j}"]`);
                    if (cell) {
                        if (!this.isNumberCorrect(i, j, this.board[i][j])) {
                            // Неправильное число - светло-красный фон
                            cell.classList.add('temp-error');
                            hasErrors = true;
                        } else {
                            // Правильное число - светло-зеленый фон и жирный шрифт
                            cell.classList.add('temp-correct');
                            this.markedCells[i][j] = true;
                        }
                    }
                }
            }
        }

        // Обновляем время последней проверки
        this.lastCheckTime = currentTime;
        this.updateCheckButton();

        if (hasErrors) {
            this.showMessage('Найдены ошибки!', 'error');
        } else {
            this.showMessage('Все числа расставлены правильно!', 'success');
        }
    }



    clearBoard() {
        for (let i = 0; i < 16; i++) {
            for (let j = 0; j < 16; j++) {
                if (!this.fixed[i][j]) {
                    this.board[i][j] = 0;
                }
            }
        }
        
        this.moves++;
        this.updateDisplay();
        this.renderBoard();
        this.saveGame();
        this.showMessage('Доска очищена!', 'info');
    }

    newGame() {
        this.board = Array(16).fill().map(() => Array(16).fill(0));
        this.solution = Array(16).fill().map(() => Array(16).fill(0));
        this.fixed = Array(16).fill().map(() => Array(16).fill(false));
        this.markedCells = Array(16).fill().map(() => Array(16).fill(false));
        this.selectedCell = null;
        this.moves = 0;
        this.hintsLeft = 5;
        this.lastCheckTime = 0;
        
        this.stopTimer();
        this.startTime = Date.now();
        this.lastHintRestoreTime = Date.now();
        this.startTimer();
        
        this.createBoard();
        this.renderBoard();
        this.updateDisplay();
        this.updateHintButton();
        this.updateCheckButton();
        this.clearTempHighlighting();
        
        // Очищаем старое сохранение и создаем новое
        this.clearSavedGame();
        this.saveGame();
        
        this.showMessage('Новая игра начата!', 'info');
    }

    updateDisplay() {
        document.getElementById('moves').textContent = this.moves;
        document.getElementById('hintCount').textContent = this.hintsLeft;
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            document.getElementById('timer').textContent = 
                `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            
            // Обновляем кнопку проверки каждую секунду
            this.updateCheckButton();
            
            // Проверяем восстановление подсказок каждую минуту
            if (elapsed % 60 === 0) {
                this.checkAndRestoreHints();
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    showMessage(text, type) {
        const messageElement = document.getElementById('message');
        messageElement.textContent = text;
        messageElement.className = `message ${type}`;
        
        setTimeout(() => {
            messageElement.textContent = '';
            messageElement.className = 'message';
        }, 3000);
    }

    giveHint() {
        if (this.hintsLeft <= 0) {
            this.showMessage('Подсказки закончились!', 'error');
            return;
        }

        // Находим все пустые ячейки
        const emptyCells = [];
        for (let i = 0; i < 16; i++) {
            for (let j = 0; j < 16; j++) {
                if (this.board[i][j] === 0 && !this.fixed[i][j]) {
                    emptyCells.push({ row: i, col: j });
                }
            }
        }

        if (emptyCells.length === 0) {
            this.showMessage('Нет пустых ячеек для подсказки!', 'info');
            return;
        }

        // Выбираем случайную пустую ячейку
        const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        const { row, col } = randomCell;

        // Получаем правильное число из решения
        const correctNumber = this.solution[row][col];
        
        // Устанавливаем число и делаем его жирным
        this.board[row][col] = correctNumber;
        this.markedCells[row][col] = true;
        
        // Уменьшаем количество подсказок
        this.hintsLeft--;
        
        // Обновляем отображение
        this.renderBoard();
        this.updateDisplay();
        this.updateHintButton();
        
        // Сохраняем игру после использования подсказки
        this.saveGame();
        
        // Показываем сообщение
        this.showMessage(`Подсказка: число ${correctNumber} в ячейке (${row + 1}, ${col + 1})`, 'success');
        
        // Проверяем, решена ли головоломка
        if (this.isComplete()) {
            this.showMessage('Поздравляем! Головоломка решена!', 'success');
            this.stopTimer();
            this.clearSavedGame();
        }
    }

    updateHintButton() {
        const hintBtn = document.getElementById('hintBtn');
        const currentTime = Date.now();
        const timeSinceLastRestore = currentTime - this.lastHintRestoreTime;
        const timeUntilNextRestore = this.hintRestoreInterval - timeSinceLastRestore;
        
        if (this.hintsLeft <= 0) {
            hintBtn.disabled = true;
            if (timeUntilNextRestore > 0) {
                const minutesUntilRestore = Math.ceil(timeUntilNextRestore / 1000 / 60);
                hintBtn.textContent = `Подсказка (0) - ${minutesUntilRestore}м`;
            } else {
                hintBtn.textContent = 'Подсказка (0)';
            }
        } else {
            hintBtn.disabled = false;
            if (this.hintsLeft < this.maxHints && timeUntilNextRestore > 0) {
                const minutesUntilRestore = Math.ceil(timeUntilNextRestore / 1000 / 60);
                hintBtn.innerHTML = `Подсказка (<span id="hintCount">${this.hintsLeft}</span>) - ${minutesUntilRestore}м`;
            } else {
                hintBtn.innerHTML = `Подсказка (<span id="hintCount">${this.hintsLeft}</span>)`;
            }
        }
    }

    updateCheckButton() {
        const checkBtn = document.getElementById('checkBtn');
        const currentTime = Date.now();
        const timeSinceLastCheck = currentTime - this.lastCheckTime;
        
        if (timeSinceLastCheck < this.checkCooldown) {
            const remainingMinutes = Math.ceil((this.checkCooldown - timeSinceLastCheck) / 1000 / 60);
            checkBtn.disabled = true;
            checkBtn.textContent = `Проверить (${remainingMinutes}м)`;
        } else {
            checkBtn.disabled = false;
            checkBtn.textContent = 'Проверить';
        }
    }

    clearTempHighlighting() {
        // Убираем временную подсветку
        document.querySelectorAll('.cell').forEach(cell => {
            cell.classList.remove('temp-error', 'temp-correct');
        });
    }

    setupEventListeners() {
        // Кнопки с числами
        document.querySelectorAll('.number-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const number = parseInt(btn.dataset.number);
                this.placeNumber(number);
            });
        });

        // Кнопки управления
        document.getElementById('newGameBtn').addEventListener('click', () => this.newGame());
        document.getElementById('checkBtn').addEventListener('click', () => this.checkSolution());
        document.getElementById('hintBtn').addEventListener('click', () => this.giveHint());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearBoard());

        // Клавиатура
        document.addEventListener('keydown', (e) => {
            if (this.selectedCell) {
                const key = e.key;
                if (key >= '1' && key <= '9') {
                    this.placeNumber(parseInt(key));
                } else if (key === '0') {
                    this.placeNumber(0);
                } else if (key >= 'a' && key <= 'g') {
                    // a=10, b=11, c=12, d=13, e=14, f=15, g=16
                    const number = key.charCodeAt(0) - 'a'.charCodeAt(0) + 10;
                    this.placeNumber(number);
                } else if (key === 'Backspace' || key === 'Delete') {
                    this.placeNumber(0);
                }
            }
        });
    }
}

// Запускаем игру при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    new SudokuGame();
});
