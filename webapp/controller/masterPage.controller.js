sap.ui.define([
	"sap/ui/core/mvc/Controller",
	'sap/m/MessageToast',
	"sap/ui/core/routing/History",
	'sap/ui/core/Fragment',
	"Capacity-Planning/Capacity_Planning_App/localService/mockUser",
	"Capacity-Planning/Capacity_Planning_App/helper/APIHelper"
], function (Controller, MessageToast, History, Fragment, mockUser, APIHelper) {
	"use strict";
	var userEmailId = "";
	var currentUserRole = "";
	return Controller.extend("Capacity-Planning.Capacity_Planning_App.controller.masterPage", {
		onInit: async function (oEvent) {
			const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.getRoute("RouteHome").attachPatternMatched(this._onObjectMatched, this);
			this.getView().byId("page2").destroy();
			// let hash = sap.ui.core.UIComponent.getRouterFor(this).getHashChanger().getHash();
			// if ((hash== "holidayCalendar") || (hash=="")) { 
			// oRouter.navTo("RouteHome"); // By default open Sprint Planner
			// }
			// else{
			// 	oRouter.navTo(sap.ui.core.UIComponent.getRouterFor(this).getHashChanger().getHash()); // if reload was done on any other page
			// }
			var oSideNavigation = this.byId("sideNavigation");
			var bExpanded = oSideNavigation.getExpanded();
			oSideNavigation.setExpanded(!bExpanded);
			// this.onSideNavButtonPress();
			await this.onLoadCurrentUser().then(() => {
				userEmailId = this.getView().getModel("UserData").getData().email;
				// userEmailId = "g.konakanchi@sap.com";
				APIHelper.fetchActiveUserJiraProject(this.getView().getModel("UserData").getData().name).then((data) => {
					// await APIHelper.fetchActiveUserJiraProject("I341473").then((data) => {
					APIHelper.fetchTeamDetails(data.teamName).then(teamDetails => {
						for (const user of teamDetails.users) {
							if (user.email === userEmailId) {
								currentUserRole = user.role;
							}
						}
						this.createPersonnaView();
					});
				});
			});

		},
		onBeforeRendering: function () {
			this.oRouter = this.getOwnerComponent().getRouter();
			// if(currentUserRole=="User"){
			// sap.ui.core.UIComponent.getRouterFor(this).getHashChanger().getHash();
			// }
			let hash = sap.ui.core.UIComponent.getRouterFor(this).getHashChanger().getHash();
			if ((hash == "holidayCalendar") || (hash == "")) {
				this.oRouter.navTo("RouteHome"); // By default open Sprint Planner
				// this.oRouter.navTo("HelloJiraHome"); // By default open Stand Up
			}
		},

		_onObjectMatched: function (oEvent) {
			sap.ui.core.BusyIndicator.hide();
		},
		createPersonnaView: function () {
			if (currentUserRole != "User") {
				this.getView().byId("sideNavigation").getItem().getItems()[4].setVisible(true);
				this.getView().byId("sideNavigation").getItem().getItems()[5].setVisible(true);
			}
			//For disabling settings tab for now
			this.getView().byId("sideNavigation").getItem().getItems()[6].setVisible(false);
		},
		onPressShortcuts: function () {
			sap.ui.controller("Capacity-Planning.Capacity_Planning_App.controller.Home").onPressViewShortcuts();
		},
		onLoadCurrentUser: async function () {
			var e = this;
			var t = new sap.ui.model.json.JSONModel;
			this.getView().setModel(t, "UserData");
			sap.ui.getCore().setModel(t, "UserData");
			t.loadData("/services/userapi/attributes");
			return new Promise((resolve, reject) => {
				t.attachRequestCompleted(function t(a) {
					if (a.getParameter("success")) {
						// e.onLoadUserDetails();
						e.getView().getModel("UserData").setData({
							json: this.getJSON(),
							status: "Success"
						}, true);
						sap.ui.getCore().getModel("UserData").setData({
							json: this.getJSON(),
							status: "Success"
						}, true)
						resolve();
					} else {
						var s = a.getParameter("errorObject").textStatus;
						if (s) {
							this.setData("status", s)
						} else {
							this.setData("status", "Unknown error retrieving user info")
						}
						reject();
					}
				})
			});
		},

		navstyle: function (oEvent) {
			var oSelectedButton = oEvent.getSource();
			console.log(oSelectedButton);
			var oSBid = oSelectedButton.getId();
			console.log(oSBid);
			oSBid = "#" + oSBid;
			$(".productButton").removeClass("highlight");
			// highlight the button which is clicked
			$(oSBid).addClass("highlight");
		},

		onPressSettings: function () {
			const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.navTo("settings");
		},

		onItemSelect: function (oEvent) {
			const oItem = oEvent.getParameter('item');
			this.getView().setBusy(true);
			const sKey = oItem.getKey();
			// if (sap.ui.core.UIComponent.getRouterFor(this).getHashChanger().getHash() === sKey) {
			// 	this.getView().byId("page2").destroy();
			// }
			const navList = new Set([
				"RouteHome",
				"HelloJiraHome",
				"releaseView",
				"userRoles",
				"peopleView",
				"epicConf",
				"holidayCalendar",
				"settings"
			]);
			// if (sKey == "onPressCollapse") {
			// 	this.onCollapseExpandPress();
			// } else {
			if (navList.has(sKey)) {
				// sap.ui.core.BusyIndicator.show(0);
				const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
				oRouter.navTo(sKey);
				this.getView().setBusy(false)
				if (this.getView().byId("page2")) {
					function sleep(ms) {
						return new Promise(resolve => setTimeout(resolve, ms));
					}
					console.log("Hello");
					sleep.bind(this)(1000).then(() => {
						console.log("World!");
						this.getView().byId("page2").destroy();
						this.getView().setBusy(false);
					});
				}
			}
			// }
			// }
		},
		onCollapseExpandPress: function () {
			var oSideNavigation = this.byId("sideNavigation");
			var bExpanded = oSideNavigation.getExpanded();

			oSideNavigation.setExpanded(!bExpanded);
		},

		onSideNavButtonPress: function () {
			var oToolPage = this.byId("idapp");
			var bSideExpanded = oToolPage.getSideExpanded();
			this._setToggleButtonTooltip(bSideExpanded);
			oToolPage.setSideExpanded(!oToolPage.getSideExpanded());
		},
		_setToggleButtonTooltip: function (bLarge) {
			var oToggleButton = this.byId('sideNavigationToggleButton');
			if (bLarge) {
				oToggleButton.setTooltip('Large Size Navigation');
			} else {
				oToggleButton.setTooltip('Small Size Navigation');
			}
		},

		handleUserInfoButtonPress: function (oEvent) {
			const oButton = oEvent.getSource();

			if (!this._oPopover) {
				Fragment.load({
					name: "Capacity-Planning.Capacity_Planning_App.fragments.userinfo",
					controller: this
				}).then(function (oPopover) {
					this._oPopover = oPopover;
					this.getView().addDependent(this._oPopover);
					// this._oPopover.setModel(SessionService.getUserInfoModel());
					this._oPopover.openBy(oButton);
				}.bind(this));
			} else {
				this._oPopover.openBy(oButton);
			}
		},
		onSignOut: function () {
			window.location.href = "/logout";

		}

	});
});