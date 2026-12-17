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
	Dialog, DialogType, Button, ButtonType, TextArea, Token, exportLibrary, Spreadsheet, UserModel, EffortModel, UserNameModel, mockUser,
	APIHelper,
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
	return Controller.extend("Capacity-Planning.Capacity_Planning_App.controller.Home", {
		formatter: Formatter,
		oFormatYyyymmdd: null,
		onInit: async function () {
			this.oFormatYyyymmdd = DateFormat.getInstance({
				pattern: "yyyy-MM-dd",
				calendarType: s.Gregorian
			});
			if (sap.ui.core.UIComponent.getRouterFor(this).getHashChanger().getHash() == "Home") {
				this.getView().setBusy(true);
				this.getView().byId("PC1").setBuiltInViews(["Day", "Month"]);

				this.onLoadCurrentUser();
				// await this.onLoadCurrentUser().then(() => {
				APIHelper.fetchActiveUserJiraProject(mockUser.userDetails.Inumber).then((data) => {
					// APIHelper.fetchActiveUserJiraProject(this.getView().getModel("UserData").getData().name).then((data) => {
					userTeam = data;
					APIHelper.fetchTeamDetails(data.teamName).then(teamDetails => {
						// this.onLoadUsers();
						this.saveTeamModel(teamDetails);
					});
					APIHelper.fetchVersionData(userTeam.teamName).then((data) => {
						this.onLoadVersion(data);
					});
					APIHelper.fetchEpicData(userTeam.teamName).then((data) => {
						this.onLoadEpic(data);
					});
					// this.temp_data = APIHelper.fetchSprintData.bind(this)(userTeam.teamName);
					try {
						APIHelper.fetchLastSprintItems.bind(this)(userTeam.teamName).then((data) => {
							APIHelper.fetchCompleteDetails(data.lastSprint, data.teamName).then((lastSprintData) => {
								this.setCloneSprintModel(lastSprintData);
							});
						});
					} catch (error) {
						MessageToast.show("No Active Sprint Found");
						this.getView().setBusy(false);
					}
					try {
						APIHelper.fetchCurrentSprint.bind(this)(userTeam.teamName).then((data) => {
							activeSprint = data.currentSprint;
							draftSprint = data.draftSprint;
							APIHelper.fetchCompleteDetails(data.currentSprint, userTeam.teamName).then((currentSprintData) => {
								// this.getView().setBusy(true);
								this.addColumns(currentSprintData);
								this.fetchSpillOverItems();
							});

						});
					} catch (error) {
						MessageToast.show("No Active Sprint Found");
						this.getView().setBusy(false);
					}
					APIHelper.getEpicConfiguration.bind(this)(userTeam.teamName).then((data) => {
						this.setEpicConfigurationModel(data);
					});
					APIHelper.getDefaultItems.bind(this)(userTeam.teamName).then((data) => {
						this.setDefaultItemModel(data);
					});
					// });
				});

				this.onLoadUsers();
				this.onLoadPriority();
				this.onLoadQuickFilters();
				this.onLoadEmailType();
				this.onLoadDod();
				this.onLoadDor();
				this.onLoadScopeChangeType();

				this.setShortcuts();

				this.localModel = new sap.ui.model.json.JSONModel();
				this.getView().setModel(this.localModel, "localModel");
				if (this.getCookie("cnt") > 0) {
					this.continueTimer();
				}
			} else {
				await this.onLoadCurrentUser().then(() => {
					APIHelper.fetchActiveUserJiraProject(this.getView().getModel("UserData").getData().name).then((data) => {
						userTeam = data;
						APIHelper.getEpicConfiguration.bind(this)(userTeam.teamName).then((data) => {
							this.setEpicConfigurationModel(data);
						});
					});
				});
				this.onPressStartEpicMapping();
			}
		},
		/**
		 * 
		 * @param {Active current sprint data from api} obj 
		 */

		updateSprint: async function () {
			APIHelper.fetchTopicData(userTeam.teamName).then((data) => {
				this.onLoadSummary(data);
			});
			this.fetchSpillOverItems();
			this.setAvailableEfforts();
			this.onExpandFirstLevel();
			this.getView().setBusy(false);
		},
		fetchSpillOverItems: async function () {
			await APIHelper.getSpillOverItems.bind(this)(userTeam.teamName).then((data) => {
				this.setSpillOverItemModel(data);
			});
		},
		setShortcuts: function () {
			var isKeyPressed = {
				'c': false, // ASCII code for 'c'
				'k': false, // ASCII code for 'k'
				'f': false, // ASCII code for 'f'
				'Control': false, // ASCII code for 'ctrl'
				'Alt': false // ASCII code for 'alt'
				// ... Other keys to check for custom key combinations
			};
			document.onkeydown = (keyDownEvent) => {
				//Prevent default key actions, if desired
				// keyDownEvent.preventDefault();
				// Track down key click
				isKeyPressed[keyDownEvent.key] = true;
				// Check described custom shortcut
				// if (isKeyPressed["Control"] && isKeyPressed["k"]) { //for example we want to check if a and b are clicked at the same time
				// 	//do something as custom shortcut (a & b) is clicked
				// 	keyDownEvent.preventDefault();
				// 	this.onClonebyKeyConfirm();
				// } else if (isKeyPressed["Alt"] && isKeyPressed["c"]) { //for example we want to check if ctrl and c are clicked at the same time
				// 	//do something as custom shortcut (a & b) is clicked
				// 	keyDownEvent.preventDefault();
				// 	this.cloneItem(this.getView().byId("cloneItemButtonId"));
				// 	isKeyPressed['Alt'] = false;
				// 	// isKeyPressed["Shift"] = false;
				// 	// isKeyPressed["c"] = false;
				// } 
				if (isKeyPressed["Control"] && isKeyPressed["f"]) { //for example we want to check if ctrl and c are clicked at the same time
					keyDownEvent.preventDefault();
					this.onItemSearch();
				}

			}
			document.onkeyup = (keyUpEvent) => {
				// Prevent default key actions, if desired
				keyUpEvent.preventDefault();
				// Track down key releaseab
				isKeyPressed[keyUpEvent.key] = false;

				// when one of the keys is released, show text indicating
				// text is no longer clicked
				// if (!isKeyPressed["a"] || !isKeyPressed["b"]) {
				// 	console.log("keys up event");
				// };
			};
		},
		saveTeamModel: function (teamDetails) {
			users = [];
			var userEmailId = this.getView().getModel("UserData").getData().email;
			// var userEmailId = "tophan.palei@sap.com";
			teamDetails.users.sort((a, b) => a.name.localeCompare(b.name));
			// teamDetails.users.sort((a, b) => a.role.localeCompare(b.role));
			teamDetails.productiveUsers.sort((a, b) => a.name.localeCompare(b.name));
			// teamDetails.productiveUsers.sort((a, b) => a.role.localeCompare(b.role));
			try {
				if (teamDetails.productiveUsers) {
					for (let i of teamDetails.users) {
						for (let j of teamDetails.productiveUsers) {
							if (i.userId == j.userId) {
								i.isProductive = true;
							}
						}
						users.push(i.userId);
						if (!i.isProductive) {
							i.isProductive = false;
						}
					}
				}
				for (const user of teamDetails.users) {
					if (user.email === userEmailId) {
						currentUserRole = user.role;
					}
					UserNameModel.userMapping[user.userId] = user.name;
					user.role = user.role === 'User' ? false : true;
					// user.reservedCapacity = 100 - user.reservedCapacity;
				}

				var teaminfo = new sap.ui.model.json.JSONModel(
					teamDetails);
				this.getView().setModel(teaminfo, "TeamDetailsModel");
				planningByhours = teamDetails.isPlanninginHours;
			} catch (error) {
				MessageBox.error("No Team Details found. Do you want to create a new Team?", {
					actions: "Create",
					title: "No Team Found",
					emphasizedAction: "Create",
					onClose: function (sAction) {
						if (sAction == "Create") {
							MessageToast.show("Done now")
							APIHelper.onBoardNewTeam(userTeam.teamName);
						}
					}
				})
			}
			if (currentUserRole == "User") {
				this.getView().byId("newSprint").setVisible(false);
				this.getView().byId("toupdateSprint").setType("Emphasized");
				this.getView().byId("defaultItem").setVisible(false);
				this.getView().byId("planningTemplaeid").setVisible(false);
				this.getView().byId("closeBulkItemId").setVisible(false);
				// this.getView().byId("epic_conf").setVisible(false);
				this.getView().byId("jiraSyncid").setVisible(false);
				this.getView().byId("menuOperationsId").setVisible(false);
				this.getView().byId("groupByFilterId").setVisible(false);
				this.getView().byId("clearFilterId").setVisible(false);
				this.getView().byId("editSummarybtnId").setVisible(false); // only for user
				this.getView().byId("userPreferenceId").setTooltip("User Preference");
				// this.getView().byId("userPreferenceId").setType("Emphasized");
				this.getView().byId("componentSegmentedButton").setVisible(false);
				this.getView().byId("Availability").getColumns()[4].setVisible(false);
				this.getView().byId("timeCounter").setVisible(false);
				this.getView().byId("timer").setVisible(false);
				this.getView().byId("overflowRToolBarbarId").setVisible(false);
				this.getView().byId("EffortTable").setWidth("87%");
				this.getView().byId("Availability").getColumns()[1].getTemplate().setEditable(false);
				this.getView().byId("Availability").getColumns()[3].setVisible(false);
				this.getView().byId("Availability").getColumns()[2].setWidth("8%");

				// template.getItems()[0].setEnabled(false);
				// template.getItems()[1].setEnabled(false);
				// this.getView().byId("Availability").getColumns()[2].setTemplate(template);
				// this.setSprintEnable(false);

			} else {
				this.getView().byId("newSprint").setVisible(true);
				this.getView().byId("toupdateSprint").setType("Default");
				this.getView().byId("defaultItem").setVisible(true);
				this.getView().byId("planningTemplaeid").setVisible(true);
				this.getView().byId("closeBulkItemId").setVisible(true);
				// this.getView().byId("epic_conf").setVisible(true);
				this.getView().byId("jiraSyncid").setVisible(true);
				this.getView().byId("menuOperationsId").setVisible(true);
				this.getView().byId("groupByFilterId").setVisible(false);
				this.getView().byId("clearFilterId").setVisible(true);
				this.getView().byId("editSummarybtnId").setVisible(false); // not for admin
				this.getView().byId("userPreferenceId").setText("");
				this.getView().byId("userPreferenceId").setType("Default");
				this.getView().byId("componentSegmentedButton").setVisible(false);
				this.getView().byId("Availability").getColumns()[1].setVisible(false);
				// this.getView().byId("EffortTable").getColumns()[0].setWidth("28%");
				this.getView().byId("EffortTable").setWidth("81%");
			}
		},
		ondeleteUserPress: function (oEvent) {
			var index = oEvent.getSource().oParent.oBindingContexts.TeamDetailsModel.sPath.split("/")[2];
			var that = this;
			MessageBox.confirm("Are you sure want to detete this User?", {
				onClose: function (sAction) {
					if (sAction == "OK") {
						that.onconfirmDeleteUserPress(index);
					}
				}
			});
		},
		onconfirmDeleteUserPress: function (currentRowsIntex) {
			var model = this.getView().getModel("TeamDetailsModel");
			var modelData = model.getProperty("/users");
			modelData.splice(currentRowsIntex, 1);
			model.setProperty("/users", modelData);
		},
		onAddUserPress: function () {
			if (!this.oAddUserDialog) {
				this.oAddUserDialog = new Dialog({
					contentWidth: "25%",
					type: DialogType.Message,
					title: "Add User: ",
					content: [
						new sap.m.Input("nameConfirmation", {
							width: "100%",
							placeholder: "Name",
							value: ""
						}),
						new sap.m.Input("iNumberConfirmation", {
							width: "100%",
							placeholder: "I Number",
							value: "",
						}),
						new sap.m.Input("emailConfirmation", {
							width: "100%",
							placeholder: "Email",
							value: "",
						})
					],
					beginButton: new Button("addUserConfirmation", {
						type: ButtonType.Emphasized,
						text: "Add",
						press: async function () {
							var teamDetails = this.getView().getModel("TeamDetailsModel").getData();
							var userName = sap.ui.getCore().byId("nameConfirmation").getValue();
							var userId = sap.ui.getCore().byId("iNumberConfirmation").getValue();
							var userEmail = sap.ui.getCore().byId("emailConfirmation").getValue();
							if (userName !== "" && userId != "" && userEmail != "") {
								var item = {
									name: userName,
									userId: userId,
									email: userEmail,
									jiraProject: [userTeam.teamName]
								};
								teamDetails.users.push(item);
								this.getView().getModel("TeamDetailsModel").setData(teamDetails);
							} else {
								MessageToast.show("Please Provide all the Details");
								return;
							}
							this.oAddUserDialog.close();
						}.bind(this)
					}),
					endButton: new Button({
						text: "Cancel",
						press: function () {
							this.oAddUserDialog.close();
						}.bind(this)
					})
				});
			} else { }
			this.oAddUserDialog.open();
		},
		SaveTeamConfiguration: async function () {
			var teamModel = JSON.parse(JSON.stringify(this.getView().getModel("TeamDetailsModel").getData()));
			teamModel.productiveUsers = [];
			teamModel.unproductiveUsers = [];
			for (let i of teamModel.users) {
				i.role = i.role === false ? "User" : "Admin";
				if (i.isProductive) {
					teamModel.productiveUsers.push(i);
				} else {
					teamModel.unproductiveUsers.push(i);
				}
			}
			await APIHelper.updateTeamConfiguration.bind(this)(teamModel).then(() => {
				MessageToast.show("Team Configuration Saved \nPlease Refresh Application to reflect Changes.");
				this.CancelDefaultItems(); //Closing the dialog
			});
		},
		// onChangeProductiveUser: function(oEvent){
		// 	var state = oEvent.getSource();	
		// },
		onChangeplanningConfiguration: function (oEvent) {
			var state = oEvent.getSource().getState();
			var effortData = this.getView().byId("EffortTable").getModel().getData();
			if (state) {
				for (let u of users) {
					effortData.rows[0][u] *= 8;
					effortData.rows[1][u] *= 8;
				}
				planningByhours = true;
			} else {
				for (let u of users) {
					effortData.rows[0][u] /= 8;
					effortData.rows[1][u] /= 8;
				}
				planningByhours = false;
			}
			this.getView().byId("EffortTable").getModel().setData(effortData);
			let PlanningData = this.getView().getModel("PlanningModel").getData();
			for (let key = 0; key < PlanningData.epics.length; key++) {
				if (planningByhours) {
					PlanningData.epics[key].jiraItem.forEach(item => {
						users.forEach(user => {
							if (item[user] != null) {
								item[user] *= 8;
								PlanningData.epics[key][user] += +item[user];
							}
						});
					});
				} else {
					PlanningData.epics[key].jiraItem.forEach(item => {
						users.forEach(user => {
							if (item[user] != null) {
								item[user] /= 8;
								PlanningData.epics[key][user] += +item[user];
							}
						});
					});
				}
			}
			this.getView().getModel("PlanningModel").setData(PlanningData);
			this.setAvailableEfforts();
		},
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
			// Promise.all(promises).then(() => {
			// 	MessageToast.show("see, it's working!!");
			// });
			// return promises[0];
		},

		// setOldSprintModel: function(obj){
		//   return new Promise(function(resolve,reject){
		//     BaseModel = this.setColumns(obj); // Setting Table values in planning & consolidated Table
		//     this.getView().byId("current_takt").setText(BaseModel["sprint"]);
		//     this.getView().byId("selectedDateFrom").setText(BaseModel["startDate"]);
		//     this.getView().byId("selectedDateTo").setText(BaseModel["endDate"]);
		//     //Setting working days in current sprint
		//     // let workingDays = this.getBusinessDateCount(new Date(BaseModel["startDate"]), new Date(BaseModel["endDate"])) + 1;
		//     // this.getView().byId("workingDays").setText(workingDays);
		//     this.setCapacityModel(); // Setting User Effort Capacity model
		//     // Clearing up all the appointments
		//     for (let i of UserModel.results) {
		//       i.appointments = [];
		//     }
		//     // this.setEffortModel(); // Setting up basic Effort Capacity table for all users without considering any leaves and items
		//     APIHelper.getAllLeavePlans.bind(this)(); //.then((elem) => {this.setCapacity(elem)});
		//     // await this.updateSprint();
		//     this.getView().setBusy(false);
		//     resolve("done");
		//   }.bind(this),obj);
		// },

		setOldSprintModel: async function (obj) {
			BaseModel = this.setColumns(obj); // Setting Table values in planning & consolidated Table
			this.getView().byId("current_takt").setText(BaseModel["sprint"]);
			// this.getView().byId("jiraSyncid").setTooltip("Last Synced At: " + BaseModel["lastJiraSyncedTime"] + "\n" + "Last Synced By: " +
			// 	BaseModel["lastJiraSyncedUser"])
			this.getView().byId("workingDaysvisible").setText(BaseModel["workingDays"]);
			this.getView().byId("selectedDateFrom").setText(BaseModel["startDate"]);
			this.getView().byId("selectedDateTo").setText(BaseModel["endDate"]);
			//Setting working days in current sprint
			// let workingDays = this.getBusinessDateCount(new Date(BaseModel["startDate"]), new Date(BaseModel["endDate"])) + 1;
			// this.getView().byId("workingDays").setText(workingDays);
			// Clearing up all the appointments
			for (let i of UserModel.results) {
				i.appointments = [];
			}
			// this.setEffortModel(); // Setting up basic Effort Capacity table for all users without considering any leaves and items
			// APIHelper.getAllLeavePlans.bind(this)(); //.then((elem) => {this.setCapacity(elem)});
			var oPlanningData = this.getView().getModel("PlanningModel").getData();
			this.setCapacity(oPlanningData);
			this.updateSprint();
			// this.getView().setBusy(false);
		},
		onLoadPriority: function () {
			var priorities = new sap.ui.model.json.JSONModel({
				Details: [{
					Priority: "Very High"
				}, {
					Priority: "High"
				}, {
					Priority: "Medium"
				}, {
					Priority: "Low"
				}]
			});
			this.getView().setModel(priorities, "PriorityModel");
		},
		onLoadQuickFilters: function () {
			var filters = new sap.ui.model.json.JSONModel({
				Details: [{
					Filter: "All"
				}]
			});
			this.getView().setModel(filters, "QuickFilterModel");
		},
		toEditSummary: function (oEvent) {
			var temp = this.getView().byId("Availability").getColumns()[0].getTemplate();
			if (temp.getContent()[1].getVisible()) {
				temp.getContent()[0].setVisible(true);
				temp.getContent()[1].setVisible(false);
			} else {
				temp.getContent()[0].setVisible(false);
				temp.getContent()[1].setVisible(true);
			}
			this.getView().byId("Availability").getColumns()[0].setTemplate(temp);
			// this.getView().byId("inputSummary").setVisible(false);
			// this.getView().byId("textSummary").setVisible(true);
		},
		onLoadScopeChangeType: function () {
			var spillOverType = new sap.ui.model.json.JSONModel({
				Details: [{
					name: ""
				}, {
					name: "Clone Item to  next sprint"
				}, {
					name: "Drop from current sprint"
				}, {
					name: "Spillover to next sprint"
				}]
			});
			this.getView().setModel(spillOverType, "scopeChangeModel");
		},
		onLoadEmailType: function () {
			var emailType = new sap.ui.model.json.JSONModel({
				Details: [
					// 	{
					// 	type: "Team wise Item Notification"
					// },
					{
						type: "Individual Notification"
					}, {
						type: "Consolidated Notification"
					}
				]
			});
			this.getView().setModel(emailType, "emailTypeNotifyModel");
		},

		/**
		 * 
		 * @param {Complete Sprint Data} Data 
		 * @returns the structured data
		 */
		setColumns: function (Data) {
			// for showing data hierarchly in planning table 
			// for (const item of Data.epics) {
			// 	for (const u of users) {
			// 		item[u] = null;
			// 	}
			// }
			// // Making effort from sec to hour and showing combined epic wise effort
			// for (const item of Data.epics) {
			// 	for (const j of item.jiraItems) {
			// 		try {
			// 			for (const u of Object.keys(j.originalEstimates)) {
			// 				j[u] = j.originalEstimates[u]; // / 3600;
			// 				item[u] += +j.originalEstimates[u]; // / 3600;
			// 			}
			// 		} catch (error) {
			// 			console.log(error);
			// 		}

			// 		j.assignees = null;
			// 		j.originalEstimates = null;
			// 		// j.spillOverType = "";                   
			// 		if (j.dod) {
			// 			for (const dd of Object.keys(j.dod)) {
			// 				j["dod" + dd] = j.dod[dd];
			// 			}
			// 		}
			// 		if (j.dor) {
			// 			for (const dr of Object.keys(j.dor)) {
			// 				j["dor" + dr] = j.dor[dr];
			// 			}
			// 		}
			// 		delete j.dod;
			// 		delete j.dor;
			// 	}
			// }
			// // let epics = [];
			// // showing data in UI
			// for (const i of Data.epics) {
			// 	i["summary"] = i.epicName;
			// 	i["key"] = i.epicId;
			// 	// 	epics.push({"epicName": i.epicName,
			// 	// "epicId":i.epicId});
			// }
			// Setting up Epic Model
			// var epicJson = new sap.ui.model.json.JSONModel({
			// 	Details: epics
			// });
			// this.getView().setModel(epicJson, "EpicModel");

			// putting confirm column at the end

			this.getView().setModel(new sap.ui.model.json.JSONModel(Data), "PlanningModel");
			return Data;
		},
		addColumns: function (Data) {
			// Set columns for planning table
			var assignees;
			var oProductiveUsers = this.getView().getModel("TeamDetailsModel").getData().productiveUsers;
			try {
				for (const i of Data.epics)
					if (i.jiraItems.length > 0) {
						assignees = i.jiraItems[0].assignees.map(a => a.userId);
						break;
					}
				if (!assignees) {
					users = oProductiveUsers.map(a => a.userId)
				}
				else {
					// users = Object.keys(assignees);
					// users = oProductiveUsers.map(a => a.userId)
					users = assignees;
				}
				// var assignees = Data.epics[0].jiraItem[0].assignee;
				// for(let u of this.getView().getModel("TeamDetailsModel").getData().productiveUsers){
				// 	users.push(u.userId)
				// 	}
			} catch (error) {
				console.log("No Item found");
				MessageToast.show("Server down. Please try again");
				// this.getView().setBusy(false);
			}
			var oProductiveUsers = this.getView().getModel("TeamDetailsModel").getData().productiveUsers;
			productiveUsersId = oProductiveUsers.map(a => a.userId);
			var oTreeTable = this.byId("Availability");
			// for (const i of users) {
			if (currentUserRole === "User") {
				for (const i of productiveUsersId) {
					let c = new sap.ui.table.Column({
						label: UserNameModel.userMapping[i],
						// template: new sap.m.ObjectStatus({text:"{originalEstimate/"+i+"}"})
						template: new sap.m.Text({
							text: "{PlanningModel>" + i + "}"
						}),
						width: "3.5%"
					});
					oTreeTable.addColumn(c);
				}
			} else {
				for (const i of productiveUsersId) {
					let c = new sap.ui.table.Column({
						label: UserNameModel.userMapping[i],
						// template: new sap.m.ObjectStatus({text:"{originalEstimate/"+i+"}"})
						template: new sap.m.Input({
							value: "{PlanningModel>" + i + "}",
							textAlign: "End"
						}),
						width: "3.5%"
					});
					oTreeTable.addColumn(c);
				}
			}
			// Set effort for Consolidated Planning Table
			var oConsolidatedTreeTable = this.byId("consolidatedEffort");
			// for (const i of users) {
			for (const i of productiveUsersId) {
				let c = new sap.ui.table.Column({
					label: UserNameModel.userMapping[i],
					template: new sap.m.Text({
						text: "{PlanningModel>" + i + "}"
					})
				});
				oConsolidatedTreeTable.addColumn(c);
			}
			let c1 = oTreeTable.getColumns()[2];
			let c2 = oTreeTable.getColumns()[3];
			let c3 = oTreeTable.getColumns()[4];
			let c4 = oTreeTable.getColumns()[5];
			let c5 = oTreeTable.getColumns()[6];
			oTreeTable.addColumn(c1);
			oTreeTable.addColumn(c2);
			oTreeTable.addColumn(c3);
			oTreeTable.addColumn(c4);
			oTreeTable.addColumn(c5);
			let workingDays = this.getBusinessDateCount(new Date(Data["startDate"]), new Date(Data["endDate"])) + 1;
			this.getView().byId("workingDays").setText(workingDays);
			this.setCapacityModel();
			this.setEffortModel(); // Setting up basic Effort Capacity table for all users without considering any leaves and items
			this.setOldSprintModel(Data);
			// this.setCapacity(Data);
		},

		setDefaultItemModel: function (data) {
			if (data == "" || data.length == 0) {
				data.jiraItem = [];
			}
			let items;
			try {
				items = new sap.ui.model.json.JSONModel({
					items: data[0].jiraItems
				});
			} catch (error) {
				items = new sap.ui.model.json.JSONModel({
					items: data.jiraItems
				});
			}
			this.getView().setModel(items, "DefaultItemsModel");
		},
		setSpillOverItemModel: function (data) {
			if (data.length == 0) {
				data.jiraItem = [];
			}
			let items;
			// try {
			items = new sap.ui.model.json.JSONModel({
				items: data
			});
			// } catch (error) {
			// 	items = new sap.ui.model.json.JSONModel({
			// 		items: data
			// 	});
			// }
			var addedSpilled;
			let planningData = this.getView().getModel("PlanningModel").getData();
			for (const item of planningData.epics) {
				for (const j of item.jiraItems) {
					addedSpilled = false;
					for (const spillItem of data) {
						if (spillItem.summary == j.summary && spillItem.isCloned == false) {
							j.spillOverType = spillItem.spillOverType;
							addedSpilled = true;
						}
					}
					if (!addedSpilled) {
						j.spillOverType = "";
					}
				}
			}
			this.getView().getModel("PlanningModel").setData(planningData);
			this.getView().setModel(items, "SpillOverItemModel");
			// this.updateSpillOverCheckBox();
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
		setJiraItemModel: async function () {
			let jiraItems = [];
			try {
				let lastSprintData = this.getView().getModel("BacklogsModel").getData().epics;
				for (const epic of lastSprintData) {
					for (const item of epic.jiraItem) {
						jiraItems.push(item)
					}
				}
			} catch (error) {
				console.log("No Old Sprint Items found");
			}
			try {
				let currentSprintData = this.getView().getModel("PlanningModel").getData().epics;
				for (const epic of currentSprintData) {
					for (const item of epic.jiraItem) {
						jiraItems.push(item)
					}
				}
			} catch (error) {

			}
			let items = new sap.ui.model.json.JSONModel({
				items: jiraItems
			});

			this.getView().setModel(items, "AllJiraItemsModel");
		},
		// changing the item
		setItemsDefault: function (oEvent) {
			let selectedKey = oEvent.getSource().getSelectedKey();
			if (selectedKey != "") {
				let itemIndex = oEvent.getSource().getParent().getIndex();
				let selectedObject = this.getView().getModel("AllJiraItemsModel").getData().items.filter((a) => a.key == selectedKey)[0]
				let oData = this.getView().getModel("DefaultItemsModel").getData();
				oData.items.splice(itemIndex, 1);
				oData.items.splice(itemIndex, 0, selectedObject);
				this.getView().getModel("DefaultItemsModel").setData(oData);
			}
		},
		// Changing the epic of item
		setEpciOfDefaultItem: function (oEvent) {
			let selectedKey = oEvent.getSource().getSelectedKey();
			if (selectedKey != "") {
				let itemIndex = oEvent.getSource().getParent().getIndex();
				let selectedObject = this.getView().getModel("DefaultItemsModel").getData().items[itemIndex];
				let newEpic = this.getView().getModel("EpicModel").getData().Details.filter((a) => a.epicId == selectedKey)[0]
				selectedObject.epicId = newEpic.epicId;
				selectedObject.epicName = newEpic.epicName;
				let oData = this.getView().getModel("DefaultItemsModel").getData();
				oData.items[itemIndex] = selectedObject;
				// oData.items.splice(itemIndex, 0, selectedObject);
				this.getView().getModel("DefaultItemsModel").setData(oData);
			}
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
		SaveDefaultItems: async function () {
			let oData = this.getView().getModel("DefaultItemsModel").getData();
			for (const item of oData.items) {
				if (item.summary == "") {
					MessageToast.show("Missing entry found");
					return;
				}
			}
			await APIHelper.saveDefaultItems(oData.items, userTeam.teamName).then(() => {
				MessageToast.show("Saved");
			});
			sap.ui.getCore().byId("defaultItemDialog").close();

		},
		onPressStartEpicMapping: async function () {
			// await this.setJiraItemModel();
			var that = this;
			await APIHelper.getDefaultItems.bind(this)(userTeam.teamName).then((data) => {
				that.setDefaultItemModel(data);
				var epicsConf = this.getView().getModel("JiraEpicConfigurationModel").getData();
				var planningData = this.getView().getModel("PlanningModel").getData();
				var defaultItems = this.getView().getModel("DefaultItemsModel").getData();
				for (const epic of epicsConf.items) {
					if (!(epic.newjiraEpicId == "" || epic.newJiraEpicName == "")) {
						for (const planningEpic of planningData.epics) {
							if (epic.oldJiraEpicName === planningEpic.epicName) {
								planningEpic.epicName = epic.newJiraEpicName;
								planningEpic.summary = epic.newJiraEpicName;
								planningEpic.key = epic.newjiraEpicId;
								for (const jiraItem of planningEpic.jiraItem) {
									jiraItem.epicName = epic.newJiraEpicName;
									jiraItem.epicId = epic.newjiraEpicId;
								}
							}
						}
						for (const defItem of defaultItems.items) {
							if ((epic.oldJiraEpicName === defItem.epicName) || epic.oldjiraEpicId === defItem.epicId) {
								defItem.epicName = epic.newJiraEpicName;
								defItem.epicId = epic.newjiraEpicId;
							}
						}
					}
				}
				this.getView().getModel("PlanningModel").setData(planningData);
				this.getView().getModel("DefaultItemsModel").setData(defaultItems);
				this.setAvailableEfforts();
				MessageToast.show("Mapping Completed.");
			});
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
		setSpillOverItems: async function () {
			let oData = this.getView().getModel("SpillOverItemModel").getData();
			// if (oData.items.length == 0) {
			// 	MessageToast.show("No Item to Mark as Clone Selected");
			// 	return;
			// }

			await APIHelper.saveSpillOverItems(oData.items, userTeam.teamName).then(() => {
				// MessageToast.show("Items Saved");
			});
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
			this.getOwnerComponent().setModel(epicJson, "EpicModel");
		},
		onLoadVersion: function (data) {
			let ver = data.value;
			let obj = [];
			for (const i of ver) {
				obj.push({
					"name": i.name,
					"key": i.id
				});
			}

			var versions = new sap.ui.model.json.JSONModel({
				Details: obj
			});
			this.getView().setModel(versions, "VersionModel");
		},

		// for storing all the components
		onLoadSummary: function (data) {
			// var oTreeTable = this.byId("Availability");
			let components = data.value;
			var summarys = new sap.ui.model.json.JSONModel({
				Details: components.map((e) => e.componentName)
			});
			this.getView().setModel(summarys, "SummaryModel");
		},

		setCloneSprintModel: async function (Data) {
			var temp_data = Data;
			temp_data.items = [];
			var versionData;
			for (const epic of Data.epics) {
				// epic["summary"] = epic.epicName;
				for (let item of epic.jiraItems) {
					item["epic"] = epic.epicName;
					temp_data.items.push(item);
				}
			}
			// await APIHelper.fetchCurrentVersionItems(userTeam.teamName).then((currentVersionSprintData) => {
			// 	versionData = currentVersionSprintData;
			// });
			// for (const item of versionData.jiraItem) {
			// 	temp_data.items.push(item);
			// }
			this.getView().setModel(new sap.ui.model.json.JSONModel(temp_data), "BacklogsModel");
		},
		setJiraSyncLogsModel: function (Data) {
			var temp_data = Data;
			// temp_data.items = [];
			// for (const epic of Data.epics) {
			// 	for (let item of epic.jiraItem) {
			// 		item["epic"] = epic.epicName;
			// 		temp_data.items.push(item);
			// 	}
			// }
			this.getView().setModel(new sap.ui.model.json.JSONModel(temp_data), "JiraSyncLogsModel");
		},
		onSearch: function (oEvent) {
			var sValue = oEvent.getParameter("value");
			var oFilter = new Filter("summary", FilterOperator.Contains, sValue);
			var oBinding = oEvent.getParameter("itemsBinding");
			oBinding.filter([oFilter]);
		},

		/**
		 * From all the available sprint, fetching the latest sprint
		 * i.e. sprint name whose value is maximum
		 **/
		setSprintModel: function (data) {
			var sprints = new sap.ui.model.json.JSONModel({
				Details: data.filter(function (item) {
					return item.isRunning === false;
				})
			});
			sprints.getData().Details.sort();
			this.getView().setModel(sprints, "SprintModel");
			// let latestSprint = data[0];
			// for (let spr of data) {
			// 	if (spr > latestSprint) {
			// 		latestSprint = spr;
			// 	}
			// }
			// this.fetchOldSprint(latestSprint);
		},

		// fetching sprint by sprint name
		fetchOldSprint: async function () {
			try {
				await APIHelper.fetchCurrentSprint.bind(this)(userTeam.teamName);
			} catch (error) {
				MessageToast.show("Server down, please try again");
			}

		},
		onLoadUsers: function () {
			var users = new sap.ui.model.json.JSONModel(
				UserModel
			);
			this.getView().setModel(users, "UserModel");
			let temp_data = JSON.parse(JSON.stringify(UserModel));
			if (temp_data.results.length > 1) {
				temp_data.results.unshift({
					"Inumber": "All",
					"Name": "Select All",
					"LastName": "All"
				})
			}
			this.getView().setModel(new sap.ui.model.json.JSONModel(
				temp_data
			), "mailUserModel");
		},
		handleCreateItemCancelButton: function () {
			this._oPopover.close();
		},
		onCollapseAll: function () {
			var oTreeTable = this.byId("Availability");
			oTreeTable.collapseAll();
		},
		onExpandFirstLevel: function () {
			var oTreeTable = this.byId("Availability");
			oTreeTable.expandToLevel(1);
		},
		setCapacityModel: async function () {
			let columnData = UserModel.results;
			let TotalEffort = 8 * +(this.getView().byId("workingDays").getText());
			for (const u of productiveUsersId) {
				columnData.push({
					"Inumber": u,
					"name": UserNameModel.userMapping[u],
					"TotalEffort": TotalEffort,
					"appointments": []
				});
			}
			let temp_data = JSON.parse(JSON.stringify(UserModel));
			if (temp_data.results.length > 1) {
				temp_data.results.unshift({
					"Inumber": "All",
					"name": "Select All",
					"appointments": []
				})
			}
			this.getView().setModel(new sap.ui.model.json.JSONModel(
				temp_data
			), "mailUserModel");
			// let EffortColumnData = {};
			// EffortColumnData = columnData.splice(); // Making duplicate copy of data
			// oTableModel = new sap.ui.model.json.JSONModel();
			// oTableModel.setData({
			// 	rows: sprintData,
			// 	columns: EffortColumnData
			// });

			// const oTableModel = this.getView().byId("Availability").getModel()
			// const oConsolidatedTable = this.getView().byId("consolidatedEffort");
			// oConsolidatedTable.setModel(oTableModel);
			// this.onExpandFirstLevel();
		},

		/**
		 * Setting up basic Effort Capacity table for all users without considering any leaves and items
		 */
		setEffortModel: async function () {
			let obj = {};
			let TotalEffort; // = 8 * +(this.getView().byId("workingDays").getText());
			if (planningByhours) {
				TotalEffort = 8 * +(this.getView().byId("workingDays").getText());
			} else {
				TotalEffort = 1 * +(this.getView().byId("workingDays").getText());
			}
			var oProductiveUsers = this.getView().getModel("TeamDetailsModel").getData().productiveUsers;
			productiveUsersId = oProductiveUsers.map(a => a.userId);
			for (const u of oProductiveUsers) {
				// obj[u.userId] = (TotalEffort * ((u.reservedCapacity) / 100)).toFixed(2);
				// obj[u.userId] = TotalEffort;
				obj[u.userId] = (TotalEffort - u.reservedCapacity);
			}
			/**
			 * obj = {user1: 80,
			 *        user2: 80....}
			 */
			EffortModel.results.push(obj); // first row of effort table
			EffortModel.results.push(JSON.parse(JSON.stringify(obj))); // second row of effort table filling with full capacity
			// var columnData = UserModel.results;
			var columnData = [];
			let userObject;
			for (const u of Object.keys(obj)) {
				userObject = UserModel.results.filter((a) => a.Inumber === u)[0]
				if (userObject) {
					columnData.push(userObject)
				}
			}
			// var columnData = UserModel.results.filter((a) => a.Inumber in obj)
			var effortsData = EffortModel;
			/**
			 * EffortModel.results = {[{user1: 80,user2: 80,..},
			 *                        {user1: 80,user2: 80,..}]}
			 * columnData = {[{Inumber:user1,TotalEffort:80,Appointment:[]},
			 *                {....}]}
			 */
			let EffortColumnData = {};
			EffortColumnData = columnData.slice();
			oEffortModel = new sap.ui.model.json.JSONModel({
				rows: effortsData.results,
				columns: EffortColumnData
			});
			/**
			 * oEffortModel.data = {rows: Array(2), column: Array()}
			 */
			const oEffortTable = this.getView().byId("EffortTable");
			// var graphColumnTemplate = JSON.parse(JSON.stringify(oEffortTable.getColumns()[0].getTemplate();
			const oEffortConsolidatedTable = this.getView().byId("EffortConsolidatedTable");
			//Setting Up Table Structure with Labels
			let test = oEffortModel.getData();
			test.columns.unshift({
				"Inumber": "Efforts"
			});
			test.rows[0]["Efforts"] = "Available Capacity";
			test.rows[1]["Efforts"] = "Remaining Capacity";

			oEffortModel.setData(test);
			oEffortTable.setModel(oEffortModel);
			oEffortConsolidatedTable.setModel(oEffortModel);
			// var oProductiveUsers = this.getView().getModel("TeamDetailsModel").getData().productiveUsers;
			// var productiveUsersId = oProductiveUsers.map(a =>a.userId);
			oEffortTable.bindColumns("/columns", function (sId, oContext) {
				var columnName = oContext.getObject().Inumber;
				var columnId = oContext.getObject().Inumber;
				// if(columnName in productiveUsersId){
				return new sap.ui.table.Column({
					label: UserNameModel.userMapping[columnName],
					template: new sap.m.ObjectStatus({
						text: "{" + columnId + "}",
						state: "{= ${" + columnId + "}<0 ? 'Error': 'None'}"
					}),
					width: "5.5%"
				});
				// }
			});
			// for (const i of productiveUsersId) {
			// 	let c = new sap.ui.table.Column({
			// 		label: UserNameModel.userMapping[i],
			// 		// template: new sap.m.ObjectStatus({text:"{originalEstimate/"+i+"}"})
			// 		template: new sap.m.ObjectStatus({
			// 			text: "{" + i + "}",
			// 			state: "{= ${" + i + "}<0 ? 'Error': 'None'}"
			// 		}),
			// 		width: "5.5%"
			// 	});
			// 	oEffortTable.addColumn(c);
			// }
			oEffortTable.bindRows("/rows");
			// test.columns.push({
			// 	"Inumber": "Analysis"
			// });
			// oEffortTable.addColumn(new sap.ui.table.Column({
			// 	label: "Analysis",
			// 	template: microchart.InteractiveBarChart({
			// 		bars: microchart.InteractiveBarChartBar({
			// 		})
			// 	})
			// }));
			// test.rows[0]["Analysis"] = "Graph1";
			// test.rows[1]["Analysis"] = "Graph2";
			// oEffortModel.setData(test);
			// oEffortTable.setModel(oEffortModel);
			// this.getView().byId("EffortTable").setWidth("78.75%")
			oEffortConsolidatedTable.bindColumns("/columns", function (sId, oContext) {
				var columnName = oContext.getObject().Inumber;
				var columnId = oContext.getObject().Inumber;
				return new sap.ui.table.Column({
					label: UserNameModel.userMapping[columnName],
					template: new sap.m.ObjectStatus({
						text: "{" + columnId + "}",
						state: "{= ${" + columnId + "}<0 ? 'Error': None}"
					})
				});
			});
			oEffortConsolidatedTable.bindRows("/rows");
			oEffortConsolidatedTable.getColumns()[0].setWidth("18.75%");
			this.getView().byId("EffortTable").getColumns()[0].setWidth("23.75%");
			// this.getView().byId("EffortTable").getColumns()[(this.getView().byId("EffortTable").getColumns().length-1)].setWidth("22.25%");
		},
		getBusinessDateCount: function (startDate, endDate) {
			var elapsed, daysBeforeFirstSaturday, daysAfterLastSunday;
			var ifThen = function (a, b, c) {
				return a == b ? c : a;
			};
			elapsed = endDate - startDate;
			elapsed /= 86400000;
			daysBeforeFirstSaturday = (7 - startDate.getDay()) % 7;
			daysAfterLastSunday = endDate.getDay();
			elapsed -= (daysBeforeFirstSaturday + daysAfterLastSunday);
			elapsed = (elapsed / 7) * 5;
			elapsed += ifThen(daysBeforeFirstSaturday - 1, -1, 0) + ifThen(daysAfterLastSunday, 6, 5);
			return Math.ceil(elapsed) - 1;
		},
		/**
		 * 
		 * @param {Leaves Details} data 
		 * 
		 */
		setCapacity: async function (data) {
			// Updating user capacity with current sprint leaves
			this.getView().byId("EffortTable").setBusy(true);
			this.getView().setBusy(true);
			for (let leave of data.employeeLeavesDetails) {
				// for (let u of users) {
				// if (leave.employeeId == u) {
				this.setCalendarAvailability(leave, BaseModel["startDate"]);
				// }
				// }
			}
			// await APIHelper.getCompanyHolidays.bind(this)().then((data) => {
			companyHolidays = data.companyHolidays;
			for (let leave of companyHolidays) {
				this.setCalendarAvailability(leave, BaseModel["startDate"]);
			}
			// this.updateSprint();
			// });
			this.getView().byId("EffortTable").setBusy(false);
		},
		setCalendarAvailability: function (data, startDate) {
			var row = this.getView().byId("EffortTable").getModel().getData().rows;
			var col = this.getView().byId("EffortTable").getModel().getData().columns;
			data.startDate = new Date(data.startDate);
			data.endDate = new Date(data.endDate);
			let sprintStartDate = new Date(BaseModel.startDate);
			let sprintEndDate = new Date(BaseModel.endDate);
			let unavailability;
			/**
			 * If Leaves are within the sprint
			 */
			if (sprintStartDate <= data.startDate && sprintEndDate >= data.endDate) {
				if (planningByhours) {
					unavailability = this.getBusinessDateCount(data.startDate, data.endDate) * 8;
				} else {
					unavailability = this.getBusinessDateCount(data.startDate, data.endDate) * 1;
				}
				if (data.type == "Type01") {
					for (let i = 0; i < UserModel.results.length; i++) {
						if (data.employeeId == UserModel.results[i].Inumber) {
							UserModel.results[i].appointments.push(data);
							UserModel.results[i].TotalEffort -= unavailability;
						}
					}
					row[0][data.employeeId] -= unavailability;
					row[1][data.employeeId] -= unavailability;
				} else if (data.type == "NonWorking") {
					for (let i = 0; i < UserModel.results.length; i++) {
						UserModel.results[i].appointments.push(data);
						UserModel.results[i].TotalEffort -= unavailability;
						row[0][UserModel.results[i].Inumber] -= unavailability;
						row[1][UserModel.results[i].Inumber] -= unavailability;
					}
				}
			}
			/**
			 * If Leave start date is in this sprint and end date in future sprint
			 */
			else if (sprintStartDate <= data.startDate && (sprintEndDate <= data.endDate && sprintEndDate >= data.startDate)) {
				if (planningByhours) {
					unavailability = this.getBusinessDateCount(data.startDate, sprintEndDate) * 8;
				} else {
					unavailability = this.getBusinessDateCount(data.startDate, sprintEndDate) * 1;
				}
				if (data.type == "Type01") {
					for (let i = 0; i < UserModel.results.length; i++) {
						if (data.employeeId == UserModel.results[i].Inumber) {
							UserModel.results[i].appointments.push(data);
							UserModel.results[i].TotalEffort -= unavailability;
						}
					}
					row[0][data.employeeId] -= unavailability;
					row[1][data.employeeId] -= unavailability;
				} else if (data.type == "NonWorking") {
					for (let i = 0; i < UserModel.results.length; i++) {
						UserModel.results[i].appointments.push(data);
						UserModel.results[i].TotalEffort -= unavailability;
						row[0][UserModel.results[i].Inumber] -= unavailability;
						row[1][UserModel.results[i].Inumber] -= unavailability;
					}
				}
			}
			/**
			 * If Leave start date is before this sprint and end date in current sprint
			 */
			else if (sprintStartDate >= data.startDate && (sprintEndDate >= data.endDate && sprintStartDate < data.endDate)) {
				if (planningByhours) {
					unavailability = this.getBusinessDateCount(sprintStartDate, data.endDate) * 8;
				} else {
					unavailability = this.getBusinessDateCount(sprintStartDate, data.endDate) * 1;
				}
				if (data.type == "Type01") {
					for (let i = 0; i < UserModel.results.length; i++) {
						if (data.employeeId == UserModel.results[i].Inumber) {
							UserModel.results[i].appointments.push(data);
							UserModel.results[i].TotalEffort -= unavailability;
						}
					}
					row[0][data.employeeId] -= unavailability;
					row[1][data.employeeId] -= unavailability;
				} else if (data.type == "NonWorking") {
					for (let i = 0; i < UserModel.results.length; i++) {
						UserModel.results[i].appointments.push(data);
						UserModel.results[i].TotalEffort -= unavailability;
						row[0][UserModel.results[i].Inumber] -= unavailability;
						row[1][UserModel.results[i].Inumber] -= unavailability;
					}
				}
			}
			/**
			 * Else just store the leaves without affecting user capacity
			 */
			else {
				if (data.type == "Type01") {
					for (let i = 0; i < UserModel.results.length; i++) {
						if (data.employeeId == UserModel.results[i].Inumber) {
							UserModel.results[i].appointments.push(data);
						}
					}
				} else if (data.type == "NonWorking") {
					for (let i = 0; i < UserModel.results.length; i++) {
						UserModel.results[i].appointments.push(data);
					}
				}
			}
			UserModel["startDate"] = new Date(startDate);
			var oModel_planning = new sap.ui.model.json.JSONModel(); // created a JSON model
			oModel_planning.setData(UserModel);
			this.getView().setModel(oModel_planning);
			this.getOwnerComponent().setModel(oModel_planning);
			var oEffortModel = new sap.ui.model.json.JSONModel({
				rows: row,
				columns: col
			});
			BaseEffortWithoutLeave = JSON.parse(JSON.stringify(EffortModel)); // Making a copy in baseEffortWithoutLeave
			let oEffortTable = this.getView().byId("EffortTable");
			oEffortTable.setModel(oEffortModel);
			this.getView().byId("EffortConsolidatedTable").setModel(oEffortModel);
			this.getView().byId("EffortConsolidatedTable").getColumns()[0].setLabel("Efforts");
			this.getView().byId("EffortConsolidatedTable").getColumns()[0].setWidth("21.25%");
			this.getView().byId("EffortTable").getColumns()[0].setWidth("15%")
			// this.getView().byId("EffortTable").getColumns()[(this.getView().byId("EffortTable").getColumns().length-1)].setWidth("22.25%");
			oEffortTable.getColumns()[0].setLabel("Efforts");

			var total_capacity = 0;
			var available_capacity = 0;
			for (const i of UserModel.results) {
				total_capacity += +row[0][i.Inumber];
				available_capacity += +row[1][i.Inumber];
			}
			this.getView().setModel(new sap.ui.model.json.JSONModel({
				"analysisData": [{
					total: total_capacity,
					type: "Total"
				}, {
					total: available_capacity,
					type: "Available"
				}]
			}), "AnalysisModel")

			// this.getView().setBusy(false);
			// let oData = this.getView().getModel("PlanningModel").getData();
			// let effortData = this.getView().byId("EffortTable").getModel().getData();
			// for (let i in oData.epics) {
			//   this.setAvailableEfforts(i, effortData);
			// }
		},
		// Setting the efforts of effort table
		setEfforts: function (oEvent) {
			let oData = this.getView().getModel("PlanningModel").getData(); //this.getView().byId("Availability").getModel().getData();
			let effortData = this.getView().byId("EffortTable").getModel().getData();
			let EffortWithoutLeaves = effortData[0];
			for (const item of Data.epics) {
				for (const j of item.jiraItem) {
					for (const u of Object.keys(j.originalEstimate)) {
						j[u] = j.originalEstimate[u];
					}
				}
			}
			effortData.rows = JSON.parse(JSON.stringify(BaseEffortWithoutLeave)).results;
			let oEffortModel = new sap.ui.model.json.JSONModel(effortData);
			this.getView().byId("EffortTable").setModel(oEffortModel);
			// EffortModel = JSON.parse(JSON.stringify(BaseEffortModel));
			// this.getView().byId("EffortTable").setModel(new sap.ui.model.json.JSONModel(EffortModel));
			this.getView().byId("selectView").setEnabled(false);
			effortData = BaseEffortWithoutLeave.results.slice();
			// for (let i in oData.rows) {
			//   this.setAvailableEfforts(i, effortData);
			//   effortData = this.getView().byId("EffortTable").getModel().getData();
			// }

		},

		// Effort table updation
		setAvailableEfforts: function (oEvent) {
			if (oEvent) {
				try {
					const context = oEvent.getSource().getParent()?.oParent?.oBindingContexts?.PlanningModel;
					if (context) {
						context.getObject()["isUpdated"] = true;
					}
				} catch (error) {
					console.log(error);
				}
			}
			// this.getView().byId("jiraSyncid").setEnabled(true);
			let EffortData = this.getView().byId("EffortTable").getModel().getData();
			EffortData.rows = JSON.parse(JSON.stringify(EffortData)).rows;
			let PlanningData = this.getView().getModel("PlanningModel").getData();
			// let AnalysisData = this.getView().getModel("AnalysisModel").getData();

			// Initialize the epic wise effort to zero
			PlanningData.epics.forEach(epic => {
				productiveUsersId.forEach(user => {
					epic[user] = 0;
				});
			});
			// Summing up effort of all the epics items
			// let totalEffortofEachTaks = 0;
			// let totalEffortofEachEpic = 0;
			// for (let key = 0; key < PlanningData.epics.length; key++) {
			// 	if (PlanningData.epics[key].jiraItems.length == 0) {
			// 		PlanningData.epics.splice(key, 1);
			// 		key -= 1;
			// 	} else {
			// 		totalEffortofEachEpic = null;
			// 		PlanningData.epics[key].jiraItems.forEach(item => {
			// 			totalEffortofEachTaks = null;
			// 			productiveUsersId.forEach(user => {
			// 				if (item[user] != null) {
			// 					PlanningData.epics[key][user] += +item[user];
			// 					totalEffortofEachTaks += +item[user];
			// 				}
			// 			});
			// 			item.totalEffortofEachTaks = totalEffortofEachTaks;
			// 			totalEffortofEachEpic += +totalEffortofEachTaks;
			// 		});
			// 		PlanningData.epics[key].totalEffortofEachTaks = totalEffortofEachEpic;
			// 	}
			// }
			let totalEffortofEachTaks = 0;
			let totalEffortofEachEpic = 0;

			for (let key = 0; key < PlanningData.epics.length; key++) {

				if (PlanningData.epics[key].jiraItems.length === 0) {

					PlanningData.epics.splice(key, 1);
					key -= 1;

				} else {
					totalEffortofEachEpic = 0;
					PlanningData.epics[key].jiraItems.forEach(item => {
						totalEffortofEachTaks = 0;
						productiveUsersId.forEach(userId => {
							let effort;
							if (item[userId] !== undefined && item[userId] !== null && item[userId] !== "") {
								// User has typed a value OR value was already set — use it directly
								effort = Number(item[userId]) || 0;
							} else {
								// First load — populate from originalEstimates stored in model
								const est = (item.originalEstimates || []).find(e => e.userId === userId);
								effort = est ? Number(est.originalestimate) || 0 : 0;
							}
							item[userId] = effort;
							PlanningData.epics[key][userId] =
								(PlanningData.epics[key][userId] || 0) + effort;
							totalEffortofEachTaks += effort;
						});
						item.totalEffortofEachTaks = totalEffortofEachTaks;
						totalEffortofEachEpic += totalEffortofEachTaks;
					});
					PlanningData.epics[key].totalEffortofEachTaks =
						totalEffortofEachEpic;
				}
			}
			// Reset remaining = available once before subtracting any epic effort
			productiveUsersId.forEach(user => {
				EffortData.rows[0][user] = +(+EffortData.rows[0][user]).toFixed(2);
				EffortData.rows[1][user] = EffortData.rows[0][user];
			});

			// Subtract each epic's total effort from remaining capacity
			PlanningData.epics.forEach(epic => {
				productiveUsersId.forEach(user => {
					if (epic[user] != null) {
						EffortData.rows[1][user] -= epic[user];
					}
				});
			});

			// var spillOverItems = this.getView().getModel("SpillOverItemModel").getData().items;
			// PlanningData.epics.forEach(epic => {
			// 	epic.jiraItems.forEach(jiraItem => {
			// 		spillOverItems.forEach(item => {
			// 			if (item.summary == jiraItem.summary) {
			// 				jiraItem.isSpillOver = true;
			// 			}
			// 		});
			// 	});
			// });
			// this.setSpillOverItems();

			var total_capacity = 0;
			var available_capacity = 0;
			for (const i of UserModel.results) {
				total_capacity += +EffortData.rows[0][i.Inumber];
				available_capacity += +EffortData.rows[1][i.Inumber];
			}
			// this.getView().setModel(new sap.ui.model.json.JSONModel({
			// 	"analysisData": [{
			// 		total: total_capacity,
			// 		type: "Total"
			// 	}, {
			// 		total: available_capacity,
			// 		type: "Available"
			// 	}]
			// }), "AnalysisModel")

			this.getView().getModel("PlanningModel").setData(PlanningData);
			let EffortModel = new sap.ui.model.json.JSONModel(EffortData);
			this.getView().byId("EffortTable").setModel(EffortModel);
			this.getView().byId("EffortConsolidatedTable").setModel(EffortModel);
			// this.getView().byId("EffortTable").getColumns()[0].setWidth("23.5%");
			this.getView().byId("EffortConsolidatedTable").getColumns()[0].setWidth("18.75%");

			if (this.getView().byId("Availability").getColumns()[1].getVisible()) {
				// this.getView().byId("EffortTable").getColumns()[0].setWidth("31%");
			} else {
				// this.getView().byId("EffortTable").getColumns()[0].setWidth("15%");
			}
			if (currentUserRole == "Admin") {
				this.getView().byId("EffortTable").setWidth("82%");
			} else {
				this.getView().byId("EffortTable").setWidth("87%");
			}
			// APIHelper.updateSprintPlanning.bind(this)(BaseModel);
			// this.SaveSprintDetails();
		},

		deleteRow: function (oEvent) {
			var model = this.getView().getModel("PlanningModel");
			var modelData = model.getProperty("/epics");
			var currentRowsIndex = oEvent.getSource().getParent().oParent.oBindingContexts.PlanningModel.sPath.split("/");
			modelData[currentRowsIndex[2]].jiraItem.splice(currentRowsIndex[4], 1);
			model.setProperty("/epics", modelData);
			this.setAvailableEfforts();
		},
		onuserpressconfirm: async function (oEvent) {
			// if (currentUserRole == "User") {
			// 	this.onSelectSingleJiraSync.bind(this)(oEvent);
			// } else {

			// let itemUsers = oEvent.getSource().getParent().getModel().getData().results.map(a => a.Inumber);
			// let oItem =  oEvent.getSource().getParent().oParent.oBindingContexts.PlanningModel.getObject();
			// let multipleUserCount = 0;
			// let usersAssigned = [];
			// for(const a of itemUsers){
			// 	if(oItem[a]!=null){
			// 		multipleUserCount+=1;
			// 		usersAssigned.push({
			// 			"User":oEvent.getSource().getModel().getData().results.filter(user => user.Inumber==a)[0].name,
			// 			"Effort":oItem[a]
			// 		})
			// 	}
			// }
			// if(multipleUserCount>1){
			// 	let userAssigneeModel = new sap.ui.model.json.JSONModel(usersAssigned);
			// 	this.getView().setModel(userAssigneeModel,"userAssigneeModel")
			// 	this.showSubtaskassigneeRole(oEvent);
			// }
			// else{
			this.setAvailableEfforts(oEvent);
			// }
			// }
		},
		showSubtaskassigneeRole: function (oEvent) {
			var oButton = oEvent.getSource(),
				oView = this.getView(),
				that = this;

			if (!this._subtaskPopover) {
				this._subtaskPopover = Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.AssignSubTask",
					controller: this
				}).then(function (oPopover) {
					oView.addDependent(oPopover);
					// if (that.getCookie("cnt") > 0) {
					// 	// that.getView().byId("startTime").setEnabled(false);
					// 	// that.getView().byId("stopTime").setEnabled(true);
					// }
					return oPopover;
				});
			}
			this._subtaskPopover.then(function (oPopover) {
				oPopover.openBy(oButton);
			});
		},
		onSelectSingleJiraSync: async function (oEvent) {
			// var model = this.getView().getModel("PlanningModel");
			// var modelData = model.getProperty("/epics");

			var selectedItem = oEvent.getSource().getParent().oBindingContexts.PlanningModel.getObject();
			var j = JSON.parse(JSON.stringify(selectedItem));
			j.originalEstimate = {};
			j.assignee = {};
			this.getView().getModel("UserModel").getData().results.forEach(person => {
				j.originalEstimate[person.Inumber] = j[person.Inumber] ? +j[person.Inumber] : null;
			});
			this.getView().getModel("UserModel").getData().results.forEach(person => {
				j.assignee[person.Inumber] = j[person.Inumber] ? true : false;
			});
			let dods = {};
			let dors = {};
			Object.keys(j).forEach(key => {
				if (key.startsWith("dod")) {
					dods[key.split("dod")[1]] = j[key];
				}
				if (key.startsWith("dor")) {
					dors[key.split("dor")[1]] = j[key];
				}
			});
			j.dod = dods;
			j.dor = dors;
			await APIHelper.jiraSyncOne.bind(this)(j, userTeam.teamName).then((data => {
				selectedItem.key = data.syncStatus;
				this.setAvailableEfforts();
			}));
		},

		cloneItem: function (oEvent) {
			var oButton;
			try {
				oButton = oEvent.getSource();
			} catch (error) {
				oButton = oEvent;
			}
			var oView = this.getView();
			var that = this; // change later
			if (!this.cloneItemsDialog) {
				// load asynchronous XML fragment
				Fragment.load({
					// id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.CloneItems",
					controller: this
				}).then(function (oDialog) {
					this.cloneItemsDialog = oDialog;
					this._configDialog(oButton, oDialog);
					oView.addDependent(oDialog);
					oDialog.open();
				}.bind(this));

			} else {
				this.cloneItemsDialog.open();
			}
		},
		showUserinfo: function (e) {
			var t = e.getSource();
			if (!this._ouserInfoPopover) {
				Fragment.load({
					name: "Capacity-Planning.Capacity_Planning_App.fragments.userinfo",
					controller: this
				}).then(function (e) {
					this._ouserInfoPopover = e;
					this.getView().addDependent(this._ouserInfoPopover);
					this._ouserInfoPopover.openBy(t)
				}.bind(this))
			} else {
				this._ouserInfoPopover.openBy(t)
			}
		},
		checkLogs: async function (oEvent) {
			await APIHelper.getJiraSyncLogs.bind(this)(userTeam.teamName).then((data) => {
				this.setJiraSyncLogsModel(data);
				var oButton = oEvent.getSource(),
					oView = this.getView();
				var that = this; // change later
				if (!this.jiraSyncLogsDialog) {
					// load asynchronous XML fragment
					Fragment.load({
						// id: oView.getId(),
						name: "Capacity-Planning.Capacity_Planning_App.fragments.logs",
						controller: this
					}).then(function (oDialog) {
						this.jiraSyncLogsDialog = oDialog;
						this._configDialog(oButton, oDialog);
						oView.addDependent(oDialog);
						oDialog.open();
					}.bind(this));

				} else {
					this.jiraSyncLogsDialog.open();
				}
			});
		},
		setDefaultItem: async function (oEvent) {
			// await this.setJiraItemModel();
			// if (!this.getView().getModel("DefaultItemsModel")) {
			await this.setJiraItemModel();
			await APIHelper.getDefaultItems.bind(this)(userTeam.teamName).then((data) => {
				this.setDefaultItemModel(data);
			});
			// }
			var oButton = oEvent.getSource(),
				oView = this.getView();
			// var that = this; // change later
			if (!this.detaultItemsDialog) {
				// load asynchronous XML fragment
				Fragment.load({
					// id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.DefaultItems",
					controller: this
				}).then(function (oDialog) {
					this.detaultItemsDialog = oDialog;
					// this._configDialog(oButton, oDialog);
					oView.addDependent(oDialog);
					oDialog.open();
				}.bind(this));

			} else {
				this.detaultItemsDialog.open();
			}
			sap.ui.getCore().byId("defaultVersions").setFilterFunction(function (sTerm, oItem) {
				// A case-insensitive "string contains" style filter
				return oItem.getText().match(new RegExp(sTerm, "i"));
			});
			// this.defaultItemsDialog.then(function(oDialog){
			//   oDialog.open();
			// }.bind(this));
		},
		setTeamDetails: function (oEvent) {
			var oButton = oEvent.getSource(),
				oView = this.getView();
			if (!this.teamDetailsDialog) {
				Fragment.load({
					name: "Capacity-Planning.Capacity_Planning_App.fragments.TeamDetails",
					controller: this
				}).then(function (oDialog) {
					this.teamDetailsDialog = oDialog;
					// this._configDialog(oButton, oDialog);
					oView.addDependent(oDialog);
					oDialog.open();
				}.bind(this));

			} else {
				this.teamDetailsDialog.open();
			}
			// sap.ui.getCore().byId("defaultVersions").setFilterFunction(function (sTerm, oItem) {
			// 	return oItem.getText().match(new RegExp(sTerm, "i"));
			// });
		},
		validateVersion: function (oEvent) {
			if (!this.oVersionDialog) {
				this.oVersionDialog = new Dialog({
					type: DialogType.Message,
					title: "Confirm",
					content: [
						new sap.m.SearchField("versionSearchField", {
							width: "100%",
							placeholder: "Enter Version",
							enableSuggestions: true,
							search: ".onVersionSearch",
							suggest: ".onSuggest"
							// suggestionItems: sap.ui.getCore().byId("VersionModel").getData().Details
						}.bind(this))
						// new SuggestionItem(
						// 	text)
					],
					beginButton: new Button({
						type: ButtonType.Emphasized,
						text: "Submit",
						enabled: false,
						press: function () {
							var sText = Core.byId("submissionNote").getValue();
							MessageToast.show("Note is: " + sText);
							this.oVersionDialog.close();
						}.bind(this)
					}),
					endButton: new Button({
						text: "Cancel",
						press: function () {
							this.oVersionDialog.close();
						}.bind(this)
					})
				});
				this.oVersionDialog.open();
			}
		},
		onVersionSearch: function (event) {
			var oItem = event.getParameter("name");
			if (oItem) {
				MessageToast.show("Search for: " + oItem.getText());
			} else {
				MessageToast.show("Search is fired!");
			}
		},
		CancelDefaultItems: function () {
			sap.ui.getCore().byId("defaultItemDialog").close();
		},
		CancelTeamConfiguraion: function () {
			sap.ui.getCore().byId("teamDetailsDialog").close();
		},
		_configDialog: function (oButton, oDialog) {
			// Multi-select if required
			var bMultiSelect = !!oButton.data("multi");
			oDialog.setMultiSelect(bMultiSelect);

			// Set custom text for the confirmation button
			var sCustomConfirmButtonText = oButton.data("confirmButtonText");
			oDialog.setConfirmButtonText(sCustomConfirmButtonText);
		},

		setAppointment: function () {
			let oView = this.getView();
			if (!this.byId("createDialog")) {
				// load asynchronous XML fragment
				Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.create",
					controller: this
				}).then(function (oDialog) {
					// connect dialog to the root view of this component (models, lifecycle)
					oView.addDependent(oDialog);
					oDialog.open();
				});
			} else {
				this.byId("createDialog").open();
			}
		},

		handleDialogCancelButton: function () {
			this.getView().byId('createDialog').close();
		},
		onCreateNewItem: function () {
			// var t = e.getSource();
			if (!this._oPopover) {
				Fragment.load({
					name: "Capacity-Planning.Capacity_Planning_App.fragments.createItem",
					controller: this
				}).then(function (e) {
					this._oPopover = e;
					this.getView().addDependent(this._oPopover);
					this._oPopover.open();
					this._initCreateItemFragment();
				}
					.bind(this));
			} else {
				this._oPopover.open();
				this._initCreateItemFragment();
			}
		},
		_initCreateItemFragment: function () {
			var oMultiInput1 = sap.ui.getCore().byId("multiInputId");
			if (!oMultiInput1) return;
			oMultiInput1.setTokens([
				new Token({
					text: "Label 1",
					key: "0001"
				})
			]);
			oMultiInput1.addValidator(function (args) {
				return new Token({ key: args.text, text: args.text });
			});
		},
		handleCreateItemClearButton: function () {
			sap.ui.getCore().byId("inputTitle").setValue("");
			sap.ui.getCore().byId("inputDescription").setValue("");
			sap.ui.getCore().byId("timeEstimation").setValue("");
			sap.ui.getCore().byId("issueType").getSelectedItem().getText();
			sap.ui.getCore().byId("multiInputId").setValue("");
		},
		handleCreateItemButton: async function () {
			let summary = sap.ui.getCore().byId("inputTitle").getValue();
			let description = sap.ui.getCore().byId("inputDescription").getValue();
			let estimate = sap.ui.getCore().byId("timeEstimation").getValue();
			let component = sap.ui.getCore().byId("selectComp").getSelectedItem().getText();
			// let index = sap.ui.getCore().byId("selectAssignee").getSelectedIndex();
			let oAssignee = sap.ui.getCore().byId("selectAssignee");
			let oSelectedItem = oAssignee.getSelectedItem();
			let index = oSelectedItem
				? oAssignee.indexOfItem(oSelectedItem)
				: -1;

			let sprintName = this.getView().byId("current_takt").getText();
			let priority = sap.ui.getCore().byId("issueType").getSelectedItem().getText();
			let user = sap.ui.getCore().byId("selectAssignee").getModel("UserModel").getData().results[index].Inumber;
			let epic = sap.ui.getCore().byId("selectEpic").getSelectedItem().getText();
			let epicId = sap.ui.getCore().byId("selectEpic").getSelectedItem().getKey();
			let label;
			try {
				label = sap.ui.getCore().byId("multiInputId").getTokens()[0].getText();
				if (label.Contains(" ")) {
					MessageToast.show("The label contains spaces which is invalid");
					return;
				}
			} catch (error) {
				label = '';
			}

			if (summary == "" || sprintName == "" ||
				priority == "" || epic == "") {
				MessageToast.show("Please Provide all the required fields");
				return;
			}

			// let dor = {};
			// let dor_items = sap.ui.getCore().byId("dor").getSelectedItems();
			// if (sap.ui.getCore().byId("dor").getSelectedKeys().indexOf("Select All") == 0) {
			// 	dor_items.shift();
			// }
			// for (const dr in dor_items) {
			// 	dor[dr] = dor_items[dr].getText();
			// }
			// let dod = {};
			// let dod_items = sap.ui.getCore().byId("dod").getSelectedItems();
			// if (sap.ui.getCore().byId("dod").getSelectedKeys().indexOf("Select All") == 0) {
			// 	dod_items.shift();
			// }
			// for (const dd in dod_items) {
			// 	dod[dd] = dod_items[dd].getText();
			// }
			let dor = [];

			let dor_items = sap.ui.getCore().byId("dor").getSelectedItems();

			if (sap.ui.getCore().byId("dor").getSelectedKeys().indexOf("Select All") === 0) {
				dor_items.shift();
			}

			dor_items.forEach(item => {
				dor.push({
					ID: crypto.randomUUID(),
					dor: {
						ID: crypto.randomUUID(),
						name: item.getText()
					}
				});
			});


			let dod = [];

			let dod_items = sap.ui.getCore().byId("dod").getSelectedItems();

			if (sap.ui.getCore().byId("dod").getSelectedKeys().indexOf("Select All") === 0) {
				dod_items.shift();
			}

			dod_items.forEach(item => {
				dod.push({
					ID: crypto.randomUUID(),
					dod: {
						ID: crypto.randomUUID(),
						name: item.getText()
					}
				});
			});
			// let assignee = {};
			// sap.ui.getCore().byId("selectAssignee").getModel("UserModel").getData().results.forEach(person => {
			// 	assignee[person.Inumber] = false;
			// });
			// assignee[user] = true;
			let assignees = [];

			let users = sap.ui.getCore()
				.byId("selectAssignee")
				.getModel("UserModel")
				.getData()
				.results;

			users.forEach(person => {
				assignees.push({
					ID: crypto.randomUUID(),
					userId: person.Inumber,
					name: person.Name || person.name || "",
					isAssigned: person.Inumber === user
				});
			});

			// let originalEstimate = {};
			// sap.ui.getCore().byId("selectAssignee").getModel("UserModel").getData().results.forEach(person => {
			// 	originalEstimate[person.Inumber] = null;
			// });
			// originalEstimate[user] = +estimate;
			let originalEstimates = [{
				ID: crypto.randomUUID(),
				username: user,
				originalestimate: Number(estimate)
			}];

			let version = sap.ui.getCore().byId("inputVersion").getSelectedItem().getText();

			// var mongoBody = {
			// 	"summary": summary,
			// 	"priority": priority,
			// 	"status": "Open",
			// 	"sprint": sprintName,
			// 	// "originalEstimate": estimate,
			// 	"component": component,
			// 	"assignee": assignee,
			// 	"key": "New",
			// 	"version": version,
			// 	"originalEstimate": originalEstimate,
			// 	"dod": dod,
			// 	"dor": dor,
			// 	"label": label,
			// 	"epic": epic,
			// 	"epicName": epic,
			// 	"epicId": epicId,
			// 	"skills": "None",
			// 	"scrumTeam": userTeam.teamName,
			// 	"remark": description,
			// 	"jiralabel": label,
			// 	"isUpdated": true
			// };
			const epicUUID = crypto.randomUUID();
			const jiraItemUUID = crypto.randomUUID();

			const mongoBody = {
				epic: {
					ID: epicUUID,
					epicId: epicId,
					epicName: epic,
					summary: epic,
					teamName: userTeam.teamName,
					sprint: sprintName
				},

				jiraItem: {
					ID: jiraItemUUID,

					jirakey: "New",
					summary: summary,
					priority: priority,
					status: "Open",

					skills: "None",
					jiralabel: label,

					scrumTeam: userTeam.teamName,
					version: version,

					epicId: epicId,
					epicName: epic,

					component: component,
					remark: description,
					isupdated: true,

					assignees: assignees,

					originalEstimates: originalEstimates,

					dor: dor,
					dod: dod
				}
			};
			// if (sap.ui.getCore().byId("isDefaultItem").getState() == true) {
			// 	var modelData = this.getView().getModel("DefaultItemsModel").getData();
			// 	modelData.items.unshift(mongoBody);
			// 	this.getView().getModel("DefaultItemsModel").setData(modelData);
			// 	await APIHelper.saveDefaultItems(modelData.items, userTeam.teamName);
			// }
			if (sap.ui.getCore().byId("isDefaultItem").getState() === true) {
				var modelData = this.getView().getModel("DefaultItemsModel").getData();

				modelData.items.unshift(mongoBody.jiraItem);

				this.getView().getModel("DefaultItemsModel").setData(modelData);

				await APIHelper.saveDefaultItems(
					modelData.items,
					userTeam.teamName
				);
			}
			// await APIHelper.createNewItem(mongoBody,userTeam.teamName);

			// for (const u of Object.keys(mongoBody.originalEstimate)) {
			// 	mongoBody[u] = mongoBody.originalEstimate[u]; // / 3600;
			// }

			// mongoBody.assignee = null;
			// mongoBody.originalEstimate = null;
			// if (mongoBody.dod) {
			// 	for (const dd of Object.keys(mongoBody.dod)) {
			// 		mongoBody["dod" + dd] = mongoBody.dod[dd];
			// 	}
			// }
			// if (mongoBody.dor) {
			// 	for (const dr of Object.keys(mongoBody.dor)) {
			// 		mongoBody["dor" + dr] = mongoBody.dor[dr];
			// 	}
			// }
			// delete mongoBody.dod;
			// delete mongoBody.dor;

			var oPlanningData = this.getView().getModel("PlanningModel").getData();
			// oPlanningData.epics.filter((a) => a.epicName == epic)[0].jiraItem.push(mongoBody);
			// try {
			// 	oPlanningData.epics.filter((a) => a.epicName == epic)[0].jiraItems.push(mongoBody);
			// } catch (error) {
			// 	try {
			// 		oPlanningData.epics.push({
			// 			"summary": epic,
			// 			"epicName": epic,
			// 			"jiraItems": [mongoBody]
			// 		})
			// 	} catch (error1) {
			// 		oPlanningData.epics.filter((a) => a.epicName == "No Epic")[0].jiraItems.push(mongoBody);
			// 	}
			// }
			const jiraItem = mongoBody.jiraItem;

			const oEpic = oPlanningData.epics.find(
				epicData => epicData.epicId === epicId
			);

			if (oEpic) {
				oEpic.jiraItems = oEpic.jiraItems || [];
				oEpic.jiraItems.push(jiraItem);
			}

			if (oEpic) {

				oEpic.jiraItems = oEpic.jiraItems || [];
				oEpic.jiraItems.push(jiraItem);

			} else {

				oPlanningData.epics.push({
					ID: epicUUID,
					epicId: epicId,
					epicName: epic,
					summary: epic,
					teamName: userTeam.teamName,
					sprint: sprintName,
					jiraItems: [jiraItem]
				});
			}

			this.getView().getModel("PlanningModel").setData(oPlanningData);
			this.setAvailableEfforts();
			this.handleCreateItemCancelButton();
		},
		cloneExistingItem: async function (jiraItem, epicName) {
			let sprintName = this.getView().byId("current_takt").getText();
			let originalEstimate = {};
			this.getView().getModel("UserModel").getData().results.forEach(person => {
				originalEstimate[person.Inumber] = jiraItem[person.Inumber] ? jiraItem[person.Inumber] : null;
			});
			let assignee = {};
			this.getView().getModel("UserModel").getData().results.forEach(person => {
				assignee[person.Inumber] = jiraItem[person.Inumber] ? true : false;
			});
			// let dods = {};
			// let dors = {};
			// Object.keys(jiraItem).forEach(key => {
			//   if(key.startsWith("dod")){
			//     dods[key.split("dod")[1]] = jiraItem[key];
			//   }
			//   if(key.startsWith("dor")){
			//     dors[key.split("dor")[1]] = jiraItem[key];
			//   }            
			// });
			// jiraItem.dod = dods;
			// jiraItem.dor = dors;

			try {
				if (!jiraItem.dod[0]) {
					Object.keys(jiraItem.dod).forEach(key => {
						jiraItem.dod[key - 1] = jiraItem.dod[key];
					});
					delete jiraItem.dod[Object.keys(jiraItem.dod).pop()];
				}
			} catch (error) {

			}
			try {
				if (!jiraItem.dor[0]) {
					Object.keys(jiraItem.dor).forEach(key => {
						jiraItem.dor[key - 1] = jiraItem.dor[key];
					});
					delete jiraItem.dor[Object.keys(jiraItem.dor).pop()];
				}
			} catch (error) {

			}
			// originalEstimate[jiraItem.assigneeuser] = +estimate;
			var mongoBody = {
				"summary": jiraItem.summary,
				"priority": jiraItem.priority,
				"status": "Open",
				"sprint": sprintName,
				// "originalEstimate": estimate,
				"component": jiraItem.component,
				"assignee": assignee,
				"key": "New",
				"version": jiraItem.version,
				"originalEstimate": originalEstimate,
				"dod": jiraItem.dod,
				"dor": jiraItem.dor,
				"label": jiraItem.jiralabel,
				"epic": epicName,
				"epicName": epicName,
				"epicId": jiraItem.epicId,
				"skills": "None",
				"scrumTeam": userTeam.teamName,
				"remark": jiraItem.remark,
				"jiralabel": jiraItem.jiralabel
			};
			// await APIHelper.createNewItem(mongoBody,userTeam.teamName);
			this.saveClonedItem(mongoBody, epicName);
		},
		saveClonedItem: function (mongoBody, epicName) {
			for (const u of Object.keys(mongoBody.originalEstimate)) {
				mongoBody[u] = mongoBody.originalEstimate[u];
			}

			mongoBody.assignee = null;
			mongoBody.originalEstimate = null;
			if (mongoBody.dod) {
				for (const dd of Object.keys(mongoBody.dod)) {
					mongoBody["dod" + dd] = mongoBody.dod[dd];
				}
			}
			if (mongoBody.dor) {
				for (const dr of Object.keys(mongoBody.dor)) {
					mongoBody["dor" + dr] = mongoBody.dor[dr];
				}
			}
			delete mongoBody.dod;
			delete mongoBody.dor;
			var oPlanningData = this.getView().getModel("PlanningModel").getData();
			try {
				oPlanningData.epics.filter((a) => a.key == mongoBody.epicId)[0].jiraItem.push(mongoBody);
			} catch (error) {
				try {
					if (epicName == "") {
						throw "No Epic Name";
					}
					oPlanningData.epics.push({
						"summary": epicName,
						"epicName": epicName,
						"key": mongoBody.epicId,
						"jiraItem": [mongoBody]
					})
				} catch (error1) {
					oPlanningData.epics.filter((a) => a.epicName == "No Epic")[0].jiraItem.push(mongoBody);
				}
			}
			this.getView().getModel("PlanningModel").setData(oPlanningData);
			this.setAvailableEfforts();
		},
		SaveSprintDetails: async function () {
			// let oData = this.getView().byId("Availability").getModel().getData().rows;
			// let effortData = this.getView().byId("EffortTable").getModel().getData();
			// effortData.rows = JSON.parse(JSON.stringify(BaseEffortWithoutLeave)).results;
			// let oEffortModel = new sap.ui.model.json.JSONModel(effortData);
			// this.getView().byId("EffortTable").setModel(oEffortModel);
			// for (let i in oData) {
			//   this.setAvailableEfforts(i, effortData);
			// }
			var Data = JSON.parse(JSON.stringify(this.getView().getModel("PlanningModel").getData()));

			for (const item of Data.epics) {
				for (const j of item.jiraItems) {
					// j.originalEstimates = {};
					// j.assignees = {};
					// this.getView().getModel("UserModel").getData().results.forEach(person => {
					// 	j.originalEstimates[person.Inumber] = j[person.Inumber] ? +j[person.Inumber] : null;
					// });
					// this.getView().getModel("UserModel").getData().results.forEach(person => {
					// 	j.assignees[person.Inumber] = j[person.Inumber] ? true : false;
					// });
					// CAP OriginalEstimate structure
					j.originalEstimates = [];

					this.getView().getModel("UserModel").getData().results
						.forEach(person => {
							const effort = j[person.Inumber];
							const effortValue = (effort === null || effort === undefined || effort === "")
								? 0
								: Number(effort);
							j.originalEstimates.push({
								ID: crypto.randomUUID(),
								userId: person.Inumber,
								username: person.name || person.Name || "",
								originalestimate: effortValue
							});
						});
					// CAP Assignee structure
					j.assignees = [];
					this.getView().getModel("UserModel").getData().results
						.forEach(person => {
							const effort = j[person.Inumber];
							if (effort !== null &&
								effort !== undefined &&
								effort !== "" &&
								Number(effort) > 0) {
								j.assignees.push({
									// ID: crypto.randomUUID(),
									userId: person.Inumber,
									name: person.name || person.Name || "",
									isAssigned: true,
									// jiraItem_ID: j.ID
								});
							}
						});
					// DoD / DoR
					j.dod = [];
					j.dor = [];
					Object.keys(j).forEach(key => {
						// DoD
						if (key.startsWith("dod")) {
							const dodId = key.substring(3);
							if (j[key]) {
								j.dod.push({
									// ID: crypto.randomUUID(),
									// jiraItem_ID: j.ID,
									// dod_ID: dodId
								});
							}
						}

						// DoR
						if (key.startsWith("dor")) {
							const dorId = key.substring(3);
							if (j[key]) {
								j.dor.push({
									ID: crypto.randomUUID(),
									// jiraItem_ID: j.ID,
									// dor_ID: dorId
								});
							}
						}
					});
				}
			}

			const users = this.getView().getModel("UserModel").getData().results;

			const dynamicUserIds = users.map(
				person => person.Inumber
			);
			for (const epic of Data.epics) {
				// Remove UI-only user effort columns
				dynamicUserIds.forEach(userId => {
					delete epic[userId];
				});
				// Remove UI-only epic total
				delete epic.totalEffortofEachTaks;
				for (const jiraItem of epic.jiraItems) {
					// Remove UI-only user effort columns
					dynamicUserIds.forEach(userId => {
						delete jiraItem[userId];
					});
					// Remove UI-only calculated total
					delete jiraItem.totalEffortofEachTaks;
					delete jiraItem.spillOverType; //this one need to check
				}
			}

			for (const comp of (Data.companyHolidays || [])) {
				delete comp.sprintDetails_ID;
			}

			for (const leave of (Data.employeeLeavesDetails || [])) {
				delete leave.sprintDetails_ID;
			}

			await APIHelper.updateSprintPlanning.bind(this)(Data);
			this.setAvailableEfforts();
			this.getView().byId("EffortTable").getColumns()[0].setWidth("15%")
			this.getView().byId("EffortTable").getColumns()[0].setLabel("Efforts");

		},
		onCloneItemSearch: function (oEvent) {
			var sValue = oEvent.getParameter("value");
			var oFilter1 = new Filter("summary", FilterOperator.Contains, sValue);
			// var oFilter2 = new Filter("key", FilterOperator.Contains, sValue);
			// var oAllFilter = new Filter(oFilter1,oFilter2,false);
			var oBinding = oEvent.getSource().getBinding("items");
			oBinding.filter([oFilter1]);
		},
		onPressStatus: function (oEvent) {
			var oButton = oEvent.getSource();
			this.byId("actionSheetstatus").openBy(oButton);
		},
		onPressWorklog: function (oEvent) {
			var oButton = oEvent.getSource();
			this.selectedWorkLogItemKey = oEvent.getSource().getParent().oParent.oBindingContexts.PlanningModel.getObject().key;
			this.byId("actionSheetworklog").openBy(oButton);
		},
		onPressCounter: function (oEvent) {
			var oButton = oEvent.getSource(),
				oView = this.getView(),
				that = this;

			if (!this._counterPopover) {
				this._counterPopover = Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.Counter",
					controller: this
				}).then(function (oPopover) {
					oView.addDependent(oPopover);
					if (that.getCookie("cnt") > 0) {
						that.getView().byId("startTime").setEnabled(false);
						that.getView().byId("stopTime").setEnabled(true);
					}
					// oPopover.bindElement("/ProductCollection/0");
					return oPopover;
				});
			}
			this._counterPopover.then(function (oPopover) {
				oPopover.openBy(oButton);
			});

		},
		onPressUserSettings: async function (oEvent) {
			var oButton = oEvent.getSource(),
				oView = this.getView();

			if (!this._settingsPopover) {
				this._settingsPopover = Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.UserSettings",
					controller: this
				}).then(function (oPopover) {
					oView.addDependent(oPopover);
					return oPopover;
				});
			}
			this._settingsPopover.then(function (oPopover) {
				oPopover.openBy(oButton);
				// if (currentUserRole == "Admin") {
				this.getView().byId("userPreferenceStatus").setVisible(true);
				// } else {
				// this.getView().byId("userPreferenceStatus").setVisible(false);
				// }
			}.bind(this));
		},
		onPressQuickFilterSettings: function (oEvent) {
			var oButton = oEvent.getSource(),
				oView = this.getView();

			if (!this._quickFilterPopover) {
				this._quickFilterPopover = Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.QuickFilterSettings",
					controller: this
				}).then(function (oPopover) {
					oView.addDependent(oPopover);
					return oPopover;
				});
			}
			this._quickFilterPopover.then(function (oPopover) {
				oPopover.openBy(oButton);
			});
		},
		// onPressConfigureTabChange: function (oEvent) {
		// 	if (oEvent.getParameters("key").key === "team") {
		// 		sap.ui.getCore().byId("confirmTeamDetails").setVisible(true);
		// 		sap.ui.getCore().byId("confirmDefault").setVisible(false);
		// 	} else {
		// 		sap.ui.getCore().byId("confirmTeamDetails").setVisible(false);
		// 		sap.ui.getCore().byId("confirmDefault").setVisible(true);
		// 	}
		// },
		onSelectingFilter: function (oEvent) {
			let components = oEvent.getSource().getParent().getItems()[0].getSelectedItems();
			var detail = [{
				Filter: "All"
			}];
			for (const key in components) {
				detail.push({
					Filter: oEvent.getSource().getParent().getItems()[0].getSelectedItems()[key].getText()
				})
			}
			if (components.length > 5) {
				for (const i in components) {
					this.getView().byId("componentSegmentedButton").getItems()[i].setWidth((90 / components.length) + "%");
				}
			} else {
				this.getView().byId("componentSegmentedButton").setWidth(70 + "%");
			}
			this.getView().getModel("QuickFilterModel").setData({
				Details: detail
			})
			var oBinding = this.getView().byId("Availability").getBinding();
			var sKey = this.getView().byId("componentSegmentedButton").getSelectedKey();
			if (sKey == "All") {
				sKey = "";
			}
			var oFilter1 = new Filter("component", FilterOperator.Contains, sKey);
			oBinding.filter([oFilter1]);
		},
		onSelectSpillOver: function (oEvent) {
			var spillOvers = this.getView().getModel("SpillOverItemModel").getData().items;
			var oObject = JSON.parse(JSON.stringify(oEvent.getSource().getParent().oBindingContexts.PlanningModel.getObject()));
			// var oObject = oEvent.getSource().getParent().oBindingContexts.PlanningModel.getObject();
			if (oEvent.getSource()._getSelectedItemText() == "") {
				for (let itemIndex in spillOvers) {
					if (spillOvers[itemIndex].summary == oObject.summary && spillOvers[itemIndex].spillOverSprint == this.getView().getModel(
						"PlanningModel").getData().sprint) {
						spillOvers.splice(itemIndex, 1);
						itemIndex -= 1;
					}
				}
			} else {
				for (let itemIndex in spillOvers) {
					if (spillOvers[itemIndex].summary == oObject.summary && spillOvers[itemIndex].spillOverSprint == this.getView().getModel(
						"PlanningModel").getData().sprint) {
						// oEvent.getSource().getParent().oBindingContexts.PlanningModel.getObject().isSpillOver = false; 
						spillOvers.splice(itemIndex, 1);
						itemIndex -= 1;
					}
				}
				var j = oObject;
				j.originalEstimate = {};
				j.assignee = {};
				this.getView().getModel("UserModel").getData().results.forEach(person => {
					j.originalEstimate[person.Inumber] = j[person.Inumber] ? +j[person.Inumber] : null;
				});
				this.getView().getModel("UserModel").getData().results.forEach(person => {
					j.assignee[person.Inumber] = j[person.Inumber] ? true : false;
				});
				let dods = {};
				let dors = {};
				Object.keys(j).forEach(key => {
					if (key.startsWith("dod")) {
						dods[key.split("dod")[1]] = j[key];
					}
					if (key.startsWith("dor")) {
						dors[key.split("dor")[1]] = j[key];
					}
				});
				j.dod = dods;
				j.dor = dors;

				oObject.spillOverType = oEvent.getSource()._getSelectedItemText();
				oObject.spillOverSprint = this.getView().getModel("PlanningModel").getData().sprint;
				oObject.isCloned = false;
				oObject.teamName = userTeam.teamName;
				spillOvers.push(oObject);
				this.getView().getModel("PlanningModel").refresh(true);
				// }
				// else{
				// for(let itemIndex in spillOvers){
				// 	if(spillOvers[itemIndex].summary == oEvent.getSource().getParent().oBindingContexts.PlanningModel.getObject().summary ){
				// 		oEvent.getSource().getParent().oBindingContexts.PlanningModel.getObject().isSpillOver = false; 
				// 		spillOvers.splice(itemIndex,1);
				// 	}
				// }
				// }
				// this.getView().getModel("SpillOverModel").setData({"items":spillOvers});
			}
		},
		onSelectUserPreference: function (oEvent) {
			var flag_count = 0;
			var first_column_width = "14%";
			var table_width = "81%";
			if (oEvent.getSource().getParent().getItems()[0].getSelected()) {
				this.getView().byId("Availability").getColumns()[1].setVisible(true);
				flag_count += 1;
			} else {
				this.getView().byId("Availability").getColumns()[1].setVisible(false);
			}
			if (oEvent.getSource().getParent().getItems()[2].getSelected()) {
				this.getView().byId("Availability").getColumns()[this.getView().byId("Availability").getColumns().length - 1].setVisible(true);
				flag_count += 2;
			} else {
				this.getView().byId("Availability").getColumns()[this.getView().byId("Availability").getColumns().length - 1].setVisible(false);
			}
			if (oEvent.getSource().getParent().getItems()[1].getSelected()) {
				// this.getView().byId("spillOverItems").setVisible(true);
				this.getView().byId("Availability").getColumns()[this.getView().byId("Availability").getColumns().length - 2].setVisible(true);
				flag_count += 4;
			} else {
				// this.getView().byId("spillOverItems").setVisible(false);
				this.getView().byId("Availability").getColumns()[this.getView().byId("Availability").getColumns().length - 2].setVisible(false);
			}
			switch (flag_count) {
				case 1:
					first_column_width = "28%";
					break;
				case 2:
					table_width = "68%";
					break;
				case 3:
					first_column_width = "18%";
					table_width = "74%";
					break;
				case 4:
					table_width = "73%";
					break;
				case 5:
					first_column_width = "30%";
					table_width = "75%";
					break;
				case 6:
					first_column_width = "23%";
					table_width = "74%";
					break;
				case 7:
					first_column_width = "20%";
					table_width = "69%";
			}

			this.getView().byId("EffortTable").getColumns()[0].setWidth(first_column_width);
			this.getView().byId("EffortTable").setWidth(table_width);



			// else{
			// 	this.getView().byId("Availability").getColumns()[1].setVisible(false);
			// 	this.getView().byId("EffortTable").getColumns()[0].setWidth("19%");

			// }
			// if(oEvent.getSource().getParent().getItems()[1].getSelected()){
			// this.getView().byId("Availability").getColumns()[this.getView().byId("Availability").getColumns().length-2].setVisible(true);
			// // this.getView().byId("EffortTable").setWidth("80%");

			// else{
			// 	this.getView().byId("Availability").getColumns()[this.getView().byId("Availability").getColumns().length-1].setVisible(false);
			// 	this.getView().byId("EffortTable").setWidth("80%");
			// }
			// if(oEvent.getSource().getParent().getItems()[2].getSelected()){
			// 	this.getView().byId("Availability").getColumns()[this.getView().byId("Availability").getColumns().length-1].setVisible(true);

			// else{
			// 	this.getView().byId("Availability").getColumns()[this.getView().byId("Availability").getColumns().length-2].setVisible(false);
			// 	this.getView().byId("EffortTable").setWidth("80%");
			// }
			// }
			//  }
			// // else{
			// // 	this.getView().byId("Availability").getColumns()[this.getView().byId("Availability").getColumns().length-2].setVisible(false);
			// // 	this.getView().byId("EffortTable").setWidth("89%");
			// // }

		},
		// function (event) {
		//   var obutton = event.getSource();
		//   if (obutton.getBindingInfo("visible") !== undefined) {
		//     this.statusPath = obutton.getBindingInfo("visible").binding.getContext().sPath;
		//   } else {
		//     this.statusPath = obutton.oPropagatedProperties.oBindingContexts.PlanningModel.sPath;
		//   }
		//   this.sIssueID = this.getView().getModel("PlanningModel").getProperty(this.statusPath);
		//   this.oPage = this.byId("page");
		//   this.oPage.setBusy(true);
		//   this.onLoadStatusButtons(obutton);
		// },
		addDefaultItem: function () {
			var modelData = this.getView().getModel("DefaultItemsModel").getData();
			// var currentRows = model.getProperty("/items");
			var toAssign = {};
			var orignalEstmt = {};
			for (const a of productiveUsersId) {
				toAssign[a] = false;
				orignalEstmt[a] = null;
			}
			modelData.items.unshift({
				assignee: toAssign,
				component: null,
				dod: null,
				dor: null,
				epicName: "",
				epicId: "",
				id: null,
				isUpdated: false,
				jiralabel: null,
				key: "",
				originalEstimate: orignalEstmt,
				priority: "",
				remark: null,
				scrumTeam: null,
				skills: null,
				status: "Open",
				summary: "",
				version: null
			});
			// model.setProperty("/items", currentRows);
			this.getView().getModel("DefaultItemsModel").setData(modelData);
		},
		deleteDefaultItem: function (oEvent) {
			var model = this.getView().getModel("DefaultItemsModel");
			var modelData = model.getProperty("/items");
			var currentRowsIntex = oEvent.getSource().oParent.oBindingContexts.DefaultItemsModel.sPath.split("/")[2];
			modelData.splice(currentRowsIntex, 1);
			model.setProperty("/items", modelData);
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
		// Opening Dialog for changing the sprint
		changeSprint: async function () {
			const data = await APIHelper.fetchSprints(userTeam.teamName);
			this.setSprintModel(data.value);
			let oView = this.getView();
			if (!this.byId("sprintUpdate")) {
				// load asynchronous XML fragment
				Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.ValidateSprint",
					controller: this
				}).then(function (oDialog) {
					oView.addDependent(oDialog);
					oView.byId("selectSprint").setVisible(true);
					oView.byId("goToActiveSprint").setVisible(true);
					oView.byId("comboTaktDate").setVisible(false);
					oView.byId("newSprintName").setVisible(false);
					oView.byId("SprintSave").setEnabled(true);
					// oView.byId("goToActiveSprint").setVisible(true);
					oView.byId("goToDraftSprint").setVisible(true);
					oView.byId("DraftSprintCheckText").setVisible(false);
					oView.byId("isDraftSprint").setVisible(false);
					oDialog.open();
				});

			} else {
				this.byId('sprintUpdate').open();
				this.getView().setBusy(true);
				this.getView().byId("selectSprint").setVisible(true);
				this.getView().byId("goToActiveSprint").setVisible(true);
				this.getView().byId("comboTaktDate").setVisible(false);
				this.getView().byId("newSprintName").setVisible(false);
				// this.getView().byId("goToActiveSprint").setVisible(true);
				this.getView().byId("goToDraftSprint").setVisible(true);
				this.getView().byId("DraftSprintCheckText").setVisible(false);
				this.getView().byId("isDraftSprint").setVisible(false);
				this.getView().byId("SprintSave").setEnabled(true);
			}
		},
		// To create New Sprint
		createSprint: async function () {
			// this.getView().setBusy(true);
			let oView = this.getView();
			if (!this.byId("sprintUpdate")) {
				// load asynchronous XML fragment
				await Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.ValidateSprint",
					controller: this
				}).then(function (oDialog) {
					oView.addDependent(oDialog);
					oDialog.open();
				});

			} else {
				this.byId('sprintUpdate').open();
			}
			this.getView().byId("selectSprint").setVisible(false);
			this.getView().byId("goToActiveSprint").setVisible(false);
			this.getView().byId("goToDraftSprint").setVisible(false);
			this.getView().byId("DraftSprintCheckText").setVisible(true);
			this.getView().byId("isDraftSprint").setVisible(true);
			this.getView().byId("comboTaktDate").setVisible(true);
			this.getView().byId("newSprintName").setVisible(true);
			this.getView().byId("SprintSave").setEnabled(false);

		},
		onPressNotify: async function (oEvent) {
			// this.getView().setBusy(true);
			var oButton = oEvent.getSource(),
				oView = this.getView();
			if (!this.byId('emailNotify')) {
				// load asynchronous XML fragment
				Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.emailNotification",
					controller: this
				}).then(function (oDialog) {
					oView.addDependent(oDialog);
					// return oDialog;
					oDialog.open();
				});
			} else {
				this.byId('emailNotify').open();
			}
		},
		onPressViewShortcuts: function () {
			MessageBox.information("Use \n alt + c for Clone items \n ctrl + k for clone items by Key \n ctrl + f for Item Search");
		},
		onPressplanningTemplate: async function (oEvent) {
			// this.getView().setBusy(true);
			var oButton = oEvent.getSource(),
				oView = this.getView();
			if (!this.byId('planningTemplate')) {
				// load asynchronous XML fragment
				Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.planningTemplate",
					controller: this
				}).then(function (oDialog) {
					oView.addDependent(oDialog);
					// return oDialog;
					oDialog.open();
				});
			} else {
				this.byId('planningTemplate').open();
			}
		},
		closeTemplateDialog: function () {
			this.byId('planningTemplate').close();
			this.getView().setBusy(false);

		},
		closeNotifyDialog: function () {
			this.byId('emailNotify').close();
			this.getView().setBusy(false);

		},
		sendNotifyMail: async function () {
			var userId = this.getView().byId("selectNotifyUser").getSelectedKeys();
			if (userId.indexOf("All") == 0) {
				userId.shift();
			}
			var typeOfMail = this.getView().byId("mailType").getSelectedKey();
			var Note = this.getView().byId("additionalNote").getValue();
			this.getView().byId("mailType").setValueState("None");
			this.getView().byId("selectNotifyUser").setValueState("None");
			if (typeOfMail == "") {
				this.getView().byId("mailType").setValueState("Error");
				MessageToast.show("Missing Values found");
				return;
			}
			if (typeOfMail == "Individual Notification") {
				if (userId.length == 0) {
					this.getView().byId("selectNotifyUser").setValueState("Error");
					MessageToast.show("No Users Selected");
					return;
				}
			}
			var data = JSON.parse(JSON.stringify(this.getView().byId("EffortTable").getModel().getData().rows));
			var availCap = data[0]
			delete availCap.Efforts;
			var remCap = data[1]
			delete remCap.Efforts;
			var mailDetails = {
				customMessage: Note,
				user: userId,
				mailType: typeOfMail,
				sprintName: this.getView().byId("current_takt").getText(),
				teamName: userTeam.teamName,
				sprintTotalCapacity: availCap,
				sprintAvailableCapacity: remCap
			}
			this.byId('emailNotify').close();
			if (typeOfMail == "Individual Notification") {
				await APIHelper.sendNotificationMail(mailDetails, mailDetails.teamName).then(() => {
					MessageToast.show("Mail Sent");
				});
			} else {
				await APIHelper.sendSprintStatusReport(mailDetails.teamName).then(() => {
					MessageToast.show("Mail Sent");
				});
			}
		},
		setSprintEnable: async function (state) {
			var columns = this.getView().byId("Availability").getColumns();
			for (const i in columns) {
				// not disabling the item names
				if (i != 0 && i != columns.length - 5) {
					try {
						columns[i].setTemplate(columns[i].getTemplate().setEditable(state));
					} catch (error) {
						try {
							columns[i].setTemplate(columns[i].getTemplate().getItems()[1].setEnabled(state))
							for (const item of columns[i].getTemplate().getItems()) {
								columns[i].setTemplate(item.setEnabled(state))
							}
						} catch (error1) {
							columns[i].setTemplate(columns[i].getTemplate().setBlocked(state));
						}
					}
				}
			}
			this.getView().byId("cloneItemButtonId").setEnabled(state);
			this.getView().byId("newItemButtonId").setEnabled(state);
			// this.getView().byId("jiraSyncid").setEnabled(state);
			this.getView().byId("save1").setEnabled(state);
		},
		onPressActiveSprint: async function () {
			this.closeSprintDialog();
			await APIHelper.fetchCompleteDetails(activeSprint, userTeam.teamName).then((data) => {
				let workingDays = this.getBusinessDateCount(new Date(data["startDate"]), new Date(data["endDate"])) + 1;
				this.getView().byId("workingDays").setText(workingDays);
				let strt_Date = new Date(data["startDate"]);
				let end_Date = new Date(data["endDate"]);
				data.companyHolidays.forEach(holiday => {
					if (holiday.startDate >= new Date(strt_Date.getFullYear(), strt_Date.getMonth(), strt_Date.getDate()) && holiday.startDate <=
						new Date(end_Date.getFullYear(), end_Date.getMonth(), end_Date.getDate())) {
						workingDays -= 1;
					}
				});
				data["workingDays"] = workingDays;
				var effortData = this.getView().byId("EffortTable").getModel().getData();
				effortData.rows = [];
				EffortModel.results = [];
				this.getView().byId("EffortTable").getModel().setData(effortData);
				this.setEffortModel();
				// this.getView().byId("timeCounter").setVisible(true);
				this.getView().byId("draftSprintOperations").setVisible(false);
				this.getView().byId("currentSprintId").setText("Active Sprint");
				this.setOldSprintModel(data);
			});
			// await this.setSprintEnable(true);
		},
		onPressDraftSprint: async function () {
			// var sprintName = this.getView().byId("selectSprint").getValue();
			this.getView().setBusy(true);
			this.closeSprintDialog();
			await APIHelper.fetchCompleteDetails(draftSprint, userTeam.teamName).then((data) => {
				try {
					let workingDays = this.getBusinessDateCount(new Date(data["startDate"]), new Date(data["endDate"])) + 1;
					this.getView().byId("workingDays").setText(workingDays);
					let strt_Date = new Date(data["startDate"]);
					let end_Date = new Date(data["endDate"]);
					companyHolidays.forEach(holiday => {
						if (holiday.startDate >= new Date(strt_Date.getFullYear(), strt_Date.getMonth(), strt_Date.getDate()) && holiday.startDate <=
							new Date(end_Date.getFullYear(), end_Date.getMonth(), end_Date.getDate())) {
							workingDays -= 1;
						}
					});
					data["workingDays"] = workingDays;
					var effortData = this.getView().byId("EffortTable").getModel().getData();
					effortData.rows = [];
					EffortModel.results = [];
					this.getView().byId("EffortTable").getModel().setData(effortData);
					this.setEffortModel();

					this.setOldSprintModel(data);
					// this.setSprintEnable(true);
					// this.getView().byId("jiraSyncid").setEnabled(false);
					// this.getView().byId("timeCounter").setVisible(false);


					// if (currentUserRole == "Admin") {
					this.getView().byId("draftSprintOperations").setVisible(true);
					// } else {
					// this.getView().byId("draftSprintOperations").setVisible(false);
					// }


					this.getView().byId("currentSprintId").setText("Draft Sprint");
				} catch (e) {
					MessageToast.show("No Draft Sprint Found");
				}
			});

		},
		toMakeSprintActive: function (oEvent) {
			var that = this;
			MessageBox.confirm("Are you sure want to make this draft sprint active?", {
				onClose: function (sAction) {
					if (sAction == "OK") {
						that.onconfirmMakeActiveSprintPress();
						MessageToast.show("Draft sprint is activated. Please refresh the application to reflect the latest changes.")
					}
				}
			});
		},
		onconfirmMakeActiveSprintPress: async function () {
			var sprintDetails = {}
			await APIHelper.getSprintStatus(sprintDetails, userTeam.teamName).then((data) => {
				sprintDetails = data.filter((t) => t.teamName == userTeam.teamName)[0];
				sprintDetails.lastSprint = sprintDetails.currentSprint;
				sprintDetails.currentSprint = draftSprint;
				// sprintDetails.lastSprint = activeSprint;
				sprintDetails.draftSprint = null;
				APIHelper.saveSprintStatus(sprintDetails, userTeam.teamName).then((data) => {
					this.onPressDraftSprint();
					draftSprint = null;
					this.getView().byId("currentSprintId").setText("Active Sprint");
				});
			});


			// await APIHelper.saveSprintStatus(sprintDetails, userTeam.teamName).then((data) => {
			// 	this.onPressDraftSprint();
			// 	draftSprint = null;
			// });
			this.getView().byId("draftSprintOperations").setVisible(false);
			this.getView().byId("currentSprintId").setText("Active Sprint");
			this.getView().byId("timeCounter").setVisible(true);
			this.getView().byId("jiraSyncid").setEnabled(true);
		},
		// toMakeSprintActive: async function () {
		// 	var sprintDetails = {
		// 		"currentSprint": draftSprint,
		// 		"lastSprint": activeSprint,
		// 		"draftSprint": null,
		// 		"teamName": userTeam.teamName
		// 	}
		// 	await APIHelper.saveSprintStatus(sprintDetails, userTeam.teamName).then((data) => {
		// 		this.onPressDraftSprint();
		// 		draftSprint = null;
		// 	});
		// 	await this.getView().byId("draftSprintOperations").setVisible(false);
		// 	await this.getView().byId("currentSprintId").setText("Active Sprint");
		// 	await this.getView().byId("timeCounter").setVisible(true);
		// 	await this.getView().byId("jiraSyncid").setEnabled(true);

		// },

		deleteDraftSprint: function (oEvent) {
			var that = this;
			MessageBox.confirm("Are you sure want to delete this draft sprint?", {
				onClose: function (sAction) {
					if (sAction == "OK") {
						that.onconfirmDeleteDraftSprintPress();
					}
				}
			});
		},
		onconfirmDeleteDraftSprintPress: async function () {
			var sprintDetails = {
				"currentSprint": activeSprint,
				"lastSprint": activeSprint,
				"draftSprint": null,
				"teamName": userTeam.teamName
			}
			await APIHelper.deleteSprintDetails(draftSprint, userTeam.teamName);
			await APIHelper.saveSprintStatus(sprintDetails, userTeam.teamName).then((data) => {
				this.onPressActiveSprint();
				draftSprint = null;
			});
			this.getView().byId("draftSprintOperations").setVisible(false);
			this.getView().byId("currentSprintId").setText("Active Sprint");
		},
		// deleteDraftSprint: async function () {
		// 	var sprintDetails = {
		// 		"currentSprint": activeSprint,
		// 		"lastSprint": activeSprint,
		// 		"draftSprint": null,
		// 		"teamName": userTeam.teamName
		// 	}
		// 	await APIHelper.deleteSprintDetails(draftSprint, userTeam.teamName);
		// 	await APIHelper.saveSprintStatus(sprintDetails, userTeam.teamName).then((data) => {
		// 		this.onPressActiveSprint();
		// 		draftSprint = null;
		// 	});
		// 	this.getView().byId("draftSprintOperations").setVisible(false);
		// 	this.getView().byId("currentSprintId").setText("Active Sprint");
		// },

		fetchSprint: async function () {
			await this.fetchSpillOverItems();
			// Fetching some old sprint
			this.getView().setBusy(true);
			if (this.getView().byId("selectSprint").getVisible()) {
				var sprintName = this.getView().byId("selectSprint").getValue();
				this.closeSprintDialog();
				await APIHelper.fetchCompleteDetails(sprintName, userTeam.teamName).then((data) => {
					let workingDays = this.getBusinessDateCount(new Date(data["startDate"]), new Date(data["endDate"])) + 1;
					this.getView().byId("workingDays").setText(workingDays);
					let strt_Date = new Date(data["startDate"]);
					let end_Date = new Date(data["endDate"]);
					companyHolidays.forEach(holiday => {
						if (holiday.startDate >= new Date(strt_Date.getFullYear(), strt_Date.getMonth(), strt_Date.getDate()) && holiday.startDate <=
							new Date(end_Date.getFullYear(), end_Date.getMonth(), end_Date.getDate())) {
							workingDays -= 1;
						}
					});
					data["workingDays"] = workingDays;
					var effortData = this.getView().byId("EffortTable").getModel().getData();
					effortData.rows = [];
					EffortModel.results = [];
					this.getView().byId("EffortTable").getModel().setData(effortData);
					this.setEffortModel();

					this.setOldSprintModel(data);
				});
				// await this.setSprintEnable(false);
			}
			// Creating New Sprint
			else {
				await this.fetchSpillOverItems();
				let startDate = this.getView().byId("selectedDateFrom").getText();
				let endDate = this.getView().byId("selectedDateTo").getText();
				let sprint = this.getView().byId("newSprintName").getValue();
				let isDraft = this.getView().byId("isDraftSprint").getState()
				if (sprint == "") {
					MessageToast.show("Please Provide Sprint Name");
					this.getView().byId("newSprintName").setValueState("Warning");
					return;
				}
				this.getView().byId("newSprintName").setValueState("None");
				this.byId('sprintUpdate').close();
				// Creating New sprint and adding default items into that.
				await APIHelper.createNewSprint(sprint, startDate, endDate, userTeam.teamName, isDraft).then((data) => {
					if (isDraft) {
						// if (currentUserRole == "Admin") {
						this.getView().byId("draftSprintOperations").setVisible(true);
						// } else {
						// this.getView().byId("draftSprintOperations").setVisible(false);
						// }
					}
					this.getView().byId("currentSprintId").setText("Draft Sprint");
					this.getView().byId("timeCounter").setVisible(false);

					var items = JSON.parse(JSON.stringify(this.getView().getModel("DefaultItemsModel").getData())).items;
					for (const i of items) {
						i.key = "New";
						i.summary = i.summary + " - " + sprint;
						try {
							data.epics.filter((epic) => i.epicName == epic.epicName)[0].jiraItem.push(i)
						} catch (error) {
							if (i.epicName) {
								data.epics.push({
									epicName: i.epicName,
									jiraItem: [i]
								})
							} else {
								data.epics.filter((a) => a.epicName == "No Epic")[0].jiraItem.push(i)
								// push({epicName:i.epicName,jiraItem:[i]})
							}
						}
					}
					//Data from spillOverItems
					var spillOverItems = JSON.parse(JSON.stringify(this.getView().getModel("SpillOverItemModel").getData())).items;
					var spillOverItemsOriginalObject = this.getView().getModel("SpillOverItemModel").getData().items;
					for (const i in spillOverItems) {
						if (spillOverItems[i].isCloned == false) {
							// if (spillOverItems[i].spillOverType == "Clone Item to  next sprint") {
							spillOverItems[i].key = "New";
							// }
							spillOverItems[i].isSpillOver = false;
							for (const es of Object.keys(spillOverItems[i].originalEstimate)) {
								spillOverItems[i].originalEstimate[es] = null;
								spillOverItems[i].assignee[es] = false;
							}
							try {
								data.epics.filter((epic) => spillOverItems[i].epicName == epic.epicName)[0].jiraItem.push(spillOverItems[i])
							} catch (error) {
								if (spillOverItems[i].epicName) {
									data.epics.push({
										epicName: spillOverItems[i].epicName,
										jiraItem: [spillOverItems[i]]
									})
								} else {
									data.epics.filter((a) => a.epicName == "No Epic")[0].jiraItem.push(spillOverItems[i])
									// push({epicName:i.epicName,jiraItem:[i]})
								}
							}
							spillOverItemsOriginalObject[i].isCloned = true;
						}
					}

					let workingDays = this.getBusinessDateCount(new Date(data["startDate"]), new Date(data["endDate"])) + 1;
					this.getView().byId("workingDays").setText(workingDays);
					let strt_Date = new Date(data["startDate"]);
					let end_Date = new Date(data["endDate"]);
					companyHolidays.forEach(holiday => {
						if (holiday.startDate >= new Date(strt_Date.getFullYear(), strt_Date.getMonth(), strt_Date.getDate()) && holiday.startDate <=
							new Date(end_Date.getFullYear(), end_Date.getMonth(), end_Date.getDate())) {
							workingDays -= 1;
						}
					});
					data["workingDays"] = workingDays;
					var effortData = this.getView().byId("EffortTable").getModel().getData();
					// Object.keys(effortData.rows[0]).forEach(user => {
					// 	effortData.rows[0][user] = workingDays * 8;
					// 	effortData.rows[1][user] = workingDays * 8;
					// });
					effortData.rows = [];
					EffortModel.results = [];
					this.getView().byId("EffortTable").getModel().setData(effortData);
					this.setEffortModel();
					// BaseEffortWithoutLeave.results = JSON.parse(JSON.stringify(effortData)).rows;
					this.setOldSprintModel(data);
				}, (error) => {
					MessageToast.show("Active Sprint Exist. Please Close that sprint and then jira Sync")
					var t = this.byId("selectedDateFrom"),
						a = this.byId("selectedDateTo");
					let currentSprint = this.getView().getModel("PlanningModel").getData();
					t.setText(this.oFormatYyyymmdd.format(new Date(currentSprint.startDate)));
					a.setText(this.oFormatYyyymmdd.format(new Date(currentSprint.endDate)));
					this.getView().setBusy(false);
					return;
				});
				await APIHelper.fetchLastSprintItems.bind(this)(userTeam.teamName).then((data) => {
					APIHelper.fetchCompleteDetails(data.lastSprint, userTeam.teamName).then((lastSprintData) => {
						this.setCloneSprintModel(lastSprintData);
					});
				});
				await APIHelper.getJiraSyncLogs.bind(this)(userTeam.teamName).then((data) => {
					this.setJiraSyncLogsModel(data);
				});
				// await this.setSprintEnable(true);
				var spillOverItems = this.getView().getModel("SpillOverItemModel").getData().items;
				for (const i of spillOverItems) {
					if (i.spillOverType == "Clone Item to  next sprint" && i.isCloned == false) {
						i.isCloned = true;
					}
				}
				await APIHelper.saveSpillOverItems(spillOverItems, userTeam.teamName);
			}
			this.setAvailableEfforts();
			this.onExpandFirstLevel();
			this.getView().setBusy(false);

		},

		closeSprintDialog: function () {
			this.byId('sprintUpdate').close();
			this.getView().setBusy(false);

		},
		setEffortStatus: function () {
			let EffortModel = this.getView().byId("EffortTable").getModel();

		},
		onItemSearch: function (oEvent) {
			// var aContexts = oEvent.getParameter("selectedContexts");
			if (!this.oItemSearchDialog) {
				this.oItemSearchDialog = new Dialog({
					type: DialogType.Message,
					title: "Search Item: ",
					content: [
						new sap.m.Input("itemSearchValue", {
							width: "100%",
							placeholder: "Please provide the Jira item name",
							value: ""
						})
					],
					beginButton: new Button("searchItemId", {
						type: ButtonType.Emphasized,
						text: "Search",
						press: async function () {
							// await this.fetchJiraItemWithKey()
							var searchQuery = sap.ui.getCore().byId("itemSearchValue").getValue();
							var oBinding = this.getView().byId("Availability").getBinding();
							var oFilter1 = new Filter("summary", FilterOperator.Contains, searchQuery);
							oBinding.filter([oFilter1]);
							this.oItemSearchDialog.close();
							sap.ui.getCore().byId("itemSearchValue").setValue("");
						}.bind(this)
					}),
					endButton: new Button({
						text: "Cancel",
						press: function () {
							this.oItemSearchDialog.close();
						}.bind(this)
					})
				});
			} else { }

			this.oItemSearchDialog.open();
			sap.ui.getCore().byId("itemSearchValue").onsapenter = ((oEvent) => {
				var searchQuery = sap.ui.getCore().byId("itemSearchValue").getValue();
				var oBinding = this.getView().byId("Availability").getBinding();
				var oFilter1 = new Filter("summary", FilterOperator.Contains, searchQuery);
				oBinding.filter([oFilter1]);
				this.oItemSearchDialog.close();
				sap.ui.getCore().byId("itemSearchValue").setValue("");
			});

		},
		onClonebyKeyConfirm: function (oEvent) {
			// var aContexts = oEvent.getParameter("selectedContexts");
			if (!this.oKeyConfirmDialog) {
				this.oKeyConfirmDialog = new Dialog({
					type: DialogType.Message,
					title: "Item Key: ",
					content: [
						new sap.m.Input("confirmation", {
							width: "100%",
							placeholder: "Please Provide the Jira Item Key. (e.g DTAPPSFIN2-1234)",
							value: ""
						}),
						new sap.m.Input("summaryConfirmation", {
							width: "100%",
							placeholder: "Summary",
							value: "",
							visible: false
						}),
						new sap.m.ComboBox("epicConfirmation", {
							items: {
								path: "EpicModel>/Details",
								template: new sap.ui.core.ListItem({
									key: "{EpicModel>epicId}",
									text: "{EpicModel>epicName}"
								})
							},
							visible: false
						})
					],
					beginButton: new Button("cloneByKeyConfirmation", {
						type: ButtonType.Emphasized,
						text: "Clone",
						press: async function () {
							// await this.fetchJiraItemWithKey()
							var itemKey = sap.ui.getCore().byId("confirmation").getValue();
							if (itemKey.match(/([A-Z1-9])-([0-9]+)$/)) {
								if (sap.ui.getCore().byId("cloneByKeyConfirmation").getText() == "Clone") {
									var sprintName = this.getView().byId("current_takt").getText();
									var details = this.getView().getModel("EpicModel").getData().Details;
									await APIHelper.fetchJiraItemWithKey.bind(this)(itemKey).then((data => {
										var item = {};
										var s = JSON.parse(data.Json);
										var epicsData = this.getView().getModel("EpicModel").getData().Details;
										sap.ui.getCore().byId("summaryConfirmation").setVisible(true);
										sap.ui.getCore().byId("epicConfirmation").setVisible(true);
										let originalEstimate = {};
										this.getView().getModel("UserModel").getData().results.forEach(person => {
											originalEstimate[person.Inumber] = null;
										});
										let assignee = {};
										this.getView().getModel("UserModel").getData().results.forEach(person => {
											assignee[person.Inumber] = false;
										});
										let dod = {};
										let dor = {};
										try {
											for (let i of s.fields.customfield_18240) {
												dod[i.id] = (i.name);
											}
										} catch (error) { }
										try {
											for (let i of s.fields.customfield_19640) {
												dor[i.id] = (i.name);
											}
										} catch { }
										item.status = s.fields.status.name;
										try {
											item = {
												"summary": s.fields.summary,
												"priority": s.fields.priority.name,
												"status": "Open",
												"sprint": sprintName,
												"component": s.fields.components[0] ? s.fields.components[0].name : null,
												"assignee": assignee,
												"key": "New",
												"version": s.fields.fixVersions[0] ? s.fields.fixVersions[0].name : null,
												"originalEstimate": originalEstimate,
												"dod": dod ? dod : {},
												"dor": dor ? dor : {},
												"label": s.fields.labels[0] ? s.fields.labels[0] : null,
												"epic": s.fields.customfield_15140 ? epicsData.filter(a => a.epicId == s.fields.customfield_15140)[0].epicName : "No Epic",
												"epicName": s.fields.customfield_15140 ? epicsData.filter(a => a.epicId == s.fields.customfield_15140)[0].epicName : "No Epic",
												"epicId": s.fields.customfield_15140 ? s.fields.customfield_15140 : null,
												"skills": "None",
												"scrumTeam": userTeam.teamName,
												"remark": s.fields.description,
												"jiralabel": s.fields.labels[0] ? s.fields.labels[0] : null
											}
										} catch (error) {
											item = {
												"summary": s.fields.summary,
												"priority": s.fields.priority.name,
												"status": "Open",
												"sprint": sprintName,
												"component": s.fields.components[0] ? s.fields.components[0].name : null,
												"assignee": assignee,
												"key": "New",
												"version": null,
												"originalEstimate": originalEstimate,
												"dod": {},
												"dor": {},
												"label": s.fields.labels[0],
												"epic": "No Epic",
												"epicName": "No Epic",
												"epicId": s.fields.customfield_15140,
												"skills": "None",
												"scrumTeam": userTeam.teamName,
												"remark": s.fields.description,
												"jiralabel": s.fields.labels[0]
											}
										}
										sap.ui.getCore().byId("summaryConfirmation").setVisible(true);
										sap.ui.getCore().byId("summaryConfirmation").setValue(s.fields.summary);
										sap.ui.getCore().byId("epicConfirmation").setVisible(true);
										sap.ui.getCore().byId("epicConfirmation").setSelectedKey(item.epicId)
										sap.ui.getCore().byId("cloneByKeyConfirmation").setText("Confirm");
										cloneByKeyItem = item;
									}))
								} else {
									cloneByKeyItem.summary = sap.ui.getCore().byId("summaryConfirmation").getValue();
									cloneByKeyItem.epicId = sap.ui.getCore().byId("epicConfirmation").getKey();
									cloneByKeyItem.epicName = sap.ui.getCore().byId("epicConfirmation").getText();
									this.saveClonedItem(cloneByKeyItem, cloneByKeyItem.epicName);
									sap.ui.getCore().byId("summaryConfirmation").setVisible(false);
									sap.ui.getCore().byId("epicConfirmation").setVisible(false);
									sap.ui.getCore().byId("cloneByKeyConfirmation").setText("Clone");
									this.oKeyConfirmDialog.close();
								}
							} else {
								MessageToast.show("Please provide valid Key");
							}
						}.bind(this)
					}),
					endButton: new Button({
						text: "Cancel",
						press: function () {
							sap.ui.getCore().byId("cloneByKeyConfirmation").setText("Clone");
							sap.ui.getCore().byId("summaryConfirmation").setVisible(false);
							this.oKeyConfirmDialog.close();
							sap.ui.getCore().byId("confirmationSummary").setValue("");
						}.bind(this)
					})
				});
			} else { }

			this.oKeyConfirmDialog.open();
		},
		onCloneConfirm: function (oEvent) {
			var aContexts = oEvent.getParameter("selectedContexts");
			var oItemTemplate = new sap.ui.core.ListItem({
				key: "{EpicModel>epicId}",
				text: "{EpicModel>epicName}"
			});
			if (!this.oConfirmDialog) {
				this.oConfirmDialog = new Dialog({
					type: DialogType.Message,
					title: "Clone issue: " + aContexts[0].getObject().key,
					content: [
						new sap.m.Text({
							text: "Summary"
						}),
						new sap.m.Input("confirmationSummary", {
							width: "100%",
							value: aContexts[0].getObject().summary,
							maxLength: 255
						})
					],
					beginButton: new Button({
						type: ButtonType.Emphasized,
						text: "Create",
						press: function () {
							var sText = sap.ui.getCore().byId("confirmationSummary").getValue();
							let itemKey = this.oConfirmDialog.getTitle().split(": ")[1];
							var item = this.getView().getModel("BacklogsModel").getData().items.filter((a) => a.key == itemKey)[0];
							if (!item) {
								MessageToast.show("Item not found. Please try again.");
								this.oConfirmDialog.close();
								return;
							}
							var oPlanningData = this.getView().getModel("PlanningModel").getData();
							// var oOriginalItem = oPlanningData.epics.filter((a) => a.epicName == item.epic)[0].jiraItem.filter((a) => a.key==item.key)[0];
							var oCloneItem = JSON.parse(JSON.stringify(item));
							oCloneItem.key = "New";
							oCloneItem.summary = sText;
							this.cloneExistingItem(oCloneItem, item.epicName == null ? "No Epic" : item.epicName);

							// for (const u of Object.keys(oCloneItem.originalEstimate)) {
							//   oCloneItem[u] = oCloneItem.originalEstimate[u];// / 3600;
							// }

							// oCloneItem.assignee = null;
							// oCloneItem.originalEstimate = null;

							// for (const dd of Object.keys(oCloneItem.dod)) {
							//   oCloneItem["dod" + dd] = oCloneItem.dod[dd];
							// }
							// for (const dr of Object.keys(oCloneItem.dor)) {
							//   oCloneItem["dor" + dr] = oCloneItem.dor[dr];
							// }
							// delete oCloneItem.dod;
							// delete oCloneItem.dor;

							// oPlanningData.epics.filter((a) => a.epicName == item.epic)[0].jiraItem.push(oCloneItem);
							// this.getView().getModel("PlanningModel").setData(oPlanningData);
							// this.setAvailableEfforts();
							MessageToast.show("Item Cloned: " + sText);
							sap.ui.getCore().byId("confirmationSummary").setValue("");
							this.oConfirmDialog.close();
						}.bind(this)
					}),
					endButton: new Button({
						text: "Cancel",
						press: function () {
							this.oConfirmDialog.close();
							sap.ui.getCore().byId("confirmationSummary").setValue("");
						}.bind(this)
					})
				});
			} else {
				sap.ui.getCore().byId("confirmationSummary").setValue(aContexts[0].getObject().summary);
				this.oConfirmDialog.setTitle("Clone issue: " + aContexts[0].getObject().key);
			}

			this.oConfirmDialog.open();
		},
		onDialogClose: function (oEvent) {
			// let aContext = oEvent.getParameter("selectedContexts");
		},
		_handleSingleAppointment: function (oAppointment) {
			let oView = this.getView();
			let oDetailsPopover = this.byId('detailsPopover');
			if (oAppointment === undefined) {
				return;
			}
			if (!this.byId('detailsPopover')) {
				// load asynchronous XML fragment
				Fragment.load({
					id: oView.getId(),
					name: "Capacity-Planning.Capacity_Planning_App.fragments.Details",
					controller: this
				}).then(function (oDialog) {
					// connect dialog to the root view of this component (models, lifecycle)
					oView.addDependent(oDialog);
					oDetailsPopover.setBindingContext(oAppointment.getBindingContext());
					oDialog.openBy(oAppointment);
				});

			} else {
				oDetailsPopover.setBindingContext(oAppointment.getBindingContext());
				oDetailsPopover.openBy(oAppointment);
			}

		},
		handleAppointmentSelect: function (oEvent) {
			var oAppointment = oEvent.getParameter("appointment");

			if (oAppointment) {
				this._handleSingleAppointment(oAppointment);
			} else {
				this._handleGroupAppointments(oEvent);
			}
		},
		singleItemJiraSync: function () {
			APIHelper.jiraSyncOne.bind(this)();
		},

		jiraSyncConfirmation: function () {
			MessageBox.confirm("Do you want to sync all the items with Jira?.", {
				actions: [MessageToast.show("Confirm jira Sync Pressed"),
				sap.m.MessageBox.Action.CANCEL
				],
				onClose: function (sAction) {
					MessageToast.show("Action selected: " + sAction);
				}
			});
		},
		closeBulkItems: async function () {
			if (!this.oBulkCloseItemsConfirmDialog) {
				this.oBulkCloseItemsConfirmDialog = new Dialog({
					type: DialogType.Message,
					title: "Confirm",
					content: new sap.m.Text({
						text: "Do you want to start the Mass Closure in background?"
					}),
					beginButton: new Button({
						type: ButtonType.Emphasized,
						text: "Confirm",
						press: function () {
							this.massClosureConfirmation();
							this.oBulkCloseItemsConfirmDialog.close();
						}.bind(this)
					}),
					endButton: new Button({
						text: "Cancel",
						press: function () {
							this.oBulkCloseItemsConfirmDialog.close();
						}.bind(this)
					})
				});
			}

			this.oBulkCloseItemsConfirmDialog.open();
		},
		// Triggering and checking weather all the items are closed or not
		massClosureConfirmation: async function () {
			await APIHelper.onPressMassClosure.bind(this)(activeSprint, userTeam.teamName).then(response => {
				this.getView().byId("BulkCloserStatusCheckId").setVisible(true);
				this.getView().byId("BulkCloserStatusCheckId").setEnabled(true);
			}).catch(e => {
				MessageToast.show("Jira Bulk closure completed with few errors. Please check Jira.");
			});
			await APIHelper.chekcingMassClosureProcess(activeSprint, userTeam.teamName);
		},

		// Providing % of how many items are closed
		massClosureProgressStatus: async function () {
			await APIHelper.chekcingMassClosureProgres.bind(this)(activeSprint, userTeam.teamName).then((response) => {
				if (response == "Completed") {
					this.getView().byId("BulkCloserStatusCheckId").setEnabled(false);
				}
			}).catch(e => {
				MessageToast.show(e);
			});
		},

		jiraSync: function () {
			if (!this.oJiraSyncConfirmDialog) {
				this.oJiraSyncConfirmDialog = new Dialog({
					type: DialogType.Message,
					title: "Confirm",
					content: new sap.m.Text({
						text: "Do you want to start Jira Sync in background?"
					}),
					beginButton: new Button({
						type: ButtonType.Emphasized,
						text: "Confirm",
						press: function () {
							this.jiraSyncConfirmation();
							this.oJiraSyncConfirmDialog.close();
						}.bind(this)
					}),
					endButton: new Button({
						text: "Cancel",
						press: function () {
							this.oJiraSyncConfirmDialog.close();
						}.bind(this)
					})
				});
			}

			this.oJiraSyncConfirmDialog.open();
		},

		jiraSyncConfirmation: async function () {

			var Data = JSON.parse(JSON.stringify(this.getView().getModel("PlanningModel").getData()));

			for (const item of Data.epics) {
				for (const j of item.jiraItem) {
					j.key = "New"
					j.originalEstimate = {};
					j.assignee = {};
					j.isAssigned = false;
					this.getView().getModel("UserModel").getData().results.forEach(person => {
						if (j[person.Inumber] != null) {
							j.isAssigned = true;
						}
						j.originalEstimate[person.Inumber] = j[person.Inumber] ? +j[person.Inumber] : null;
					});
					this.getView().getModel("UserModel").getData().results.forEach(person => {
						j.assignee[person.Inumber] = j[person.Inumber] ? true : false;
					});
					let dods = {};
					let dors = {};
					Object.keys(j).forEach(key => {
						if (key.startsWith("dod")) {
							dods[key.split("dod")[1]] = j[key];
						}
						if (key.startsWith("dor")) {
							dors[key.split("dor")[1]] = j[key];
						}
					});
					j.dod = dods;
					j.dor = dors;
				}
			}
			for (let epic of Data.epics) {
				for (let key = 0; key < epic.jiraItem.length; key++) {
					if (!epic.jiraItem[key].isAssigned) {
						epic.jiraItem.splice(key, 1);
						key -= 1;
					}
				}
			}
			this.getView().setBusy(true);
			await APIHelper.syncWithJira.bind(this)(Data, userTeam.teamName);
			await APIHelper.syncJiraStatusCheck.bind(this)(userTeam.teamName);
			MessageBox.information("Jira Synced finished in background. Please check your jira and refresh the app to see the update.")
			this.getView().setBusy(false);
		},
		handleIntervalSelect: function (oEvent) {
			var strt_dt = oEvent.getParameter("row").oParent.getStartDate();
			if (oEvent.getParameter("startDate").getDay() == 6 || oEvent.getParameter("startDate").getDay() == 0) {
				MessageToast.show("Weekend Holiday Creation Not allowed");
				return;
			}
			var oPC = oEvent.getSource(),
				oStartDate = oEvent.getParameter("startDate"),
				oEndDate = oEvent.getParameter("endDate"),
				oRow = oEvent.getParameter("row"),
				oModel = this.getView().getModel(),
				oData = oModel.getData(),
				multipleHoliday = false,
				iIndex = -1,
				oAppointment = {
					employeeId: null,
					employeeName: null,
					startDate: oStartDate,
					endDate: oEndDate,
					remark: "On Leave",
					type: "Type01"
				},
				aSelectedRows,
				i;
			oRow.getAppointments().forEach(appointment => {
				if (appointment.getStartDate().getTime() == oStartDate.getTime()) {
					multipleHoliday = true;
				}
			});

			if (multipleHoliday) {
				MessageToast.show("Multiple Holidays not allowed");
				return;
			}
			if (oRow) {
				iIndex = oPC.indexOfRow(oRow);
				oAppointment.employeeId = oData.results[iIndex].Inumber;
				oAppointment.employeeName = oData.results[iIndex].name;
				oAppointment.remark = oData.results[iIndex].name + " on Leave";
				// oData.results[iIndex].appointments.push(oAppointment);
			} else {
				aSelectedRows = oPC.getSelectedRows();
				for (i = 0; i < aSelectedRows.length; i++) {
					iIndex = oPC.indexOfRow(aSelectedRows[i]);
					oData.people[iIndex].appointments.push(oAppointment);
				}
			}
			// oModel.setData(oData);
			// oData.results.filter((a) => a.Inumber==oAppointment.employeeId)[0].appointments.push(oAppointment);
			// this.getView().getModel().setData(oData);
			oAppointment.sprintDetails_ID = BaseModel.ID;
			oAppointment.startDate = oStartDate.toISOString().split("T")[0];
			oAppointment.endDate = oEndDate.toISOString().split("T")[0];
			APIHelper.saveEmployeeLeave(oAppointment).then((data) => {
				if (data && data.ID) {
					var planningData = this.getView().getModel("PlanningModel").getData();
					if (!Array.isArray(planningData.employeeLeavesDetails)) {
						planningData.employeeLeavesDetails = [];
					}
					planningData.employeeLeavesDetails.push(data);
					this.getView().getModel("PlanningModel").setData(planningData);
				}
				oAppointment = data || oAppointment;
				this.setCalendarAvailability(oAppointment, BaseModel.startDate);
				this.getView().byId("PC1").setStartDate(strt_dt);
			});
			oEvent.getParameter("row").oParent.setStartDate(strt_dt);
		},
		handleDeleteAppointment: async function (oEvent) {
			this.byId('detailsPopover').close();
			var oLeaveObj = oEvent.getSource().getBindingContext().getObject();
			var id = oLeaveObj.ID || oLeaveObj.id;
			if (id) {
				APIHelper.deleteLeaveAppointment(id);
				// Also remove from PlanningModel so it won't be re-synced on next save
				var planningData = this.getView().getModel("PlanningModel").getData();
				if (Array.isArray(planningData.employeeLeavesDetails)) {
					planningData.employeeLeavesDetails = planningData.employeeLeavesDetails.filter(
						l => l.ID !== id && l.id !== id
					);
					this.getView().getModel("PlanningModel").setData(planningData);
				}
			}
			var oData = oEvent.getSource().getModel().getData();
			let sPath = oEvent.getSource().getBindingContext().sPath.split("/");
			let sprintStartDate = new Date(BaseModel.startDate);
			let sprintEndDate = new Date(BaseModel.endDate);
			sprintStartDate.setHours(0, 0, 0, 0);
			sprintEndDate.setHours(0, 0, 0, 0);
			var oLeave = oData.results[+sPath[2]].appointments[+sPath[4]];
			var row = this.getView().byId("EffortTable").getModel().getData().rows;
			var col = this.getView().byId("EffortTable").getModel().getData().columns;

			if (sprintStartDate <= oLeave.startDate && sprintEndDate >= oLeave.endDate) {
				let unavailability;
				if (planningByhours) {
					unavailability = 8;
				} else {
					unavailability = 1;
				}
				for (let i = 0; i < UserModel.results.length; i++) {
					if (oLeave.employeeId == UserModel.results[i].Inumber) {
						UserModel.results[i].TotalEffort += unavailability;
					}
				}
				row[0][oLeave.employeeId] += unavailability;
				row[1][oLeave.employeeId] += unavailability;
			}
			oData.results[+sPath[2]].appointments.splice(+sPath[4], 1);
			oEvent.getSource().getModel().setData(oData);
			var oEffortModel = new sap.ui.model.json.JSONModel({
				rows: row,
				columns: col
			});
			BaseEffortWithoutLeave = JSON.parse(JSON.stringify(EffortModel)); // Making a copy in baseEffortWithoutLeave
			let oEffortTable = this.getView().byId("EffortTable");
			oEffortTable.setModel(oEffortModel);
			this.setAvailableEfforts();

		},
		createColumnConfig: function () {
			return [{
				label: 'User ID',
				property: 'Inumber',
				type: EdmType.Number,
				scale: 0
			}, {
				label: 'Firstname',
				property: 'name',
				width: '25'
			}, {
				label: 'Effort',
				property: 'TotalEffort',
				width: '25'
			}];
		},

		// onExport: function() {
		// 	var aCols, aProducts, oSettings, oSheet;

		// 	aCols = this.createColumnConfig();
		// 	aProducts = this.getView().getModel().getProperty('/').results;

		// 	oSettings = {
		// 		workbook: { columns: aCols },
		// 		dataSource: aProducts
		// 	};

		// 	oSheet = new Spreadsheet(oSettings);
		// 	oSheet.build()
		// 		.then( function() {
		// 			MessageToast.show('Spreadsheet export has finished');
		// 		})
		// 		.finally(oSheet.destroy);
		// },

		onSelctingNotifyUser: function (oEvent) {

			var changedItem = oEvent.getParameter("changedItem");
			var isSelected = oEvent.getParameter("selected");
			var state = "Selected";

			if (!isSelected) {
				state = "Deselected"
			}

			//Check if "Selected All is selected
			if (changedItem.mProperties.key == "All") {
				var oName, res;

				//If it is Selected
				if (state == "Selected") {

					var oItems = oEvent.oSource.mAggregations.items;
					for (var i = 0; i < oItems.length; i++) {
						if (i == 0) {
							oName = oItems[i].mProperties.key;
						} else {
							oName = oName + ',' + oItems[i].mProperties.key;
						} //If i == 0									
					} //End of For Loop

					res = oName.split(",");
					oEvent.oSource.setSelectedKeys(res);

				} else {
					res = null;
					oEvent.oSource.setSelectedKeys(res);
				}
			}
		},
		updateLiveStatus: async function () {
			this.getView().setBusy(true);
			let PlanningData = this.getView().getModel("PlanningModel").getData();
			for (let key = 0; key < PlanningData.epics.length; key++) {
				await PlanningData.epics[key].jiraItem.forEach(item => {
					this.fetchCurrentItemStatus(item.key).then((data) => {
						var s = JSON.parse(data.Json);
						item.status = s.fields.status.name;
					});
					this.getView().getModel("PlanningModel").setData(PlanningData);

				});
			}
			this.getView().getModel("PlanningModel").setData(PlanningData);
			this.getView().setBusy(false);
		},

		onPressStatus: function (e) {
			var t = this;
			var a = e.getSource();
			// if (a.getBindingInfo("visible") !== undefined) {
			// 	this.statusPath = a.getBindingInfo("visible").binding.getContext().sPath
			// } else {
			// 	this.statusPath = a.oPropagatedProperties.oBindingContexts.vrModel.sPath
			// }
			// var model = this.getView().getModel("PlanningModel");
			// var modelData = model.getProperty("/epics");
			this.sIssueID = e.getSource().getParent().oParent.oBindingContexts.PlanningModel.getObject().key;
			this.backlogSummary = e.getSource().getParent().oParent.oBindingContexts.PlanningModel.getObject().summary;
			this.currentChangeStatusItem = e.getSource().getParent().oParent.oBindingContexts.PlanningModel.getObject();
			// this.sIssueID = this.getView().getModel("vrModel").getProperty(this.statusPath).backlogkey;
			this.oPage = this.byId("page");
			// this.oPage.setBusy(true);
			this.onLoadStatusButtons(a, e)
		},
		onLoadStatusButtons: function (e, event) {
			var a = this;
			for (var s = 0; s < this.getView().byId("actionSheetstatus").getAggregation("buttons").length; s++) {
				this.getView().byId("actionSheetstatus").getAggregation("buttons")[s].setVisible(false)
			}
			var i = this.sIssueID;
			// var i = e.getSource().getParent().oParent.oBindingContexts.PlanningModel.getObject().key;
			var r = jira_api_url + "/rest/api/2/issue/" + i + "/transitions?expand=transitions.fields";
			jQuery.ajax({
				type: "POST",
				url: backend_url,
				cache: false,
				dataType: "json",
				data: {
					Url: r
				},
				success: function (s) {
					var i = JSON.parse(s.Json);
					var r = new sap.ui.model.json.JSONModel();
					r.setData(i);
					a.getView().setModel(r, "StatusModel");
					a.setStatusButtonVisibility(e, event);
					a.getView().setBusy(false)
				},
				error: function (e) {
					a.getView().setBusy(false)
				}
			})
		},
		fetchCurrentItemStatus: function (e) {
			var t = this;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					crossDomain: true,
					dataType: "json",
					data: {
						Url: jira_api_url + "/rest/api/2/issue/" + e
					},
					url: backend_url,
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			}))
		},
		setStatusButtonVisibility: async function (e, event) {
			var t = this.getView().getModel("StatusModel").getData();
			var itemCurrentStatus;
			await this.fetchCurrentItemStatus(this.sIssueID).then((data) => {
				var s = JSON.parse(data.Json);
				itemCurrentStatus = s.fields.status.name;
			});
			for (var a = 0; a < this.getView().byId("actionSheetstatus").getAggregation("buttons").length; a++) {
				for (var s = 0; s < t.transitions.length; s++) {
					if (this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].getProperty("text") === t.transitions[s].name) {
						this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].setVisible(true)
					}
					if (itemCurrentStatus === "Open") {
						if (this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].getProperty("text") === "Goto Progress") {
							this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].setVisible(true)
						}
					}
					if (this.currentChangeStatusItem.status === "In Testing") {
						if (this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].getProperty("text") === "Validate") {
							this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].setVisible(true)
						}
					}
				}
			}
			this.byId("actionSheetstatus").openBy(e)
		},

		onPressStatusItem: function (e) {
			var t = this;
			var a = e.getSource().getProperty("text");
			this.status = a;
			var s = this.sIssueID;
			// this.SubTaskStatusComment = this.getView().getModel("vrModel").getProperty(this.statusPath).comment;
			var i = this.getView().getModel("StatusModel").getData();
			var r = "";
			this.getView().setBusy(true);
			// t.oBenchMarking.backLogKey = this.sIssueID;
			// t.oBenchMarking.backlogSummary = this.backlogSummary;
			for (var n = 0; n < i.transitions.length; n++) {
				if (i.transitions[n].name === a) {
					r = i.transitions[n].id
				}
			}
			if (a === "Goto Progress") {
				var l = jira_api_url + "/rest/api/2/issue/" + s;
				jQuery.ajax({
					type: "POST",
					url: backend_url,
					cache: false,
					dataType: "json",
					data: {
						Url: l
					},
					success: function (e) {
						if (JSON.parse(e.Json).fields.customfield_19640 !== undefined) {
							t.aDOR = JSON.parse(e.Json).fields.customfield_19640;
							t.confirmDOR(t.aDOR, s)
						} else {
							t.gotoProgressTransitionIdforSubtasks(s)
						}
					},
					error: function (e) {
						MessageToast.show("Error occured during DOR Fetch")
					}
				})
			} else if (a === "Validate") {
				var u = jira_api_url + "/rest/api/2/issue/" + s;
				jQuery.ajax({
					type: "POST",
					url: backend_url,
					cache: false,
					dataType: "json",
					data: {
						Url: u
					},
					success: function (e) {
						t.aDOD = JSON.parse(e.Json).fields.customfield_18240;
						t.confirmDOD(t.aDOD, s, r)
					},
					error: function (e) {
						MessageToast.show("Error occured during DOD Fetch");
						t.getView().setBusy(false);
					}
				})
			} else {
				t.UpdateStatus(s, r)
			}
		},
		confirmDOR: function (e, t, a) {
			var s = this;
			if (e !== undefined) {
				for (var i = 0; i < e.length; i++) {
					if (e[i].checked === false) {
						e[i].checked = true
					}
				}
				var r = {
					fields: {
						customfield_19640: e
					}
				};
				var n = jira_api_url + "/rest/api/2/issue/" + t;
				var l = JSON.stringify(r);
				jQuery.ajax({
					type: "POST",
					url: "http://10.236.6.63:8085/hello-jira-2.0/DispatchPutCall",
					cache: false,
					dataType: "json",
					data: {
						Url: n,
						Json: l
					},
					success: function (e) {
						MessageToast.show("DOR's updated successfully");
						s.gotoProgressTransitionId(t)
					},
					error: function (e) {
						MessageToast.show("Error occured during DOD Update")
					}
				})
			} else {
				s.gotoProgressTransitionId(t)
			}
		},
		confirmDOD: function (e, t, a) {
			var that = this;
			if (e !== undefined) {
				for (var i = 0; i < e.length; i++) {
					if (e[i].checked === false) {
						e[i].checked = true
					}
				}
				var r = {
					fields: {
						customfield_18240: e
					}
				};
				var n = jira_api_url + "/rest/api/2/issue/" + t;
				var l = JSON.stringify(r);
				jQuery.ajax({
					type: "POST",
					url: "http://10.236.6.63:8085/hello-jira-2.0/DispatchPutCall",
					cache: false,
					dataType: "json",
					data: {
						Url: n,
						Json: l
					},
					success: function (e) {
						MessageToast.show("DOD's updated successfully");
						that.gotoValidateTransitionId(t)
					},
					error: function (e) {
						MessageToast.show("Error occured during DOD Update");
						that.oPage.setBusy(false)
					}
				})
			} else {
				that.UpdateStatus(t, a)
			}
		},
		gotoProgressTransitionIdforSubtasks: function (e) {
			var t = this;
			var a = "";
			var s = jira_api_url + "/rest/api/2/issue/" + e + "/transitions?expand=transitions.fields";
			jQuery.ajax({
				type: "POST",
				url: backend_url,
				cache: false,
				dataType: "json",
				data: {
					Url: s
				},
				success: function (s) {
					var i = JSON.parse(s.Json);
					for (var r = 0; r < i.transitions.length; r++) {
						if (i.transitions[r].name === "Goto Progress") {
							a = i.transitions[r].id;
							t.UpdateStatus(e, a)
						}
					}
				},
				error: function (e) { }
			})
		},
		gotoProgressTransitionId: function (e) {
			var t = this;
			var a = "";
			var s = jira_api_url + "/rest/api/2/issue/" + e + "/transitions?expand=transitions.fields";
			jQuery.ajax({
				type: "POST",
				url: backend_url,
				cache: false,
				dataType: "json",
				data: {
					Url: s
				},
				success: function (s) {
					var i = JSON.parse(s.Json);
					for (var r = 0; r < i.transitions.length; r++) {
						if (i.transitions[r].name === "Goto Progress") {
							a = i.transitions[0].id;
							t.UpdateStatus(e, a)
						}
					}
				},
				error: function (e) { }
			})
		},
		gotoValidateTransitionId: function (e) {
			var t = this;
			var a = "";
			var s = jira_api_url + "/rest/api/2/issue/" + e + "/transitions?expand=transitions.fields";
			jQuery.ajax({
				type: "POST",
				url: backend_url,
				cache: false,
				dataType: "json",
				data: {
					Url: s
				},
				success: function (s) {
					var i = JSON.parse(s.Json);
					for (var r = 0; r < i.transitions.length; r++) {
						if (i.transitions[r].name === "Validate") {
							a = i.transitions[0].id;
							t.UpdateStatus(e, a)
						}
					}
					t.getView().setBusy(false);
				},
				error: function (e) {
					t.getView().setBusy(false);
				}
			})
		},
		UpdateStatus: function (e, t) {
			var a = this;
			this.aCurrentStatus = e;
			var s = jira_api_url + "/rest/api/2/issue/" + e + "/transitions";
			var i = '{"fields": {},"transition": {"id":' + t + "}}";
			jQuery.ajax({
				type: "POST",
				url: "/jira-proxy",
				cache: false,
				dataType: "json",
				data: {
					Url: s,
					Json: i
				},
				success: function (e) {
					MessageToast.show("Status is updated successfully");
					a.updateStatusModel(a.aCurrentStatus);
					a.getView().setBusy(false);
				},
				error: function (e) {
					MessageToast.show("Error occured during status update");
					a.getView().setBusy(false);
				}
			})
		},
		updateStatusModel: function (e) {
			var t = this;
			var a = jira_api_url + "/rest/api/2/issue/" + e;
			jQuery.ajax({
				type: "POST",
				url: backend_url,
				cache: false,
				dataType: "json",
				data: {
					Url: a
				},
				success: function (a) {
					var s = JSON.parse(a.Json);
					t.currentChangeStatusItem.status = s.fields.status.name;
					t.setAvailableEfforts();
				},
				error: function (e) { }
			})
		},

		onPressWorklogItem: function (e) {
			var t = e.getSource().getProperty("text");
			var s = this;
			var backlogKey = this.selectedWorkLogItemKey;
			var r = t + " hrs logged by user from iSprinter";
			var l = jira_api_url + "/rest/api/2/issue/" + backlogKey + "/worklog";
			var u = '{"timeSpentSeconds":"' + t * 3600 + '","comment":"' + r + '"}'; //,"started":"' + n + '"}';
			jQuery.ajax({
				type: "POST",
				url: "/jira-proxy",
				cache: false,
				dataType: "json",
				data: {
					Url: l,
					Json: u
				},
				success: function (e) {
					MessageToast.show("Effort logged successfully");
					s.getView().setBusy(false);
				},
				error: function (e) {
					MessageToast.show("Error occured during effort logging");
					s.getView().setBusy(false);
				}
			})
		},
		onLoadDor: function () {
			var dors = new sap.ui.model.json.JSONModel({
				Details: [{
					Dor: "Select All"
				}, {
					Dor: "Scope of the backlog is clear & available in Jira"
				}, {
					Dor: "Technical artefacts necessary are available and stable"
				}, {
					Dor: "Dependencies are handled"
				}, {
					Dor: "Delivery and demo expectation is clear"
				}, {
					Dor: "Knowledge to execute the backlog exists"
				}]
			});
			this.getView().setModel(dors, "DorModel");
		},

		onLoadDod: function () {
			var dods = new sap.ui.model.json.JSONModel({
				Details: [{
					Dod: "Select All"
				}, {
					Dod: "Scope of the backlog is clear & available in Jira"
				}, {
					Dod: "Technical artefacts necessary are available and stable"
				}, {
					Dod: "Dependencies are handled"
				}, {
					Dod: "Delivery and demo expectation is clear"
				}, {
					Dod: "Knowledge to execute the backlog exists"
				}, {
					Dod: "Extended Program Check"
				}, {
					Dod: "SQL trace for performance improvements"
				}, {
					Dod: "Run time analysis"
				}, {
					Dod: "Unit Testing"
				}, {
					Dod: "Peer testing"
				}, {
					Dod: "Code review"
				}, {
					Dod: "Design/CR - along with review"
				}, {
					Dod: "Test case along with review"
				}, {
					Dod: "SLIN_SEC - Security Checks"
				}, {
					Dod: "Infodev changes with review"
				}, {
					Dod: "Transports released"
				}, {
					Dod: "UI Governance - Design review"
				}, {
					Dod: "UI Governance - Implementation review"
				}, {
					Dod: "Functional Tests Completed"
				}, {
					Dod: "Test automation coverage"
				}, {
					Dod: "IAM content available & tested"
				}, {
					Dod: "Design/CR - along with review"
				}, {
					Dod: "BOM tool maintained"
				}, {
					Dod: "No open P1/P2 issues"
				}, {
					Dod: "Relevant Product standard tests done"
				}, {
					Dod: "Team Level Demo Complete on Q-system"
				}, {
					Dod: "Tested/Approved by PO"
				}, {
					Dod: "BOM tool maintained"
				}]
			});
			this.getView().setModel(dods, "DodModel");
		},
		onQuickFilter: function (oEvent) {
			var oBinding = this.getView().byId("Availability").getBinding();
			var sKey = oEvent.getSource().getSelectedKey()
			if (sKey == "All") {
				sKey = "";
			}
			var oFilter1 = new Filter("component", FilterOperator.Contains, sKey);
			oBinding.filter([oFilter1]);
		},
		onSelctingDor: function (oEvent) {

			var changedItem = oEvent.getParameter("changedItem");
			var isSelected = oEvent.getParameter("selected");
			var state = "Selected";

			if (!isSelected) {
				state = "Deselected"
			}

			//Check if "Selected All is selected
			if (changedItem.mProperties.key == "Select All") {
				var oName, res;

				//If it is Selected
				if (state == "Selected") {

					var oItems = oEvent.oSource.mAggregations.items;
					for (var i = 0; i < oItems.length; i++) {
						if (i == 0) {
							oName = oItems[i].mProperties.key;
						} else {
							oName = oName + ',' + oItems[i].mProperties.key;
						} //If i == 0									
					} //End of For Loop

					res = oName.split(",");
					oEvent.oSource.setSelectedKeys(res);

				} else {
					res = null;
					oEvent.oSource.setSelectedKeys(res);
				}
			}
		},
		onSelctingDod: function (oEvent) {

			var changedItem = oEvent.getParameter("changedItem");
			var isSelected = oEvent.getParameter("selected");
			var state = "Selected";

			if (!isSelected) {
				state = "Deselected"
			}

			//Check if "Selected All is selected
			if (changedItem.mProperties.key == "Select All") {
				var oName, res;

				//If it is Selected
				if (state == "Selected") {

					var oItems = oEvent.oSource.mAggregations.items;
					for (var i = 0; i < oItems.length; i++) {
						if (i == 0) {
							oName = oItems[i].mProperties.key;
						} else {
							oName = oName + ',' + oItems[i].mProperties.key;
						} //If i == 0									
					} //End of For Loop

					res = oName.split(",");
					oEvent.oSource.setSelectedKeys(res);

				} else {
					res = null;
					oEvent.oSource.setSelectedKeys(res);
				}
			}
		},
		_getDialog: function () {
			if (!this.dialog) {
				this.dialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.timer", this);
			}
			return this.dialog;
		},

		// for opening dialog box

		//for closing dialog box

		// onSubmit: function () {
		// 	this._getDialog().close();
		// 	clearInterval(this.interval);
		// },

		//  	onLogintest: function(){
		//  	this._getDialog().open();
		//  	var time = sap.ui.getCore().byId("timer");
		// var fiveMinutesLater = new Date();
		// var scs = fiveMinutesLater.setMinutes(fiveMinutesLater.getMinutes() + 5);
		// console.log(scs);
		// this.countdowntime = scs;
		// setInterval(this.interval);
		////  	x = setInterval(function() {

		// // });
		// },
		// interval: function(){
		// var now = new Date().getTime();
		// var cTime = this.countdowntime - now;
		// var minutes = Math.floor((cTime % (1000 * 60 * 60)) / (1000 * 60));
		// var second = Math.floor((cTime % (1000 * 60)) / 1000);
		// sap.ui.getCore().byId("timer").setValue("OTP Expires in " + minutes + ":" + second + " Minutes");

		// if (cTime < 0) {
		// clearInterval(this.interval);
		// sap.ui.getCore().byId("timer").setValue("OTP Expires in 0:0 Minutes");
		// }
		// },
		onStart: function () {
			// this._getDialog().open();
			var inputTime = this.getView().byId("inputTime").getValue();
			this.getView().byId("startTime").setEnabled(false);
			this.getView().byId("stopTime").setEnabled(true);
			this._counterPopover.then(function (oPopover) {
				oPopover.close();
			});
			var time = this.getView().byId("timer");
			var input_time = this.getView().byId("inputTime");
			// var time = sap.ui.getCore().byId("timer");
			time.setVisible(true);
			var fiveMinutesLater = new Date();
			var scs = fiveMinutesLater.setMinutes(fiveMinutesLater.getMinutes() + +inputTime);
			console.log(scs);
			var countdowntime = scs;
			this.counter(scs);

			timer = setInterval(() => {
				var now = new Date().getTime();
				var cTime = countdowntime - now;
				var hour = Math.floor((cTime % (1000 * 60 * 60 * 60)) / (1000 * 60 * 60));
				var minutes = Math.floor((cTime % (1000 * 60 * 60)) / (1000 * 60));
				var second = Math.floor((cTime % (1000 * 60)) / 1000);
				time.setText(hour + ":" + minutes + ":" + second + " Minutes");
				this.updateCookie(cTime);
				// input_time.setValue(hour + ":" + minutes + ":" + second + " Minutes");
				if (cTime > 0 && cTime < (30000 * +inputTime)) { // at half time
					time.setState("Warning");
					time.setIcon("sap-icon://alert");
				} else {
					time.setState("None");
					time.setIcon("sap-icon://present");
				}
				if (cTime < 0) {
					clearInterval(timer);
					time.setState("Error");
					this.getView().byId("startTime").setEnabled(true);
					time.setText("0:0:0 Minutes");
					input_time.setValue("00")
					var sound = new Audio(
						"data:audio/mpeg;base64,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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5BgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="
					);
					sound.play();
				}
			});
		},
		getCookie: function (cname) {
			var name = cname + "=";
			var decodedCookie = decodeURIComponent(document.cookie);
			var ca = decodedCookie.split(';');
			for (var i = 0; i < ca.length; i++) {
				var c = ca[i];
				while (c.charAt(0) == ' ') {
					c = c.substring(1);
				}
				if (c.indexOf(name) == 0) {
					return c.substring(name.length, c.length);
				}
			}
			return "";
		},
		continueTimer: function () {
			// this.getView().byId("startTime").setEnabled(false);
			// this.getView().byId("stopTime").setEnabled(true);
			var time = this.getView().byId("timer");
			var input_time = this.getView().byId("inputTime");
			// var time = sap.ui.getCore().byId("timer");
			time.setVisible(true);
			var scs = +this.getCookie("cnt") + new Date().getTime();
			console.log(scs);
			var countdowntime = scs;
			this.counter(scs);
			timer = setInterval(() => {
				var now = new Date().getTime();
				var cTime = countdowntime - now;
				var hour = Math.floor((cTime % (1000 * 60 * 60 * 60)) / (1000 * 60 * 60));
				var minutes = Math.floor((cTime % (1000 * 60 * 60)) / (1000 * 60));
				var second = Math.floor((cTime % (1000 * 60)) / 1000);
				time.setText(hour + ":" + minutes + ":" + second + " Minutes");
				this.updateCookie(cTime);
				// input_time.setValue(hour + ":" + minutes + ":" + second + " Minutes");
				if (cTime > 0 && cTime < (countdowntime - now) / 2) { // at half time
					time.setState("Warning");
					time.setIcon("sap-icon://alert");
				} else {
					time.setState("None");
					time.setIcon("sap-icon://present");
				}
				if (cTime < 0) {
					clearInterval(timer);
					time.setState("Error");
					// this.getView().byId("startTime").setEnabled(true);
					time.setText("0:0:0 Minutes");
					input_time.setValue("00")
					var sound = new Audio(
						"data:audio/mpeg;base64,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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7kmAAD/AAAGkAAAAIAAANIAAAAQAAAaQAAAAgAAA0gAAABExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5BgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+5JgAA/wAABpAAAACAAADSAAAAEAAAGkAAAAIAAANIAAAARMQU1FMy45OC4yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uSYAAP8AAAaQAAAAgAAA0gAAABAAABpAAAACAAADSAAAAETEFNRTMuOTguMgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=="
					);
					sound.play();
				}
			});
		},
		counter: function (cnt) {
			if (this.getCookie("cnt") > 0) {
				cnt = this.getCookie("cnt");
			}
			cnt -= 1;
			document.cookie = "cnt=" + cnt;
			jQuery("#counter").val(this.getCookie("cnt"));

			if (cnt > 0) {
				setTimeout(this.counter, 1000);
			}
		},
		updateCookie: function (newValue) {
			document.cookie = "cnt=" + newValue;
			jQuery("#counter").val(this.getCookie("cnt"));
		},
		onSubmit: function () {
			this.getView().byId("startTime").setEnabled(true);
			this.getView().byId("stopTime").setEnabled(false);
			clearInterval(timer);
			this._counterPopover.then(function (oPopover) {
				oPopover.close();
			});
			var time = this.getView().byId("timer");
			this.getView().byId("timer").setVisible(false);

		},
		onPressone: function () {
			let currTime = this.getView().byId("inputTime").getValue();
			timer = timer + 300000;
			this.getView().byId("inputTime").setValue(+currTime + 1);
		},
		onPressfive: function () {
			let currTime = this.getView().byId("inputTime").getValue();
			timer = timer + 60000;
			this.getView().byId("inputTime").setValue(+currTime + 5);
		},
		toexportExcel: function () {
			var oPlanningData = this.getView().getModel("PlanningModel").getData();
			var aCols, aProducts, oSettings, oSheet;
			aCols = this.createColumnConfig(oPlanningData.epics[0].jiraItem[0]);
			var aProducts = [];
			var temp = oPlanningData.epics[0].jiraItem[0].epicName;
			for (let epic of oPlanningData.epics) {
				for (let item of epic.jiraItem) {
					aProducts.push(item);
				}
			}
			oSettings = {
				workbook: {
					columns: aCols
				},
				dataSource: aProducts,
				sheetName: oPlanningData.sprint + " Planning Sheet",
				fileName: "Sprint " + oPlanningData.sprint
			};

			oSheet = new Spreadsheet(oSettings);
			oSheet.build()
				.then(function () {
					MessageToast.show('Spreadsheet export has finished');
				})
				.finally(oSheet.destroy);
		},

		createColumnConfig: function (planningDataSheet) {
			var cols = [];
			// for(let colName of Object.keys(planningDataSheet)){
			// 	cols.push({
			// 		label: colName,
			// 		property: colName,
			// 		width: '25'
			// 	})
			// }

			cols.push({
				label: "Epic Name",
				property: "epicName",
				width: '50'
			}, {
				label: "Jira Item Key",
				property: "key",
				width: '20'
			}, {
				label: "Item Summary",
				property: "summary",
				width: '65'
			}, {
				label: "Item Priority",
				property: "priority",
				width: '15'
			}, {
				label: "Clone/Create Items (Mention item keys to create new item)",
				property: "assignee",
				width: '50'
			})
			return cols;
		},

		toUpdloadExcel: function (e) {
			this._import(e.getParameter("files") && e.getParameter("files")[0]);
		},

		_import: function (file) {

			// Call this function to clone the key items and adding them in planning sheet
			// this.updateplanningAsPerExcel();

			var that = this;
			var excelData = {};
			if (file && window.FileReader) {
				var reader = new FileReader();
				reader.onload = function (e) {
					var data = e.target.result;
					var workbook = XLSX.read(data, {
						type: 'binary'
					});
					workbook.SheetNames.forEach(function (sheetName) {
						// Here is your object for every sheet in workbook
						excelData = XLSX.utils.sheet_to_row_object_array(workbook.Sheets[sheetName], {
							defval: null
						});

					});
					// Setting the data to the local model 
					that.localModel.setData({
						items: excelData
					});
					that.localModel.refresh(true);
					// that.updateplanningAsPerExcel();
				};
				reader.onerror = function (ex) {
					console.log(ex);
				};
				reader.readAsBinaryString(file);
			}
		},
		updateplanningAsPerExcel: async function () {
			var items = this.localModel.getData().items;
			var itemKeys = [];
			for (const i of items) {
				if (i["Clone/Create Items (Mention item keys to create new item)"] != null) {
					itemKeys.push(i["Clone/Create Items (Mention item keys to create new item)"]);
				} else {
					break;
				}
			}
			for (const itemKey of itemKeys) {
				if (itemKey.match(/([A-Z1-9]{10})-([0-9]+)$/)) {
					// if (sap.ui.getCore().byId("cloneByKeyConfirmation").getText() == "Clone") {
					var sprintName = activeSprint;
					var details = this.getView().getModel("EpicModel").getData().Details;
					await APIHelper.fetchJiraItemWithKey.bind(this)(itemKey).then((data => {
						var item = {};
						var s = JSON.parse(data.Json);
						var epicsData = this.getView().getModel("EpicModel").getData().Details;
						// sap.ui.getCore().byId("summaryConfirmation").setVisible(true);
						let originalEstimate = {};
						this.getView().getModel("UserModel").getData().results.forEach(person => {
							originalEstimate[person.Inumber] = null;
						});
						let assignee = {};
						this.getView().getModel("UserModel").getData().results.forEach(person => {
							assignee[person.Inumber] = false;
						});
						let dod = {};
						let dor = {};
						try {
							for (let i of s.fields.customfield_18240) {
								dod[i.id] = (i.name);
							}
						} catch (error) { }
						try {
							for (let i of s.fields.customfield_19640) {
								dor[i.id] = (i.name);
							}
						} catch { }
						item.status = s.fields.status.name;
						try {
							item = {
								"summary": s.fields.summary,
								"priority": s.fields.priority.name,
								"status": "Open",
								"sprint": sprintName,
								"component": s.fields.components[0].name ? s.fields.components[0].name : null,
								"assignee": assignee,
								"key": "New",
								"version": s.fields.fixVersions[0].name,
								"originalEstimate": originalEstimate,
								"dod": dod ? dod : {},
								"dor": dor ? dor : {},
								"label": s.fields.labels[0] ? s.fields.labels[0] : null,
								"epic": s.fields.customfield_15140 ? epicsData.filter(a => a.epicId == s.fields.customfield_15140)[0].epicName : "No Epic",
								"epicName": s.fields.customfield_15140 ? epicsData.filter(a => a.epicId == s.fields.customfield_15140)[0].epicName : "No Epic",
								"epicId": s.fields.customfield_15140 ? s.fields.customfield_15140 : null,
								"skills": "None",
								"scrumTeam": userTeam.teamName,
								"remark": s.fields.description,
								"jiralabel": s.fields.labels[0] ? s.fields.labels[0] : null
							}
						} catch (error) {
							item = {
								"summary": s.fields.summary,
								"priority": s.fields.priority.name,
								"status": "Open",
								"sprint": sprintName,
								"component": s.fields.components[0].name,
								"assignee": assignee,
								"key": "New",
								"version": null,
								"originalEstimate": originalEstimate,
								"dod": {},
								"dor": {},
								"label": s.fields.labels[0],
								"epic": "No Epic",
								"epicName": "No Epic",
								"epicId": s.fields.customfield_15140,
								"skills": "None",
								"scrumTeam": userTeam.teamName,
								"remark": s.fields.description,
								"jiralabel": s.fields.labels[0]
							}
						}
						// sap.ui.getCore().byId("summaryConfirmation").setVisible(true);
						// sap.ui.getCore().byId("summaryConfirmation").setValue(s.fields.summary);
						// sap.ui.getCore().byId("cloneByKeyConfirmation").setText("Confirm");
						cloneByKeyItem = item;
						this.saveClonedItem(cloneByKeyItem, cloneByKeyItem.epicName);
					}))
					// } else {
					// 	cloneByKeyItem.summary = sap.ui.getCore().byId("summaryConfirmation").getValue();

					//this.saveClonedItem(cloneByKeyItem, cloneByKeyItem.epicName);

					// 	sap.ui.getCore().byId("summaryConfirmation").setVisible(false);
					// 	sap.ui.getCore().byId("cloneByKeyConfirmation").setText("Clone");
					// 	this.oKeyConfirmDialog.close();
					// }
				} else {
					MessageToast.show("Please provide valid Key");
				}
			}
			this.closeTemplateDialog();
		},

		clearSelection: function (evt) {
			var oBinding = this.getView().byId("Availability").getBinding();
			var oFilter1 = new Filter("summary", FilterOperator.Contains, "");
			oBinding.filter([oFilter1]);
		},
		sprintSelectionChange: function (oEvent) {
			var selectedElement = oEvent.getSource()._getSelectedItemText();
			if (selectedElement == "New Sprint") {
				this.getView().byId("comboTaktDate").setVisible(true);
				this.getView().byId("newSprintName").setVisible(true);
				this.getView().byId("SprintSave").setEnabled(false);
			} else {
				this.getView().byId("comboTaktDate").setVisible(false);
				this.getView().byId("newSprintName").setVisible(false);
				this.getView().byId("SprintSave").setEnabled(true);
			}
		},
		EmailTypeSelectionChange: function (oEvent) {
			var selectedElement = oEvent.getSource()._getSelectedItemText();
			if (selectedElement == "Individual Notification") {
				this.getView().byId("selectNotifyUser").setVisible(true);
				this.getView().byId("MessageStripItemNotification").setText("Send Mail to individual(s) with allocated Items")
			} else {
				this.getView().byId("selectNotifyUser").setVisible(false);
				this.getView().byId("MessageStripItemNotification").setText("Send the Consolidated Planning sheet to team")
			}

		},

		// AddToHeader: function (xhr) {
		// 	var pwd = "test";
		// 	xhr.setRequestHeader("Authorization", "Basic " + btoa("I518747" + ":" + pwd));
		// },
		// handleDeleteAppointment: function (oEvent) {
		// 	var oAppointment = oEvent.getParameter("appointment");
		// 	var id = oAppointment.getBindingContext();
		// },
		// addNewCol: function (oEvent) {
		// 	var date = new Date();
		// 	var newdate = new Date(date.setDate(date.getDate() - date.getDay() + 1));
		// 	var dates = [];
		// 	var i = 0;
		// 	var firstDate = newdate;
		// 	while (i <= 12) {
		// 		if ((i == 6) || (i == 7)) {} else {
		// 			dates.push(new Date(firstDate));
		// 		}
		// 		newdate.setDate(newdate.getDate() + 1);
		// 		i++;
		// 	}
		// 	var oModel_Date = new sap.ui.model.json.JSONModel(); // created a JSON model
		// 	oModel_Date.setData(dates);
		// 	var oTable = this.getView().byId("Availability");
		// 	var oCol = new sap.m.Column({
		// 		label: "Date_Again",
		// 		template: "", //Updated PATH,  Update your binding property from customerJSONData model
		// 	});
		// 	oTable.addRow(oCol);
		// },
		handleCalendarSelect: function (event) {
			this.getView().byId("SprintSave").setEnabled(true);
			var time = event.getSource();
			this._updateText(time.getSelectedDates()[0]);
		},
		_updateText: function (event) {
			var t = this.byId("selectedDateFrom"),
				a = this.byId("selectedDateTo"),
				l;
			if (event) {
				l = event.getStartDate();
				if (l) {
					t.setText(this.oFormatYyyymmdd.format(l));
				} else {
					a.setText("No Date Selected");
				}
				l = event.getEndDate();
				if (l) {
					a.setText(this.oFormatYyyymmdd.format(l));
				} else {
					a.setText("No Date Selected");
				}
			} else {
				t.setText("No Date Selected");
				a.setText("No Date Selected");
			}
		}

	});
});