sap.ui.define([
	"sap/ui/core/mvc/Controller",
	'sap/ui/core/Fragment',
	"sap/m/MessageBox",
	"sap/m/MessageToast",
	"sap/ui/core/library",
	"sap/ui/core/format/DateFormat",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/table/Row",
	"sap/ui/layout/HorizontalLayout",
	"sap/ui/layout/VerticalLayout",
	"sap/m/Dialog",
	"sap/m/DialogType",
	"sap/m/Button",
	"sap/m/ButtonType",
	"sap/m/TextArea",
	'sap/m/Token',
	'sap/ui/export/library',
	'sap/ui/export/Spreadsheet',
	"Capacity-Planning/Capacity_Planning_App/model/UserModel",
	"Capacity-Planning/Capacity_Planning_App/model/EffortModel",
	"Capacity-Planning/Capacity_Planning_App/model/UserName",
	"Capacity-Planning/Capacity_Planning_App/localService/mockUser",
	"Capacity-Planning/Capacity_Planning_App/helper/APIHelper",
	"Capacity-Planning/Capacity_Planning_App/Utils/formatter",
], function (Controller, Fragment, MessageBox, MessageToast, library, DateFormat, Filter, FilterOperator, TableRow, HorizontalLayout,
	VerticalLayout,
	Dialog, DialogType, Button, ButtonType, TextArea, Token, exportLibrary, Spreadsheet, UserModel, EffortModel, UserNameModel,mockUser, APIHelper,
	Formatter) {
	"use strict";
	var s = library.CalendarType;
	var EdmType = exportLibrary.EdmType;
	var oEffortModel;
	var oTableModel;
	var BaseModel;
	var users;
	var productiveUsersId;
	var timer;
	var userTeam;
	var cloneByKeyItem;
	var activeSprint;
	var draftSprint;
	var companyHolidays;
	var planningByhours = false;
	var currentUserRole = "user";
	var jira_api_url = "https://jira.tools.sap";
	var backend_url = "http://10.236.6.63:8085/hello-jira-2.0/DispatchGetCall";
	var personna = 1;
	// var currentView = 0;
	var BaseEffortModel = JSON.parse(JSON.stringify(EffortModel));
	var BaseEffortWithoutLeave = JSON.parse(JSON.stringify(BaseEffortModel));
	return Controller.extend("Capacity-Planning.Capacity_Planning_App.controller.epicConf", {
		formatter: Formatter,
		oFormatYyyymmdd: null,
		onInit: async function () {
			this.oFormatYyyymmdd = DateFormat.getInstance({
				pattern: "yyyy-MM-dd",
				calendarType: s.Gregorian
			});
			await this.onLoadCurrentUser().then(() => {
				APIHelper.fetchActiveUserJiraProject(this.getView().getModel("UserData").getData().name).then((data) => {
					userTeam = data;
					// APIHelper.fetchTeamDetails(data.teamName).then(teamDetails => {
					// 	this.saveTeamModel(teamDetails);
					// });
					APIHelper.fetchEpicData(userTeam.teamName).then((data) => {
						this.onLoadEpic(JSON.parse(data.Json));
					});
					APIHelper.getEpicConfiguration.bind(this)(userTeam.teamName).then((data) => {
						this.setEpicConfigurationModel(data);
					});
				});
			});
			this.localModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(this.localModel, "localModel");
		},
		setEpicConfigurationModel: function (data) {
			if (data.length == 0) {
				data.jiraItem = [];
			}
			let items;
			items = new sap.ui.model.json.JSONModel({
				items: data
			});
			this.getView().setModel(items, "JiraEpicConfigurationModel");
		},
		setEpicConfigurationMapping: function (oEvent) {
			let selectedKey = oEvent.getSource().getSelectedKey();
			if (selectedKey != "") {
				let itemIndex = oEvent.getSource().getParent().getIndex();
				let selectedObject = this.getView().getModel("EpicModel").getData().Details.filter((a) => a.epicId == selectedKey)[0]
				let oData = this.getView().getModel("JiraEpicConfigurationModel").getData();
				oData.items[itemIndex].newJiraEpicName = selectedObject.epicName;
				oData.items[itemIndex].newjiraEpicId = selectedObject.epicId;
				this.getView().getModel("JiraEpicConfigurationModel").setData(oData);
				APIHelper.saveEpicConfiguration(oData.items[itemIndex], userTeam.teamName).then(() => {
					MessageToast.show("Saved");
				});
			}
		},
		onPressStartEpicMapping: async function () {
			sap.ui.controller("Capacity-Planning.Capacity_Planning_App.controller.Home").onPressStartEpicMapping();
		},
		updateJiraEpicConfiguration: async function () {
			var epicsConf = this.getView().getModel("JiraEpicConfigurationModel").getData();
			await APIHelper.fetchEpicData(userTeam.teamName).then((data) => {
				var flag = false;
				for (const ep of JSON.parse(data.Json).issues) {
					flag = false;
					for (let econf of epicsConf.items) {
						if (ep.key === econf.oldjiraEpicId) {
							flag = true;
						}
					}
					if (flag == false) {
						epicsConf.items.push({
							"oldjiraEpicId": ep.key,
							"oldJiraEpicName": ep.fields.summary,
							"newjiraEpicId": "",
							"newJiraEpicName": ""
						})
					}
				}
				// this.onLoadEpic(JSON.parse(data.Json));
			});
			this.getView().getModel("JiraEpicConfigurationModel").setData(epicsConf);
			// await APIHelper.jiraEpicSync(data).then(() => {
			// 	MessageToast.show("Epics Updated");
			// });
		},
		deleteEpicConfig: function (oEvent) {
			var model = this.getView().getModel("JiraEpicConfigurationModel");
			var modelData = model.getProperty("/items");
			var currentRowsIntex = oEvent.getSource().oParent.oBindingContexts.JiraEpicConfigurationModel.sPath.split("/")[2];
			APIHelper.deleteEpicConfiguration(modelData[currentRowsIntex]).then(() => {
				MessageToast.show("Deleted");
			});
			modelData.splice(currentRowsIntex, 1);
			model.setProperty("/items", modelData);
		},
		onLoadEpic: function (data) {
			let epics = [];
			// showing data in UI
			for (const ep of data.issues) {
				epics.push({
					"epicName": ep.fields.summary,
					"epicId": ep.key
				});
			}
			epics.push({
				"epicName": "No Epic",
				"epicId": "null"
			})
			var epicJson = new sap.ui.model.json.JSONModel({
				Details: epics
			});
			this.getView().setModel(epicJson, "EpicModel");
		},

		// saveTeamModel: function (teamDetails) {
		// 	// users = [];
		// 	var userEmailId = this.getView().getModel("UserData").getData().email;
		// 	try {
		// 		if (teamDetails.productiveUsers) {
		// 			for (let i of teamDetails.users) {
		// 				for (let j of teamDetails.productiveUsers) {
		// 					if (i.userId == j.userId) {
		// 						i.isProductive = true;
		// 					}
		// 				}
		// 				// users.push(i.userId);
		// 				if (!i.isProductive) {
		// 					i.isProductive = false;
		// 				}
		// 			}
		// 		}
		// 		for (const user of teamDetails.users) {
		// 			if (user.email === userEmailId) {
		// 				currentUserRole = user.role;
		// 			}
		// 			UserNameModel.userMapping[user.userId] = user.name;
		// 			user.role = user.role === 'User' ? false : true;
		// 			// user.reservedCapacity = 100 - user.reservedCapacity;
		// 		}

		// 		var teaminfo = new sap.ui.model.json.JSONModel(
		// 			teamDetails);
		// 		this.getView().setModel(teaminfo, "TeamDetailsModel");
		// 		planningByhours = teamDetails.isPlanninginHours;
		// 	} catch (error) {
		// 		MessageBox.error("No Team Details found. Do you want to create a new Team?", {
		// 			actions: "Create",
		// 			title: "No Team Found",
		// 			emphasizedAction: "Create",
		// 			onClose: function (sAction) {
		// 				if (sAction == "Create") {
		// 					MessageToast.show("Done now")
		// 					APIHelper.onBoardNewTeam(userTeam.teamName);
		// 				}
		// 			}
		// 		})
		// 	}
		// },
		onLoadCurrentUser: async function () {
			// var promises = [];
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
		}
		// ondeleteUserPress: function (oEvent) {
		// 	var model = this.getView().getModel("TeamDetailsModel");
		// 	var modelData = model.getProperty("/users");
		// 	var currentRowsIntex = oEvent.getSource().oParent.oBindingContexts.TeamDetailsModel.sPath.split("/")[2];
		// 	modelData.splice(currentRowsIntex, 1);
		// 	model.setProperty("/users", modelData);
		// },
		// onAddUserPress: function () {
		// 	if (!this.oAddUserDialog) {
		// 		this.oAddUserDialog = new Dialog({
		// 			contentWidth: "25%",
		// 			type: DialogType.Message,
		// 			title: "Add User: ",
		// 			content: [
		// 				new sap.m.Input("nameConfirmation", {
		// 					width: "100%",
		// 					placeholder: "Name",
		// 					value: ""
		// 				}),
		// 				new sap.m.Input("iNumberConfirmation", {
		// 					width: "100%",
		// 					placeholder: "I Number",
		// 					value: "",
		// 				}),
		// 				new sap.m.Input("emailConfirmation", {
		// 					width: "100%",
		// 					placeholder: "Email",
		// 					value: "",
		// 				})
		// 			],
		// 			beginButton: new Button("addUserConfirmation", {
		// 				type: ButtonType.Emphasized,
		// 				text: "Add",
		// 				press: async function () {
		// 					var teamDetails = this.getView().getModel("TeamDetailsModel").getData();
		// 					var userName = sap.ui.getCore().byId("nameConfirmation").getValue();
		// 					var userId = sap.ui.getCore().byId("iNumberConfirmation").getValue();
		// 					var userEmail = sap.ui.getCore().byId("emailConfirmation").getValue();
		// 					if (userName !== "" && userId != "" && userEmail != "") {
		// 						var item = {
		// 							name: userName,
		// 							userId: userId,
		// 							email: userEmail,
		// 							jiraProject: [userTeam.teamName]
		// 						};
		// 						teamDetails.users.push(item);
		// 						this.getView().getModel("TeamDetailsModel").setData(teamDetails);
		// 					} else {
		// 						MessageToast.show("Please Provide all the Details");
		// 						return;
		// 					}
		// 					this.oAddUserDialog.close();
		// 				}.bind(this)
		// 			}),
		// 			endButton: new Button({
		// 				text: "Cancel",
		// 				press: function () {
		// 					this.oAddUserDialog.close();
		// 				}.bind(this)
		// 			})
		// 		});
		// 	} else {}
		// 	this.oAddUserDialog.open();
		// },
		// SaveTeamConfiguration: async function () {
		// 	var teamModel = JSON.parse(JSON.stringify(this.getView().getModel("TeamDetailsModel").getData()));
		// 	teamModel.productiveUsers = [];
		// 	teamModel.unproductiveUsers = [];
		// 	for (let i of teamModel.users) {
		// 		i.role = i.role === false ? "User" : "Admin";
		// 		if (i.isProductive) {
		// 			teamModel.productiveUsers.push(i);
		// 		} else {
		// 			teamModel.unproductiveUsers.push(i);
		// 		}
		// 	}
		// 	await APIHelper.updateTeamConfiguration.bind(this)(teamModel).then(() => {
		// 		MessageToast.show("Team Configuration Saved \nPlease Refresh Application to reflect Changes.");
		// 		this.CancelDefaultItems(); //Closing the dialog
		// 	});
		// }
	});
});