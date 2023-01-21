import { PopGameEngine } from "../pop/popGameEngine";
import { PopGameState } from "../pop/popGameState";
import Matter from "matter-js";

const gameState = new PopGameState();
const newGame = new PopGameEngine(gameState);

var render = Matter.Render.create({
    element: document.getElementById("container"),
    engine: newGame.engine,
    options: {
        width: 211,
        height: 314,
    },
});

Matter.Render.run(render);
