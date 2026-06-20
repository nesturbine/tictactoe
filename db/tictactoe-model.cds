namespace sap.capire.tictactoe;

using { managed } from '@sap/cds/common';

entity Games : managed {
  key ID: UUID;
  difficulty: String; // easy, medium, hard, etc.
  gameMode: String;
  currentPlayer: String; // X or O (for ongoing games)
  xWins: Integer;
  oWins: Integer;
  status: String; // ongoing, finished
  winner: String; // X, O, or null if ongoing
}
