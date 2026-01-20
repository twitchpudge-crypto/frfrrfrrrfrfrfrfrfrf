/**
 * Minesweeper Game
 * A classic Minesweeper implementation in vanilla JavaScript
 */

class Minesweeper {
    constructor() {
        this.difficulties = {
            easy: { rows: 9, cols: 9, mines: 10 },
            medium: { rows: 16, cols: 16, mines: 40 },
            hard: { rows: 16, cols: 30, mines: 99 }
        };
        
        this.board = [];
        this.revealed = [];
        this.flagged = [];
        this.mines = [];
        this.gameOver = false;
        this.gameWon = false;
        this.firstClick = true;
        this.timer = 0;
        this.timerInterval = null;
        this.flagCount = 0;
        
        this.boardElement = document.getElementById('board');
        this.mineCountElement = document.getElementById('mineCount');
        this.flagCountElement = document.getElementById('flagCount');
        this.timerElement = document.getElementById('timer');
        this.statusElement = document.getElementById('gameStatus');
        this.difficultySelect = document.getElementById('difficulty');
        this.newGameButton = document.getElementById('newGame');
        
        this.init();
    }
    
    init() {
        this.newGameButton.addEventListener('click', () => this.newGame());
        this.difficultySelect.addEventListener('change', () => this.newGame());
        this.newGame();
    }
    
    newGame() {
        // Clear previous game state
        this.stopTimer();
        this.timer = 0;
        this.timerElement.textContent = '0';
        this.gameOver = false;
        this.gameWon = false;
        this.firstClick = true;
        this.flagCount = 0;
        this.flagCountElement.textContent = '0';
        this.statusElement.textContent = '';
        this.statusElement.className = 'game-status';
        
        // Get difficulty settings
        const difficulty = this.difficultySelect.value;
        const settings = this.difficulties[difficulty];
        this.rows = settings.rows;
        this.cols = settings.cols;
        this.mineCount = settings.mines;
        
        this.mineCountElement.textContent = this.mineCount;
        
        // Initialize arrays
        this.board = Array(this.rows).fill(null).map(() => Array(this.cols).fill(0));
        this.revealed = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));
        this.flagged = Array(this.rows).fill(null).map(() => Array(this.cols).fill(false));
        this.mines = [];
        
        // Create board UI
        this.createBoard();
    }
    
    createBoard() {
        this.boardElement.innerHTML = '';
        
        const boardInner = document.createElement('div');
        boardInner.className = 'board-inner';
        boardInner.style.gridTemplateColumns = `repeat(${this.cols}, 30px)`;
        
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell hidden';
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                cell.addEventListener('click', (e) => this.handleClick(e));
                cell.addEventListener('contextmenu', (e) => this.handleRightClick(e));
                
                boardInner.appendChild(cell);
            }
        }
        
        this.boardElement.appendChild(boardInner);
    }
    
    placeMines(excludeRow, excludeCol) {
        // Place mines randomly, excluding the first clicked cell and its neighbors
        const excludedCells = new Set();
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const r = excludeRow + dr;
                const c = excludeCol + dc;
                if (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
                    excludedCells.add(`${r},${c}`);
                }
            }
        }
        
        let placed = 0;
        while (placed < this.mineCount) {
            const row = Math.floor(Math.random() * this.rows);
            const col = Math.floor(Math.random() * this.cols);
            
            if (!excludedCells.has(`${row},${col}`) && this.board[row][col] !== -1) {
                this.board[row][col] = -1;
                this.mines.push({ row, col });
                placed++;
            }
        }
        
        // Calculate numbers
        this.calculateNumbers();
    }
    
    calculateNumbers() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.board[row][col] === -1) continue;
                
                let count = 0;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        if (dr === 0 && dc === 0) continue;
                        const r = row + dr;
                        const c = col + dc;
                        if (r >= 0 && r < this.rows && c >= 0 && c < this.cols) {
                            if (this.board[r][c] === -1) count++;
                        }
                    }
                }
                this.board[row][col] = count;
            }
        }
    }
    
    handleClick(e) {
        if (this.gameOver) return;
        
        const row = parseInt(e.target.dataset.row);
        const col = parseInt(e.target.dataset.col);
        
        if (this.flagged[row][col]) return;
        if (this.revealed[row][col]) return;
        
        if (this.firstClick) {
            this.firstClick = false;
            this.placeMines(row, col);
            this.startTimer();
        }
        
        this.reveal(row, col);
    }
    
    handleRightClick(e) {
        e.preventDefault();
        if (this.gameOver) return;
        
        const row = parseInt(e.target.dataset.row);
        const col = parseInt(e.target.dataset.col);
        
        if (this.revealed[row][col]) return;
        
        this.toggleFlag(row, col);
    }
    
    reveal(row, col) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return;
        if (this.revealed[row][col]) return;
        if (this.flagged[row][col]) return;
        
        this.revealed[row][col] = true;
        const cell = this.getCell(row, col);
        cell.classList.remove('hidden');
        cell.classList.add('revealed');
        
        if (this.board[row][col] === -1) {
            // Hit a mine
            cell.classList.add('mine');
            cell.textContent = '💣';
            this.endGame(false);
            return;
        }
        
        if (this.board[row][col] > 0) {
            cell.textContent = this.board[row][col];
            cell.dataset.number = this.board[row][col];
        } else {
            // Empty cell - reveal neighbors
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (dr === 0 && dc === 0) continue;
                    this.reveal(row + dr, col + dc);
                }
            }
        }
        
        this.checkWin();
    }
    
    toggleFlag(row, col) {
        const cell = this.getCell(row, col);
        
        if (this.flagged[row][col]) {
            this.flagged[row][col] = false;
            cell.classList.remove('flagged');
            this.flagCount--;
        } else {
            this.flagged[row][col] = true;
            cell.classList.add('flagged');
            this.flagCount++;
        }
        
        this.flagCountElement.textContent = this.flagCount;
    }
    
    getCell(row, col) {
        return this.boardElement.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    }
    
    checkWin() {
        // Win condition: all non-mine cells are revealed
        let revealedCount = 0;
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (this.revealed[row][col]) revealedCount++;
            }
        }
        
        const totalCells = this.rows * this.cols;
        const safeCells = totalCells - this.mineCount;
        
        if (revealedCount === safeCells) {
            this.endGame(true);
        }
    }
    
    endGame(won) {
        this.gameOver = true;
        this.gameWon = won;
        this.stopTimer();
        
        if (won) {
            this.statusElement.textContent = '🎉 Победа! Поздравляем!';
            this.statusElement.className = 'game-status win';
            // Flag all mines
            this.mines.forEach(({ row, col }) => {
                if (!this.flagged[row][col]) {
                    const cell = this.getCell(row, col);
                    cell.classList.add('flagged');
                }
            });
        } else {
            this.statusElement.textContent = '💥 Игра окончена!';
            this.statusElement.className = 'game-status lose';
            // Reveal all mines
            this.mines.forEach(({ row, col }) => {
                const cell = this.getCell(row, col);
                cell.classList.remove('hidden', 'flagged');
                cell.classList.add('revealed', 'mine');
                cell.textContent = '💣';
            });
        }
    }
    
    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timer++;
            this.timerElement.textContent = this.timer;
        }, 1000);
    }
    
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new Minesweeper();
});
