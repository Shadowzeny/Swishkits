class Card {
    constructor(suit, rank, value, isJoker = false) {
        this.suit = suit;
        this.rank = rank;
        this.value = value;
        this.isJoker = isJoker;
    }

    getColor() {
        if (this.isJoker) return 'joker';
        return (this.suit === 'hearts' || this.suit === 'diamonds') ? 'red' : 'black';
    }

    isSpecial() {
        return ['10', 'J', 'Q', 'K', 'A'].includes(this.rank) || this.isJoker;
    }

    getSuitSymbol() {
        if (this.isJoker) return '🃏';
        const symbols = {
            'hearts': '♥',
            'diamonds': '♦',
            'clubs': '♣',
            'spades': '♠'
        };
        return symbols[this.suit];
    }

    canPlayOn(otherCard, currentSuit, drawPending = 0) {
        // Wild cards and Jokers can always be played
        if (this.rank === 'K' || this.rank === 'A' || this.isJoker) {
            return true;
        }
        
        // Can stack draw cards (Q on Q, K on K)
        if (otherCard && drawPending > 0) {
            if ((this.rank === 'Q' && otherCard.rank === 'Q') ||
                (this.rank === 'K' && otherCard.rank === 'K')) {
                return true;
            }
        }
        
        // Normal play rules
        if (this.suit === currentSuit) {
            return true; // Same suit
        }
        if (otherCard && this.rank === otherCard.rank) {
            return true; // Same rank
        }
        return false;
    }
}

class Deck {
    constructor() {
        this.cards = [];
        this.initializeDeck();
    }

    initializeDeck() {
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        const ranks = [
            { rank: '2', value: 2 },
            { rank: '3', value: 3 },
            { rank: '4', value: 4 },
            { rank: '5', value: 5 },
            { rank: '6', value: 6 },
            { rank: '7', value: 7 },
            { rank: '8', value: 8 },
            { rank: '9', value: 9 },
            { rank: '10', value: 10 },
            { rank: 'J', value: 11 },
            { rank: 'Q', value: 12 },
            { rank: 'K', value: 13 },
            { rank: 'A', value: 14 }
        ];

        this.cards = [];
        // Add regular cards
        for (const suit of suits) {
            for (const { rank, value } of ranks) {
                this.cards.push(new Card(suit, rank, value));
            }
        }
        // Add 2 Jokers
        this.cards.push(new Card('joker', 'Joker', 15, true));
        this.cards.push(new Card('joker', 'Joker', 15, true));
        
        this.shuffle();
    }

    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    draw() {
        if (this.cards.length === 0) {
            this.initializeDeck();
        }
        return this.cards.pop();
    }

    drawMultiple(count) {
        const drawnCards = [];
        for (let i = 0; i < count; i++) {
            drawnCards.push(this.draw());
        }
        return drawnCards;
    }

    getCount() {
        return this.cards.length;
    }
}

class Player {
    constructor(name, isAI = false) {
        this.name = name;
        this.hand = [];
        this.isAI = isAI;
    }

    addCard(card) {
        this.hand.push(card);
    }

    addCards(cards) {
        this.hand.push(...cards);
    }

    removeCard(card) {
        const index = this.hand.indexOf(card);
        if (index > -1) {
            this.hand.splice(index, 1);
        }
    }

    getHandSize() {
        return this.hand.length;
    }

    hasPlayableCard(topCard, currentSuit, drawPending = 0) {
        return this.hand.some(card => card.canPlayOn(topCard, currentSuit, drawPending));
    }

    getPlayableCards(topCard, currentSuit, drawPending = 0) {
        return this.hand.filter(card => card.canPlayOn(topCard, currentSuit, drawPending));
    }

    hasWon() {
        return this.hand.length === 0;
    }
}

class Game {
    constructor() {
        this.deck = new Deck();
        this.discardPile = [];
        this.players = [];
        this.currentPlayerIndex = 0;
        this.direction = 1; // 1 for clockwise, -1 for counter-clockwise
        this.currentSuit = null;
        this.gameOver = false;
        this.drawPending = 0;
        this.skipPending = 0;
        this.waitingForSuitChoice = false;
        this.waitingForJokerChoice = false;
        this.pendingJokerCard = null;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        document.getElementById('newGameBtn').addEventListener('click', () => this.startNewGame());
        document.getElementById('drawCardBtn').addEventListener('click', () => this.playerDrawCard());
        document.getElementById('passBtn').addEventListener('click', () => this.playerPassTurn());
        document.getElementById('playAgainBtn').addEventListener('click', () => this.startNewGame());
        
        document.querySelectorAll('.suit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.chooseSuit(e.target.dataset.suit));
        });
        
        document.getElementById('confirmJokerBtn').addEventListener('click', () => this.confirmJokerChoice());
        
        document.querySelectorAll('.joker-suit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectJokerSuit(e.target.dataset.suit));
        });
        
        document.getElementById('howToPlayBtn').addEventListener('click', () => this.showHowToPlay());
        
        document.getElementById('closeHowToPlayBtn').addEventListener('click', () => this.closeHowToPlay());
        
        const howToPlayModal = document.getElementById('howToPlayModal');
        if (howToPlayModal) {
            howToPlayModal.addEventListener('click', (e) => {
                if (e.target === howToPlayModal) {
                    this.closeHowToPlay();
                }
            });
        }
    }

    showHowToPlay() {
        const modal = document.getElementById('howToPlayModal');
        if (modal) {
            modal.style.display = 'flex';
        }
    }

    closeHowToPlay() {
        const modal = document.getElementById('howToPlayModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }

    startNewGame() {
        const aiCount = parseInt(document.getElementById('aiCount').value);
        
        // Reset game state
        this.deck = new Deck();
        this.discardPile = [];
        this.players = [];
        this.currentPlayerIndex = 0;
        this.direction = 1;
        this.currentSuit = null;
        this.gameOver = false;
        this.drawPending = 0;
        this.skipPending = 0;
        this.waitingForSuitChoice = false;
        this.waitingForJokerChoice = false;
        this.pendingJokerCard = null;
        
        // Hide game over modal
        document.getElementById('gameOverModal').style.display = 'none';
        
        // Create players
        this.players.push(new Player('You', false));
        for (let i = 1; i <= aiCount; i++) {
            this.players.push(new Player(`AI Player ${i}`, true));
        }
        
        // Deal initial cards
        this.dealInitialCards();
        
        // Start discard pile with a non-special card
        let firstCard;
        do {
            firstCard = this.deck.draw();
        } while (firstCard.isSpecial());
        
        this.discardPile.push(firstCard);
        this.currentSuit = firstCard.suit;
        
        // Update UI
        this.updateUI();
        this.showMessage('Game started! Your turn.');
        
        // If first player is AI, make their move
        if (this.players[this.currentPlayerIndex].isAI) {
            setTimeout(() => this.makeAIMove(), 1000);
        }
    }

    dealInitialCards() {
        const cardsPerPlayer = 7;
        for (let i = 0; i < cardsPerPlayer; i++) {
            for (const player of this.players) {
                player.addCard(this.deck.draw());
            }
        }
    }

    getCurrentPlayer() {
        return this.players[this.currentPlayerIndex];
    }

    getTopCard() {
        return this.discardPile[this.discardPile.length - 1];
    }

    nextTurn() {
        if (this.skipPending > 0) {
            this.skipPending--;
            this.currentPlayerIndex = (this.currentPlayerIndex + this.direction + this.players.length) % this.players.length;
        }
        
        this.currentPlayerIndex = (this.currentPlayerIndex + this.direction + this.players.length) % this.players.length;
        
        // Check for win
        if (this.getCurrentPlayer().hasWon()) {
            this.endGame();
            return;
        }
        
        this.updateUI();
        
        // If next player is AI, make their move
        if (this.getCurrentPlayer().isAI && !this.gameOver) {
            setTimeout(() => this.makeAIMove(), 1500);
        }
    }

    playCard(player, card, chosenSuit = null) {
        player.removeCard(card);
        this.discardPile.push(card);
        
        // Handle special cards
        this.handleSpecialCard(card, chosenSuit);
        
        // Update current suit if not a wild card
        if (card.rank !== 'K' && card.rank !== 'A') {
            this.currentSuit = card.suit;
        }
        
        // Check for win
        if (player.hasWon()) {
            this.endGame();
            return;
        }
        
        this.nextTurn();
    }

    handleSpecialCard(card, chosenSuit = null) {
        switch (card.rank) {
            case '10': // Reverse
                this.direction *= -1;
                this.showMessage(`${card.rank} of ${card.suit} - Direction reversed!`);
                break;
            case 'J': // Skip
                this.skipPending = 1;
                this.showMessage(`${card.rank} of ${card.suit} - Next player skipped!`);
                break;
            case 'Q': // Draw 2
                this.drawPending += 2;
                this.showMessage(`${card.rank} of ${card.suit} - Next player draws 2!`);
                break;
            case 'K': // Draw 4 wild
                this.drawPending += 4;
                if (chosenSuit) {
                    this.currentSuit = chosenSuit;
                    this.showMessage(`${card.rank} - Wild draw 4! Suit changed to ${chosenSuit}`);
                } else {
                    this.showMessage(`${card.rank} - Wild draw 4!`);
                }
                break;
            case 'A': // Wild
                if (chosenSuit) {
                    this.currentSuit = chosenSuit;
                    this.showMessage(`${card.rank} - Wild! Suit changed to ${chosenSuit}`);
                } else {
                    this.showMessage(`${card.rank} - Wild!`);
                }
                break;
        }
    }

    playerDrawCard() {
        if (this.gameOver || this.getCurrentPlayer().isAI || this.waitingForSuitChoice || this.waitingForJokerChoice) return;
        
        const player = this.getCurrentPlayer();
        let cardsToDraw = 1;
        let forcedDraw = false;
        
        if (this.drawPending > 0) {
            cardsToDraw = this.drawPending;
            this.drawPending = 0;
            forcedDraw = true;
        }
        
        const drawnCards = this.deck.drawMultiple(cardsToDraw);
        player.addCards(drawnCards);
        
        this.showMessage(`You drew ${cardsToDraw} card(s).`);
        
        // If this was a forced draw (due to Q/K), turn automatically passes
        if (forcedDraw) {
            this.nextTurn();
            return;
        }
        
        // Check if player can play any of the drawn cards
        const topCard = this.getTopCard();
        const canPlay = drawnCards.some(card => card.canPlayOn(topCard, this.currentSuit, this.drawPending));
        
        if (!canPlay) {
            this.nextTurn();
        } else {
            this.updateUI();
        }
    }

    playerPassTurn() {
        if (this.gameOver || this.getCurrentPlayer().isAI || this.waitingForSuitChoice || this.waitingForJokerChoice) return;
        
        // If there are pending draws, player must draw first
        if (this.drawPending > 0) {
            this.playerDrawCard();
            return;
        }
        
        this.nextTurn();
    }

    chooseSuit(suit) {
        if (!this.waitingForSuitChoice || !this.pendingCard) return;
        
        const player = this.getCurrentPlayer();
        const card = this.pendingCard;
        
        // Play the pending card with the chosen suit
        this.playCard(player, card, suit);
        
        // Clear the pending card and suit choice state
        this.pendingCard = null;
        this.waitingForSuitChoice = false;
        document.getElementById('suitSelector').style.display = 'none';
    }

    selectJokerSuit(suit) {
        if (!this.waitingForJokerChoice) return;
        
        // Store the selected suit (will be used when confirming Joker)
        this.selectedJokerSuit = suit;
        
        // Update button states to show selection
        document.querySelectorAll('.joker-suit-btn').forEach(btn => {
            btn.style.opacity = btn.dataset.suit === suit ? '1' : '0.6';
        });
    }

    confirmJokerChoice() {
        if (!this.waitingForJokerChoice || !this.pendingJokerCard) return;
        
        const player = this.getCurrentPlayer();
        const selectedRank = document.getElementById('jokerRank').value;
        const selectedSuit = this.selectedJokerSuit;
        
        if (!selectedSuit) {
            this.showMessage('Please select a suit for the Joker!');
            return;
        }
        
        // Create a temporary card with the selected properties for the game logic
        const tempCard = new Card(selectedSuit, selectedRank, this.getCardValue(selectedRank));
        
        // Handle the special card effect based on selected rank
        this.handleSpecialCard(tempCard, selectedSuit);
        
        // Update current suit
        this.currentSuit = selectedSuit;
        
        // Play the actual Joker card
        player.removeCard(this.pendingJokerCard);
        this.discardPile.push(this.pendingJokerCard);
        
        // Show message about what the Joker became
        const rankText = this.getRankDisplayName(selectedRank);
        this.showMessage(`Joker played as ${rankText} of ${selectedSuit}!`);
        
        // Clear Joker selection state
        this.pendingJokerCard = null;
        this.waitingForJokerChoice = false;
        this.selectedJokerSuit = null;
        document.getElementById('jokerSelector').style.display = 'none';
        
        // Reset button states
        document.querySelectorAll('.joker-suit-btn').forEach(btn => {
            btn.style.opacity = '1';
        });
        
        // Check for win
        if (player.hasWon()) {
            this.endGame();
            return;
        }
        
        this.nextTurn();
    }

    getCardValue(rank) {
        const values = {
            '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
            '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
        };
        return values[rank] || 0;
    }

    getRankDisplayName(rank) {
        const names = {
            '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
            '10': '10', 'J': 'Jack (Skip)', 'Q': 'Queen (Draw 2)', 'K': 'King (Draw 4 Wild)', 'A': 'Ace (Wild)'
        };
        return names[rank] || rank;
    }

    makeAIMove() {
        if (this.gameOver) return;
        
        const player = this.getCurrentPlayer();
        const topCard = this.getTopCard();
        
        // Check if AI can stack draw cards before being forced to draw
        if (this.drawPending > 0) {
            const topCard = this.getTopCard();
            const stackableCards = player.hand.filter(card => {
                if (topCard.rank === 'Q' && card.rank === 'Q') return true;
                if (topCard.rank === 'K' && card.rank === 'K') return true;
                return false;
            });
            
            if (stackableCards.length > 0) {
                // Stack the draw card
                const cardToPlay = stackableCards[0];
                this.playAICard(player, cardToPlay);
                return;
            } else {
                // Must draw the cards
                const drawnCards = this.deck.drawMultiple(this.drawPending);
                player.addCards(drawnCards);
                this.showMessage(`${player.name} drew ${this.drawPending} cards.`);
                this.drawPending = 0;
                this.nextTurn();
                return;
            }
        }
        
        const playableCards = player.getPlayableCards(topCard, this.currentSuit, this.drawPending);
        
        if (playableCards.length === 0) {
            // Draw a card
            const drawnCard = this.deck.draw();
            player.addCard(drawnCard);
            this.showMessage(`${player.name} drew a card.`);
            
            // Check if the drawn card can be played
            if (drawnCard.canPlayOn(topCard, this.currentSuit, this.drawPending)) {
                setTimeout(() => {
                    this.playAICard(player, drawnCard);
                }, 1000);
            } else {
                this.nextTurn();
            }
        } else {
            // Play a strategic card
            const cardToPlay = this.chooseStrategicCard(playableCards);
            this.playAICard(player, cardToPlay);
        }
    }

    chooseStrategicCard(playableCards) {
        // Prioritize special cards in strategic order
        const specialCards = playableCards.filter(card => card.isSpecial());
        const regularCards = playableCards.filter(card => !card.isSpecial());
        
        // If there are pending draws, prioritize stacking the same type
        if (this.drawPending > 0) {
            const topCard = this.getTopCard();
            if (topCard.rank === 'Q') {
                const stackableQueens = playableCards.filter(card => card.rank === 'Q');
                if (stackableQueens.length > 0) return stackableQueens[0];
            } else if (topCard.rank === 'K') {
                const stackableKings = playableCards.filter(card => card.rank === 'K');
                if (stackableKings.length > 0) return stackableKings[0];
            }
        }
        
        // Prefer draw cards when opponents have few cards
        const opponents = this.players.filter((p, i) => i !== this.currentPlayerIndex);
        const opponentsWithFewCards = opponents.some(p => p.getHandSize() <= 3);
        
        if (opponentsWithFewCards) {
            const drawCards = specialCards.filter(card => card.rank === 'Q' || card.rank === 'K');
            if (drawCards.length > 0) return drawCards[0];
        }
        
        // Play wild cards when we have many cards
        const currentPlayer = this.getCurrentPlayer();
        if (currentPlayer.getHandSize() > 5) {
            const wildCards = specialCards.filter(card => card.rank === 'A' || card.rank === 'K');
            if (wildCards.length > 0) return wildCards[0];
        }
        
        // Otherwise play any special card
        if (specialCards.length > 0) return specialCards[0];
        
        // Play regular card
        return regularCards[0];
    }

    playAICard(player, card) {
        let chosenSuit = null;
        
        if (card.isJoker) {
            // AI chooses best card for Joker based on strategy
            const bestChoice = this.chooseAIGokerCard(player);
            const tempCard = new Card(bestChoice.suit, bestChoice.rank, this.getCardValue(bestChoice.rank));
            
            // Handle the special card effect
            this.handleSpecialCard(tempCard, bestChoice.suit);
            
            // Update current suit
            this.currentSuit = bestChoice.suit;
            
            // Play the actual Joker card
            player.removeCard(card);
            this.discardPile.push(card);
            
            // Show message
            const rankText = this.getRankDisplayName(bestChoice.rank);
            this.showMessage(`${player.name} played Joker as ${rankText} of ${bestChoice.suit}!`);
            
            // Check for win
            if (player.hasWon()) {
                this.endGame();
                return;
            }
            
            this.nextTurn();
            return;
        }
        
        if (card.rank === 'K' || card.rank === 'A') {
            // Choose suit based on what AI has most of
            const suitCounts = {};
            for (const playerCard of player.hand) {
                suitCounts[playerCard.suit] = (suitCounts[playerCard.suit] || 0) + 1;
            }
           
            chosenSuit = Object.keys(suitCounts).reduce((a, b) =>
                suitCounts[a] > suitCounts[b] ? a : b
            );
        }
        
        this.playCard(player, card, chosenSuit);
    }

    chooseAIGokerCard(player) {
        const topCard = this.getTopCard();
        const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
        
        // Get suit counts to prefer suits AI has more of
        const suitCounts = {};
        for (const playerCard of player.hand) {
            if (!playerCard.isJoker) {
                suitCounts[playerCard.suit] = (suitCounts[playerCard.suit] || 0) + 1;
            }
        }
        
        // Sort suits by count (descending)
        const sortedSuits = suits.sort((a, b) => (suitCounts[b] || 0) - (suitCounts[a] || 0));
        const bestSuit = sortedSuits[0];
        
        // Choose rank based on game situation
        const opponents = this.players.filter((p, i) => i !== this.currentPlayerIndex);
        const opponentsWithFewCards = opponents.some(p => p.getHandSize() <= 3);
        
        if (opponentsWithFewCards && this.drawPending === 0) {
            // Prefer draw cards when opponents have few cards
            return { suit: bestSuit, rank: 'Q' }; // Draw 2
        }
        
        if (player.getHandSize() > 5) {
            // Prefer wild cards when AI has many cards
            return { suit: bestSuit, rank: 'K' }; // Draw 4 Wild
        }
        
        // Default to a safe choice
        return { suit: bestSuit, rank: 'A' }; // Wild
    }

    endGame() {
        this.gameOver = true;
        // Refresh UI so the final card played is visible before showing the modal
        this.updateUI();
        const winner = this.getCurrentPlayer();
        document.getElementById('winnerMessage').textContent = `${winner.name} wins!`;
        document.getElementById('gameOverModal').style.display = 'flex';
    }

    showMessage(message) {
        document.getElementById('gameMessage').textContent = message;
    }

    updateUI() {
        // Update deck count
        document.getElementById('deckCount').textContent = this.deck.getCount();
        
        // Update current suit
        const currentSuitElement = document.getElementById('currentSuit');
        if (this.currentSuit) {
            const symbols = {
                'hearts': '♥',
                'diamonds': '♦',
                'clubs': '♣',
                'spades': '♠'
            };
            currentSuitElement.textContent = symbols[this.currentSuit] || this.currentSuit;
            currentSuitElement.style.color = (this.currentSuit === 'hearts' || this.currentSuit === 'diamonds') ? '#e74c3c' : '#2c3e50';
            currentSuitElement.style.fontSize = '24px';
        } else {
            currentSuitElement.textContent = 'None';
            currentSuitElement.style.color = '#555';
            currentSuitElement.style.fontSize = '16px';
        }
        
        // Update current player
        document.getElementById('currentPlayer').textContent = this.getCurrentPlayer().name;
        
        // Update direction
        const directionElement = document.getElementById('direction');
        directionElement.textContent = this.direction === 1 ? '→' : '←';
        
        // Update discard pile
        const discardPile = document.getElementById('discardPile');
        const topCard = this.getTopCard();
        if (topCard) {
            discardPile.innerHTML = this.createCardHTML(topCard, false);
        }
        
        // Update player hand
        this.updatePlayerHand();
        
        // Update AI players
        this.updateAIPlayers();
        
        // Update controls
        const isPlayerTurn = !this.getCurrentPlayer().isAI && !this.gameOver;
        const hasPendingDraws = this.drawPending > 0;
        
        // If there are pending draws, only show draw button (pass is disabled)
        document.getElementById('drawCardBtn').disabled = !isPlayerTurn || this.waitingForSuitChoice;
        document.getElementById('passBtn').disabled = !isPlayerTurn || this.waitingForSuitChoice || hasPendingDraws;
        
        // Highlight current AI player
        document.querySelectorAll('.ai-player').forEach((el, index) => {
            el.classList.toggle('active', index + 1 === this.currentPlayerIndex && this.getCurrentPlayer().isAI);
        });
    }

    updatePlayerHand() {
        const playerHand = document.getElementById('playerHand');
        const player = this.players[0]; // Human player is always first
        const topCard = this.getTopCard();
        
        playerHand.innerHTML = '';
        
        for (const card of player.hand) {
            let isPlayable = card.canPlayOn(topCard, this.currentSuit, this.drawPending);
            
            // If there are pending draws, only allow stacking the same type
            if (this.drawPending > 0) {
                isPlayable = (topCard.rank === 'Q' && card.rank === 'Q') ||
                           (topCard.rank === 'K' && card.rank === 'K') ||
                           (card.rank === 'K' || card.rank === 'A') || // Wild cards can always be played
                           card.isJoker; // Jokers can always be played
            }
            
            const cardElement = this.createCardElement(card, isPlayable);
            playerHand.appendChild(cardElement);
        }
    }

    updateAIPlayers() {
        for (let i = 1; i < this.players.length; i++) {
            const player = this.players[i];
            const aiHand = document.getElementById(`ai${i}-hand`);
            const aiCount = document.getElementById(`ai${i}-count`);
            
            aiHand.innerHTML = '';
            for (let j = 0; j < player.getHandSize(); j++) {
                const cardBack = document.createElement('div');
                cardBack.className = 'card ai-card';
                cardBack.innerHTML = '<div class="card-back">🂠</div>';
                aiHand.appendChild(cardBack);
            }
            
            aiCount.textContent = player.getHandSize();
        }
        
        // Hide unused AI player sections
        for (let i = this.players.length; i <= 3; i++) {
            document.getElementById(`ai${i}`).style.display = 'none';
        }
        for (let i = 1; i < this.players.length; i++) {
            document.getElementById(`ai${i}`).style.display = 'block';
        }
    }

    createCardElement(card, isPlayable) {
        const cardDiv = document.createElement('div');
        const cardClass = card.isJoker ? 'joker' : card.suit;
        cardDiv.className = `card ${cardClass} ${isPlayable ? 'playable' : ''}`;
        
        if (card.isJoker) {
            cardDiv.innerHTML = `
                <div class="card-rank">${card.rank}</div>
                <div class="card-suit">${card.getSuitSymbol()}</div>
            `;
        } else {
            cardDiv.innerHTML = `
                <div class="card-rank-small">${card.rank}</div>
                <div class="card-suit-small">${card.getSuitSymbol()}</div>
                <div class="card-rank">${card.rank}</div>
                <div class="card-suit">${card.getSuitSymbol()}</div>
                <div class="card-rank-bottom">${card.rank}</div>
                <div class="card-suit-bottom">${card.getSuitSymbol()}</div>
            `;
        }
        
        if (isPlayable && !this.getCurrentPlayer().isAI && !this.gameOver) {
            cardDiv.addEventListener('click', () => this.playerPlayCard(card));
        }
        
        return cardDiv;
    }

    createCardHTML(card, isClickable = false) {
        const clickableClass = isClickable ? 'playable' : '';
        const cardClass = card.isJoker ? 'joker' : card.suit;
        
        if (card.isJoker) {
            return `
                <div class="card ${cardClass} ${clickableClass}">
                    <div class="card-rank">${card.rank}</div>
                    <div class="card-suit">${card.getSuitSymbol()}</div>
                </div>
            `;
        } else {
            return `
                <div class="card ${cardClass} ${clickableClass}">
                    <div class="card-rank-small">${card.rank}</div>
                    <div class="card-suit-small">${card.getSuitSymbol()}</div>
                    <div class="card-rank">${card.rank}</div>
                    <div class="card-suit">${card.getSuitSymbol()}</div>
                    <div class="card-rank-bottom">${card.rank}</div>
                    <div class="card-suit-bottom">${card.getSuitSymbol()}</div>
                </div>
            `;
        }
    }

    playerPlayCard(card) {
        if (this.gameOver || this.getCurrentPlayer().isAI || this.waitingForSuitChoice || this.waitingForJokerChoice) return;
        
        const player = this.getCurrentPlayer();
        const topCard = this.getTopCard();
        
        if (!card.canPlayOn(topCard, this.currentSuit, this.drawPending)) {
            this.showMessage("You can't play that card!");
            return;
        }
        
        // Handle wild cards and Jokers
        if (card.rank === 'K' || card.rank === 'A') {
            this.waitingForSuitChoice = true;
            document.getElementById('suitSelector').style.display = 'block';
            this.showMessage('Choose a suit!');
            
            // Store the card to play after suit selection
            this.pendingCard = card;
        } else if (card.isJoker) {
            this.waitingForJokerChoice = true;
            document.getElementById('jokerSelector').style.display = 'block';
            this.showMessage('Choose a card for the Joker!');
            
            // Store the card to play after selection
            this.pendingJokerCard = card;
        } else {
            this.playCard(player, card);
        }
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
});
