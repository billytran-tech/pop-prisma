import Gameplays from "../../database/gameplays";

// Most Balloons Popped
// -Most SOL Bet
// -Longest Win Streak
// -Most Balloons Purchased

const leaderCount = 10; // Total to take for the leader boards

const getMostBalloonsPopped = () => {};

// const mostSolBet = () => {}; // Same as most balloons

// Returns users with the most balloons purchased
const mostBalloonsPurchased = async () => {
    const mostBalloons = await Gameplays.getMostBalloonsPurchased(leaderCount);

    return mostBalloons;
};

// Returns users with biggest payouts
const biggestWins = () => {};

const mostWins = () => {};

export default {
    mostBalloonsPurchased,
};
