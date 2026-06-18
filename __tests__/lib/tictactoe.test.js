const TicTacToe = require('../../lib/tictactoe');

describe('TicTacToe', () => {
    let game;

    beforeEach(() => {
        game = new TicTacToe('playerX', 'playerO');
    });

    describe('constructor', () => {
        it('should initialize with default players', () => {
            const defaultGame = new TicTacToe();
            expect(defaultGame.playerX).toBe('x');
            expect(defaultGame.playerO).toBe('o');
        });

        it('should initialize with custom players', () => {
            expect(game.playerX).toBe('playerX');
            expect(game.playerO).toBe('playerO');
        });

        it('should start with empty board and zero turns', () => {
            expect(game.board).toBe(0);
            expect(game.turns).toBe(0);
        });

        it('should start with playerX turn', () => {
            expect(game.currentTurn).toBe('playerX');
        });
    });

    describe('turn', () => {
        it('should allow X to place at a valid position', () => {
            const result = game.turn(false, 0);
            expect(result).toBe(1);
            expect(game.turns).toBe(1);
        });

        it('should alternate turns between X and O', () => {
            expect(game.currentTurn).toBe('playerX');
            game.turn(false, 0);
            expect(game.currentTurn).toBe('playerO');
            game.turn(true, 1);
            expect(game.currentTurn).toBe('playerX');
        });

        it('should reject move on occupied position', () => {
            game.turn(false, 0);
            const result = game.turn(true, 0);
            expect(result).toBe(0);
        });

        it('should reject move with invalid position (negative)', () => {
            const result = game.turn(false, -1);
            expect(result).toBe(-1);
        });

        it('should reject move with invalid position (> 8)', () => {
            const result = game.turn(false, 9);
            expect(result).toBe(-1);
        });

        it('should reject move after game is won', () => {
            // X wins with top row: positions 0, 1, 2
            game.turn(false, 0); // X
            game.turn(true, 3);  // O
            game.turn(false, 1); // X
            game.turn(true, 4);  // O
            game.turn(false, 2); // X wins
            expect(game.winner).toBe('playerX');

            const result = game.turn(true, 5);
            expect(result).toBe(-1);
        });
    });

    describe('winner', () => {
        it('should return null when no winner', () => {
            expect(game.winner).toBeNull();
        });

        it('should detect X winning with top row', () => {
            game.turn(false, 0); // X at 0
            game.turn(true, 3);  // O at 3
            game.turn(false, 1); // X at 1
            game.turn(true, 4);  // O at 4
            game.turn(false, 2); // X at 2
            expect(game.winner).toBe('playerX');
        });

        it('should detect O winning with middle row', () => {
            game.turn(false, 0); // X at 0
            game.turn(true, 3);  // O at 3
            game.turn(false, 1); // X at 1
            game.turn(true, 4);  // O at 4
            game.turn(false, 6); // X at 6
            game.turn(true, 5);  // O at 5
            expect(game.winner).toBe('playerO');
        });

        it('should detect winning with left column', () => {
            game.turn(false, 0); // X at 0
            game.turn(true, 1);  // O at 1
            game.turn(false, 3); // X at 3
            game.turn(true, 2);  // O at 2
            game.turn(false, 6); // X at 6
            expect(game.winner).toBe('playerX');
        });

        it('should detect winning with diagonal (top-left to bottom-right)', () => {
            game.turn(false, 0); // X at 0
            game.turn(true, 1);  // O at 1
            game.turn(false, 4); // X at 4
            game.turn(true, 2);  // O at 2
            game.turn(false, 8); // X at 8
            expect(game.winner).toBe('playerX');
        });

        it('should detect winning with anti-diagonal (top-right to bottom-left)', () => {
            game.turn(false, 2); // X at 2
            game.turn(true, 0);  // O at 0
            game.turn(false, 4); // X at 4
            game.turn(true, 1);  // O at 1
            game.turn(false, 6); // X at 6
            expect(game.winner).toBe('playerX');
        });

        it('should return null on a draw (no winner after 9 turns)', () => {
            // X O X
            // X X O
            // O X O
            game.turn(false, 0); // X
            game.turn(true, 1);  // O
            game.turn(false, 2); // X
            game.turn(true, 5);  // O
            game.turn(false, 3); // X
            game.turn(true, 6);  // O
            game.turn(false, 4); // X
            game.turn(true, 8);  // O
            game.turn(false, 7); // X
            expect(game.winner).toBeNull();
            expect(game.turns).toBe(9);
        });
    });

    describe('render', () => {
        it('should render empty board with numbers 1-9', () => {
            const rendered = game.render();
            expect(rendered).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        });

        it('should render X and O at correct positions', () => {
            game.turn(false, 0); // X at position 0
            game.turn(true, 4);  // O at position 4
            const rendered = game.render();
            expect(rendered[0]).toBe('X');
            expect(rendered[4]).toBe('O');
            expect(rendered[1]).toBe(2);
        });

        it('should render full board correctly', () => {
            game.turn(false, 0); // X
            game.turn(true, 1);  // O
            game.turn(false, 2); // X
            game.turn(true, 5);  // O
            game.turn(false, 3); // X
            game.turn(true, 6);  // O
            game.turn(false, 4); // X
            game.turn(true, 8);  // O
            game.turn(false, 7); // X
            const rendered = game.render();
            rendered.forEach(cell => {
                expect(cell === 'X' || cell === 'O').toBe(true);
            });
        });
    });

    describe('board', () => {
        it('should return combined bitmask of X and O positions', () => {
            game.turn(false, 0); // X at bit 0
            game.turn(true, 1);  // O at bit 1
            expect(game.board).toBe(0b11);
        });
    });
});
