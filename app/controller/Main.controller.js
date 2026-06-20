sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/ui/core/Fragment"
], function (Controller, MessageToast, Fragment) {
  "use strict";
  return Controller.extend("tictactoe.controller.Main", {
    onInit: function () {
      // Main controller (wrapper). Router initialization is handled in Component.
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.getRoute("main").attachPatternMatched(this._onRouteMatchedMain, this);
    },

    _onRouteMatchedMain: function (oEvent) {
      this._refreshTable();
    },

    _refreshTable: function () {
      var oAppServModel = this.getOwnerComponent().getModel("appServ");
      if (oAppServModel) {
        oAppServModel.refresh();
      }
    },

    _showGameModeDialog: function () {
      var self = this;
      var oView = this.getView();

      if (this._gameModeDialog) {
        this._gameModeDialog.open();
      } else {
        Fragment.load({
          id: oView.getId(),
          name: "tictactoe.view.dialog.ModelDialog",
          controller: this
        }).then((dialog) => {
          this._gameModeDialog = dialog;
          oView.addDependent(dialog);
          dialog.open();
        });
      }
        
    },

    onGameModeOK: function () {
      this._gameModeDialog.close();
      this.getOwnerComponent().getRouter().navTo("game", {
        difficulty: this.getOwnerComponent().getModel().getProperty("/currentDifficulty"),
        gameMode: this.byId("gameModeGroup").getSelectedButton().getText()
      });
    },

    onGameModeCancel: function () {
      this._gameModeDialog.close();
    },

    onNavigateToGameEasy: function () {
      this.getOwnerComponent().getModel().setProperty("/currentDifficulty", "easy");
      this._showGameModeDialog();
    },

    onNavigateToGame2p: function () {
      this.getOwnerComponent().getModel().setProperty("/currentDifficulty", "2p");
      this._showGameModeDialog();
    },

    onNavigateToGameNormal: function () {
      this.getOwnerComponent().getModel().setProperty("/currentDifficulty", "normal");
      this._showGameModeDialog();
    },

    isOngoing: function (sStatus) {
      return sStatus === 'ongoing';
    },

    onPlayGame: function (oEvent) {
      var oGameData = oEvent.getSource().getBindingContext('appServ').getObject();
      this.getOwnerComponent().getModel().setProperty("/ongoingGame", oGameData);
      
      this.getOwnerComponent().getRouter().navTo("gameOngoing");
    }
  });
});
