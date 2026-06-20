using { sap.capire.tictactoe } from '../db/tictactoe-model';

type IAMoveResult {
  move: Integer;
}

service TicTacToeService {
  entity Games as projection on tictactoe.Games;
  action iamove(gameState: { XPoints: Integer; OPoints: Integer }) returns IAMoveResult;
}
