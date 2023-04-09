/// Signup
export const CLIENT_ID = process.env.DISCORD_CLIENT_ID;
export const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET;
export const REDIRECT_URL = process.env.DISCORD_REDIRECT_URL;
export const CONNECTION_URL = process.env.DISCORD_SIGNUP_URL;
export const redirect = encodeURIComponent(REDIRECT_URL);

/// Gameconfig record/object
export const BALLOON_SPEED = 3;
export const MAX_PLAYER_BALLOON_COUNT = 10;
export const HOUSE_CUT = 0.05;
export const AFFILIATE_RAKE = 0.1;
export const MAX_INACTIVE_ROUNDS_FOR_PLAYER = 2; // The maximum number of rounds a user can sit out, without getting kicked from the game
export const INCREASING_TIME = 1000; // Add more Seconds everytime somebody bets
export const START_INCREASING_TIME = 15000; // Add 15 Seconds when the 2nd player place bet
export const WINNER_SCREEN_PAUSE_TIME = 7000; // Winner result pause time

/// Auth

// TODO: Add salt at some point
export const message = "pop!012345678901234567890123456789";
export const maxPlayerClients = 10; // Change this
