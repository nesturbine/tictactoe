sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/core/routing/History",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast"
], function (Controller, History, JSONModel, MessageToast) {
  "use strict";
  return Controller.extend("tictactoe.controller.Game", {
    onInit: function () {
      var oModel = this.getOwnerComponent().getModel();
      oModel.setProperty("/gridCells", [ 1,2,4,8,16,32,64,128,256 ]);
      oModel.setProperty("/winningCombinations", [ 7,56,448,73,146,292,273,84 ]);

      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("game").attachPatternMatched(this._onRouteMatched, this);
      oRouter.getRoute("gameOngoing").attachPatternMatched(this._onRouteMatchedOngoing, this);
    },

    _onRouteMatched: function (oEvent) {
      var sDifficulty = oEvent.getParameter("arguments").difficulty;
      var sGameMode = oEvent.getParameter("arguments").gameMode;
      var oModel = this.getOwnerComponent().getModel();
      oModel.setProperty('/ongoingGame', {});
      oModel.setProperty("/currentDifficulty", sDifficulty);
      oModel.setProperty("/gameMode", sGameMode);
      oModel.setProperty("/currentPlayer", "X");
      oModel.setProperty("/XPoints", 0);
      oModel.setProperty("/OPoints", 0);
      oModel.setProperty("/remainingTurns", 9);
      this._cleanBoard();
    },

    _onRouteMatchedOngoing: function (oEvent) {
      var oModel = this.getOwnerComponent().getModel();
      var oOngoingGame = oModel.getProperty("/ongoingGame");
      this._cleanBoard();
      if (oOngoingGame) {
        oModel.setProperty("/currentDifficulty", oOngoingGame.difficulty);
        oModel.setProperty("/gameMode", oOngoingGame.gameMode);
        oModel.setProperty("/currentPlayer", "X");
        oModel.setProperty("/XWins", oOngoingGame.xWins || 0);
        oModel.setProperty("/OWins", oOngoingGame.oWins || 0);
        oModel.setProperty("/XPoints", 0);
        oModel.setProperty("/OPoints", 0);
        oModel.setProperty("/remainingTurns", 9);
      }
    },

    onCellPressGrid: function (oEvent) {
      var oSource = oEvent.getSource();
      if (oSource.getSrc()) {
        return; // Cell already occupied
      }
      var oModel = this.getOwnerComponent().getModel();
      var sCurrent = oModel.getProperty('/currentPlayer') || 'X';
      var sSrc = sCurrent === 'X' ? '../icons/x.png' : '../icons/o.png';
      if (oSource && oSource.setSrc) {
        oSource.setSrc(sSrc);
      }
      this._makeMove(oSource.data('position'));
    },

    _makeMove: function (sPosition) {
      var oModel = this.getOwnerComponent().getModel();
      var iValue = oModel.getProperty('/gridCells')[parseInt(sPosition, 10)];
      var sCurrent = oModel.getProperty('/currentPlayer') || 'X';
      var iPoints = oModel.getProperty(sCurrent === 'X' ? '/XPoints' : '/OPoints') || 0;
      oModel.setProperty(sCurrent === 'X' ? '/XPoints' : '/OPoints', iPoints + iValue);

      var sNext = sCurrent === 'X' ? 'O' : 'X';
      oModel.setProperty('/currentPlayer', sNext);
      this._checkWinner();

      var sDifficulty = oModel.getProperty('/currentDifficulty');
      if (sDifficulty !== '2p' && sNext === 'O') {
        if (sDifficulty === 'easy') {
          this._makeEasyAIMove();
        } else {
          this._makeNormalAIMove();
        }
      }

      this._checkDraw();
    },

    _checkDraw: function () {
      var oModel = this.getOwnerComponent().getModel();
      oModel.setProperty("/remainingTurns", oModel.getProperty("/remainingTurns") - 1);
      if (oModel.getProperty("/remainingTurns") === 0) {
        this._cleanBoard();
      }
    },

    _checkWinner: function () {
      var oModel = this.getOwnerComponent().getModel();
      var aWinning = oModel.getProperty('/winningCombinations') || [];
      var iXPoints = oModel.getProperty('/XPoints') || 0;
      var iOPoints = oModel.getProperty('/OPoints') || 0;

      if (aWinning.indexOf(iXPoints) !== -1) {
        this._addWinningPoints('X');
        this._cleanBoard();
        
      }
      if (aWinning.indexOf(iOPoints) !== -1) {
        this._addWinningPoints('O');
        this._cleanBoard();
      }
     
    },

    _addWinningPoints: function (sPlayer) {
        var oModel = this.getOwnerComponent().getModel();
        oModel.setProperty('/' + sPlayer + 'Wins', oModel.getProperty('/' + sPlayer + 'Wins')? oModel.getProperty('/' + sPlayer + 'Wins') + 1 : 1);
        if (oModel.getProperty('/' + sPlayer + 'Wins') === (parseInt(parseInt(oModel.getProperty('/gameMode')) / 2) + 1)) {
          MessageToast.show(sPlayer + ' has won!');
          oModel.setProperty('/gameStatus', 'finished');
          oModel.setProperty('/gameWinner', sPlayer);
          this._saveGame();
        }
    },

    _makeEasyAIMove: function () {
      var oView = this.getView();
      var oBoard = this.byId("ticTacToeBoardGrid");
      var aItems = (oBoard && oBoard.getItems) ? oBoard.getItems() : [];
      var aiExceptions = [];
      if (!aItems || aItems.length === 0) {
        return;
      }

      var maxAttempts = aItems.length;
      while (aiExceptions.length < maxAttempts) {
        var iRand = Math.floor(Math.random() * 9); // 0..8
        if (aiExceptions.indexOf(iRand) !== -1) {
          continue;
        }
        var oItem = aItems[iRand];

        if (oItem && oItem.getSrc()) {
          aiExceptions.push(iRand);
          continue;
        }
       
        oItem.firePress();
        return;
      }
      this._checkDraw();
    },

    _makeNormalAIMove: async function () {
      var oModel = this.getOwnerComponent().getModel();
      var aItems = this.byId("ticTacToeBoardGrid").getItems();
      this.getView().setBusy(true);


      var gameState = {
        XPoints: oModel.getProperty('/XPoints') || 0,
        OPoints: oModel.getProperty('/OPoints') || 0
      };

      try {
        var response = await fetch('/odata/v4/tic-tac-toe/iamove', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ gameState: gameState })
        });

        var result = await response.json();
        var iMove = result.move;
        aItems[oModel.getProperty('/gridCells').indexOf(iMove)].firePress();
        this.getView().setBusy(false);
      } catch (error) {
        MessageToast.show('Error getting AI move, pleaseplay the next move manually.');
        this.getView().setBusy(false);
      }
    },

    _cleanBoard: function () {
      var oModel = this.getOwnerComponent().getModel();
      oModel.setProperty("/currentPlayer", "X");
      oModel.setProperty("/XPoints", 0);
      oModel.setProperty("/OPoints", 0);
      oModel.setProperty("/remainingTurns", 9);

      var oBoard = this.byId("ticTacToeBoardGrid");
      var aItems = (oBoard && oBoard.getItems) ? oBoard.getItems() : [];
      for (var i = 0; i < aItems.length; i++) {
        var oItem = aItems[i];
        if (oItem && typeof oItem.getSrc === 'function') {
          var sSrc = oItem.getSrc();
          if (sSrc) {
            oItem.setSrc(null);
          }
        }
      }
    },

    onRefresh: function () {
      var oModel = this.getOwnerComponent().getModel();
      oModel.setProperty("/currentPlayer", "X");
      oModel.setProperty("/XPoints", 0);
      oModel.setProperty("/OPoints", 0);
      this._cleanBoard();
    },

    onSaveGame: function () {
      this._saveGame();
    },

    _saveGame: function () {
      var oModel = this.getOwnerComponent().getModel();
      

      var oGameData = {
        ID: globalThis.crypto.randomUUID(),
        difficulty: oModel.getProperty('/currentDifficulty') || '',
        currentPlayer: oModel.getProperty('/currentPlayer') || 'X',
        gameMode: oModel.getProperty('/gameMode') || '',
        xWins: oModel.getProperty('/XWins') || 0,
        oWins: oModel.getProperty('/OWins') || 0,
        status: oModel.getProperty('/gameStatus') || 'ongoing',
        winner: oModel.getProperty('/gameWinner') || '',
        createdAt: new Date().toISOString()
      };

      var that = this;
      var xhr = new XMLHttpRequest();

      if (oModel.getProperty('/ongoingGame/ID')?.length) {
        oGameData.ID = oModel.getProperty('/ongoingGame/ID');
        xhr.open('PATCH', '/odata/v4/tic-tac-toe/Games(' + oModel.getProperty('/ongoingGame/ID') + ')', true);
      } else {
        xhr.open('POST', '/odata/v4/tic-tac-toe/Games', true);
      }
      
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.onload = function () {
        if (xhr.status === 201 || xhr.status === 200) {
          MessageToast.show('Game saved successfully!');
          that.onNavBack();
        } else {
          MessageToast.show('Error saving game');
          that.onNavBack();
        }
      };
      xhr.onerror = function () {
        MessageToast.show('Error saving game');
        that.onNavBack();
      };
      xhr.send(JSON.stringify(oGameData));
    },

    onNavBack: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      var oHistory = History.getInstance();
      var sPreviousHash = oHistory.getPreviousHash();
      if (sPreviousHash !== undefined) {
        window.history.go(-1);
      } else {
        oRouter.navTo("main", {}, true);
      }
    }
  });
});
