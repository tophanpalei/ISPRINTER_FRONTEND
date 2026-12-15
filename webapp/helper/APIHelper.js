"use strict";
sap.ui.define(["sap/m/MessageToast", "sap/m/MessageBox", "Capacity-Planning/Capacity_Planning_App/helper/ErrorHandler",
	"Capacity-Planning/Capacity_Planning_App/helper/APIHelper",
	"Capacity-Planning/Capacity_Planning_App/Utils/Constants"
], function (MessageToast, MessageBox, ErrorHandler, APIHelper, Constants) {
	// var jira_api_url = "https://api.sapjira-test-dc.c.eu-de-2.cloud.sap"
	var jira_api_url = "https://jira.tools.sap"
	return {
		/**
		 * @async
		 * GET call structure
		 */
		fetchSprints: function (teamName) {

			return jQuery.ajax({
				type: "GET",
				dataType: "json",
				contentType: "application/json",

				url: "/odata/v4/capacity-planning/SprintDetailsUI"
					+ "?$filter=teamName eq '" + encodeURIComponent(teamName) + "'",

				error: function (error) {
					ErrorHandler.handleError(error);
				}
			});
		},
		fetchCompleteDetails: async function (sprint, teamName) {

			try {

				const response = await fetch(
					"/odata/v4/capacity-planning/fetchCompleteDetails",
					{
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"Accept": "application/json"
						},
						body: JSON.stringify({
							sprint: sprint,
							teamName: teamName
						})
					}
				);

				if (!response.ok) {
					throw new Error(
						"CAP request failed: " + response.status
					);
				}
				const result = await response.json();
				return result;

			} catch (error) {

				ErrorHandler.handleError(error);
				this.getView().setBusy(false);

				throw error;
			}
		},

		fetchCurrentSprint: async function (teamName) {

			try {

				const response = await fetch(
					"/odata/v4/capacity-planning/fetchCurrentSprint",
					{
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"Accept": "application/json"
						},
						body: JSON.stringify({
							teamName: teamName
						})
					}
				);

				if (!response.ok) {
					throw new Error(
						"CAP request failed: " + response.status
					);
				}

				return await response.json();

			} catch (error) {

				ErrorHandler.handleError(error);
				this.getView().setBusy(false);

				throw error;
			}
		},
		fetchVersionData: function (teamName) {

			return new Promise(function (resolve, reject) {

				jQuery.ajax({
					type: "POST",
					dataType: "json",
					contentType: "application/json",

					url: "/odata/v4/capacity-planning/fetchVersionData",

					data: JSON.stringify({
						teamName: teamName
					}),

					success: function (data) {
						resolve(data);
					},

					error: function (error) {
						ErrorHandler.handleError(error);
						reject(error);
					}
				});

			});
		},
		fetchEpicData: async function (teamName) {

			try {

				const response = await fetch(
					"/odata/v4/capacity-planning/fetchEpicData",
					{
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"Accept": "application/json"
						},
						body: JSON.stringify({
							teamName: teamName
						})
					}
				);

				if (!response.ok) {
					throw new Error(
						"CAP request failed: " + response.status
					);
				}

				const result = await response.json();

				return result;

			} catch (error) {

				ErrorHandler.handleError(error);
				this.getView().setBusy(false);

				throw error;
			}
		},

		fetchLastSprintItems: async function (teamName) {
			try {

				const response = await fetch(
					"/odata/v4/capacity-planning/fetchLastSprintItems",
					{
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"Accept": "application/json"
						},
						body: JSON.stringify({
							teamName: teamName
						})
					}
				);

				if (!response.ok) {
					throw new Error(
						"CAP request failed: " + response.status
					);
				}

				const result = await response.json();

				return result;

			} catch (error) {

				ErrorHandler.handleError(error);
				this.getView().setBusy(false);

				throw error;
			}
		},
		getJiraSyncLogs: async function (teamName) {
			var that = this;
			var uri = Constants.hostbeta + "/sp_pl/fetch-jiraLogs";
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "GET",
					async: true,
					dataType: "json",
					contentType: 'application/json',
					url: uri,
					data: "teamName=" + teamName,
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			}));
		},
		createNewSprint: async function (sprint, startDate, endDate, teamName, isDraft) {
			//this.setOldSprintModel(PlanningModel.results[0]);
			var that = this;
			var d = {
				"sprint": sprint,
				"startDate": startDate,
				"endDate": endDate,
				"remark": ""
			};
			var uri = "/sp_pl/create_new_sprint/" + teamName + "/" + isDraft;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					dataType: "json",
					contentType: 'application/json',
					url: Constants.hostbeta + uri,
					data: JSON.stringify(d),
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						if (error.status == "409") {
							reject(error)
						}
						// ErrorHandler.handleError(error);
					}
				});
			}));
		},
		fetchCurrentUser: async function () {
			// var that = this;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "GET",
					async: true,
					dataType: "json",
					contentType: 'application/json',
					url: "/services/userapi/currentUser",
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
					}
				});
			}));
		},
		getAllLeavePlans: async function () {
			var that = this;
			jQuery.ajax({
				type: "GET",
				async: true,
				dataType: "json",
				contentType: 'application/json',
				url: Constants.hostbeta + "/sp_pl/fetch-employee-leaves-details",
				success: function (data) {
					this.setCapacity(data);
				}.bind(this),
				error: function (error) {
					ErrorHandler.handleError(error);
					that.getView().setBusy(false);
				}
			});
		},
		getCompanyHolidays: async function () {
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "GET",
					async: true,
					dataType: "json",
					contentType: 'application/json',
					url: Constants.hostbeta + "/sp_pl/fetch-company-holiday",
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
					}
				});
			}));
		},
		getEpicConfiguration: async function (teamName) {

			try {

				const response = await fetch(
					"/odata/v4/capacity-planning/JiraEpicConfiguration?$filter=teamName eq '" +
					encodeURIComponent(teamName) + "'",
					{
						method: "GET",
						headers: {
							"Content-Type": "application/json",
							"Accept": "application/json"
						}
					}
				);

				if (!response.ok) {
					throw new Error(
						"CAP request failed: " + response.status
					);
				}

				const result = await response.json();
				return result.value;

			} catch (error) {

				ErrorHandler.handleError(error);
				this.getView().setBusy(false);

				throw error;
			}
		},
		chekcingMassClosureProgres: function (sprintName, teamName) {
			var that = this;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "GET",
					async: true,
					dataType: "json",
					data: "teamName=" + teamName,
					contentType: 'application/json',
					url: Constants.hostbeta + "/sp_pl/bulkClosure-Progress-status/" + sprintName,
					success: function (data) {
						// MessageToast.show(data.message);
						MessageToast.show("Bulk Closure has been started.")
						resolve(data.message);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
						reject();
					}
				});
			}));
		},
		chekcingMassClosureProcess: function (sprintName, teamName) {
			var that = this;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "GET",
					async: true,
					dataType: "json",
					data: "teamName=" + teamName,
					contentType: 'application/json',
					url: Constants.hostbeta + "/sp_pl/bulkClosure-Progress-status/" + sprintName,
					success: function (data) {
						MessageToast.show("Bulk Closure has been started", {
							duration: 12000
						});
						resolve();
					},
					error: function (error) {
						// ErrorHandler.handleError(error);
						MessageToast.show("Bulk Closure in Progress. Please check Jira.")
						that.getView().setBusy(false);
						reject();
					}
				});
			}));
		},
		syncJiraStatusCheck: function (teamName) {
			var that = this;
			var SprintName = this.getView().byId("current_takt").getText();
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "GET",
					async: true,
					dataType: "json",
					data: "teamName=" + teamName,
					contentType: 'application/json',
					url: Constants.hostbeta + "/sp_pl/check-jira-sync-status/" + SprintName,
					success: function (data) {
						MessageToast.show(data.message, {
							duration: 12000
						});
						// that.getView().setBusy(false);
						that.getView().byId("jiraSyncid").setEnabled(true);
						resolve();
					},
					error: function (error) {
						// ErrorHandler.handleError(error);
						MessageBox.information("Jira sync status check failed. Please check your mail or contact the administrator.")
						that.getView().setBusy(false);
					}
				});
			}));
		},
		/**
		 * @async
		 * PUT call structure
		 */
		updateSprintPlanning: async function (BaseModel) {

			BaseModel.companyHolidays?.forEach(holiday => {
				if (holiday.startDate) {
					holiday.startDate = new Date(holiday.startDate)
						.toISOString()
						.split("T")[0];
				}

				if (holiday.endDate) {
					holiday.endDate = new Date(holiday.endDate)
						.toISOString()
						.split("T")[0];
				}
			});

			try {

				const response = await fetch(
					"/odata/v4/capacity-planning/updateSprintDetails",
					{
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"Accept": "application/json"
						},
						body: JSON.stringify({
							data: BaseModel
						})
					}
				);

				const responseText = await response.text();

				console.log("CAP Status:", response.status);
				console.log("CAP Response:", responseText);

				if (!response.ok) {
					throw new Error(
						"CAP request failed: " + response.status
					);
				}

				const result = await response.json();

				MessageToast.show("Saved");

				return result;

			} catch (error) {

				ErrorHandler.handleError(error);
				this.getView().setBusy(false);

				throw error;
			}
		},

		/**
		 * @async
		 * POST call structure
		 */
		jiraSyncOne: function (item, teamName) {
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					dataType: "json",
					headers: {
						'Content-Type': 'application/json'
					},
					contentType: 'application/json',
					data: JSON.stringify(item),
					url: Constants.hostbeta + "/sp_pl/jira-sync-one/" + teamName,
					success: function (data) {
						// MessageToast.show(data.message);
						resolve(data);
					},
					error: function (error) {
						// ErrorHandler.handleError(error);
						MessageToast.show("Jira Update fail. Please connect with Administrator.")
					}
				});
			}));
		},
		onPressMassClosure: async function (sprintName, teamName) {
			var that = this;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "GET",
					async: true,
					dataType: "json",
					headers: {
						'Content-Type': 'application/json'
					},
					contentType: 'application/json',
					data: "teamName=" + teamName,
					url: Constants.hostbeta + "/sp_pl/closeAllitems/" + sprintName,
					success: function (data) {
						MessageToast.show(data.message);
						resolve();
					},
					error: function (error) {
						that.getView().setBusy(false);
						reject();
					}
				});
			}));
		},
		syncWithJira: function (oData) {
			var that = this;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					dataType: "json",
					headers: {
						'Content-Type': 'application/json'
					},
					contentType: 'application/json',
					data: JSON.stringify(oData),
					url: Constants.hostbeta + "/sp_pl/jira-sync/" + oData.teamName,
					success: function (data) {
						MessageToast.show(data.message);
						that.getView().setBusy(true);
						that.getView().byId("jiraSyncid").setEnabled(false);
						resolve();
					},
					error: function (error) {
						// ErrorHandler.handleError(error);
						if (error.status == "409") {
							MessageToast.show("Active Sprint Exist. Please Close that sprint and then jira Sync")
						}
						else {
							MessageToast.show("Jira sync completed with some errors. Please check Jira.")
						}
						that.getView().setBusy(false);
					}
				});
			}));
		},

		fetchTopicData: function (teamName) {
			var that = this;

			return jQuery.ajax({
				type: "GET",
				dataType: "json",
				contentType: "application/json",
				url: "/odata/v4/capacity-planning/fetchTopicData"
					+ "(teamName='" + encodeURIComponent(teamName) + "')",

				success: function (data) {
					return data;
				},

				error: function (error) {
					ErrorHandler.handleError(error);
				}
			});
		}
		,
		fetchActiveUserJiraProject: function (userId) {
			return new Promise(function (resolve, reject) {
				jQuery.ajax({
					type: "GET",
					dataType: "json",
					url: "/odata/v4/capacity-planning/UserJiraProjects?$filter=userId eq '"
						+ encodeURIComponent(userId) + "'",

					success: function (data) {
						if (data.value && data.value.length > 0) {
							resolve({
								teamName: data.value[0].teamName
							});
						} else {
							resolve({
								teamName: "No Team Found"
							});
						}
					},

					error: function (error) {
						reject(error);
					}
				});
			});
		},
		fetchTeamDetails: async function (teamName) {
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					dataType: "json",
					contentType: "application/json",

					url: "/odata/v4/capacity-planning/fetchTeamDetails",

					data: JSON.stringify({
						teamName: teamName
					}),

					success: function (data) {
						resolve(data);
					},

					error: function (error) {
						ErrorHandler.handleError(error);
						reject(error);
					}
				});
			});
		}
		,
		deleteSprintDetails: async function (sprintName, teamName) {
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					dataType: "json",
					data: {
						"teamName": teamName
					},
					url: Constants.hostbeta + "/sp_pl/delete-sprint/" + sprintName,
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
					}
				});
			}));
		},
		fetchJiraItemWithKey: async function (key) {
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					// crossDomain: true,
					dataType: "json",
					data: {
						Url: jira_api_url + "/rest/api/2/issue/" + key
					},
					url: Constants.jiraHost + "/hello-jira-2.0/DispatchGetCall",
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
					}
				});
			}));
		},
		getDefaultItems: function (teamName) {
			var that = this;

			return jQuery.ajax({
				type: "GET",
				dataType: "json",
				contentType: "application/json",

				url: "/odata/v4/capacity-planning/JiraEpic"
					+ "?$filter=teamName eq '" + encodeURIComponent(teamName) + "'"
					+ "&$expand=jiraItems",

				success: function (data) {
					that.setDefaultItemModel(data.value);
				},

				error: function (error) {
					ErrorHandler.handleError(error);
					that.getView().setBusy(false);
				}
			});
		},

		getSpillOverItems: async function (teamName) {

			try {

				const response = await fetch(
					"/odata/v4/capacity-planning/fetchSpillOverItems(teamName='" +
					encodeURIComponent(teamName) + "')",
					{
						method: "GET",
						headers: {
							"Content-Type": "application/json",
							"Accept": "application/json"
						}
					}
				);

				if (!response.ok) {
					throw new Error(
						"CAP request failed: " + response.status
					);
				}

				const result = await response.json();
				return result.value;

			} catch (error) {

				ErrorHandler.handleError(error);
				this.getView().setBusy(false);

				throw error;
			}
		},

		fetchSprintData: async function (teamName) {
			var that = this;
			var body = JSON.stringify({
				"Url": jira_api_url + "/rest/api/2/search?jql=project=%22" + teamName + "%22"
			});
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					dataType: "json",
					headers: {
						'Content-Type': 'application/x-www-form-urlencoded'
					},
					contentType: 'application/x-www-form-urlencoded; charset=utf-8',
					data: {
						Url: jira_api_url + "/rest/api/2/search?jql=project=%22" + teamName +
							"%22%20and%20Sprint=null%20and%20type%20%20in%20%20(%22Backlog%20Item%22,Activity,Bug,Idea,%22Customer%20Message%22,%22Internal%20Message%22)&&maxResults=127"
					},
					url: Constants.jiraHost + "/hello-jira-2.0/DispatchGetCall",
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			}));
		},
		fetchCurrentVersionItems: async function (teamName) {
			var that = this;
			var uri = Constants.hostbeta + "/sp_pl/fetch-all-items/" + teamName;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					dataType: "json",
					contentType: 'application/json',
					url: uri,
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						reject(error);
					}
				});
			}));
		},
		// var body = JSON.stringify({
		// 	"Url": "https://jira.tools.sap/rest/api/2/search?jql=project=%22DTAPPSFIN2%22"
		// });
		// return new Promise(((resolve, reject) => {
		// 	jQuery.ajax({
		// 		type: "POST",
		// 		async: true,
		// 		dataType: "json",
		// 		headers: {
		// 			'Content-Type': 'application/x-www-form-urlencoded'
		// 		},
		// 		contentType: 'application/x-www-form-urlencoded; charset=utf-8',
		// 		data: {
		// 			Url: jira_api_url + "/rest/api/2/search?jql=project=%22DTAPPSFIN2%22%20and%20Sprint=null%20and%20type%20%20in%20%20(%22Backlog%20Item%22,Activity,Bug,Idea,%22Customer%20Message%22,%22Internal%20Message%22)&&maxResults=127"
		// 		},
		// 		url: Constants.jiraHost + "/hello-jira-2.0/DispatchGetCall",
		// 		success: function (data) {
		// 			resolve(data);
		// 		},
		// 		error: function (error) {
		// 			ErrorHandler.handleError(error);
		// 		that.getView().setBusy(false);
		// 		}
		// 	});
		// }));
		// },
		saveEmployeeLeave: function (leave) {
			// var that = this;
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					url: Constants.hostbeta + "/sp_pl/save-employee-leaves-details",
					contentType: "application/json",
					data: JSON.stringify(leave),
					success: function (data, message, request) {
						resolve(data);
						// that.setLeaveModel();
						// that.getView().byId("createItemDialog").close();
					},
					error: function (error) {
						MessageToast.show("Unable to save. Please try again !!");
						that.getView().byId("createItemDialog").close();
						ErrorHandler.handleError(error);
					}
				});
			});
		},
		saveEpicConfiguration: function (epicConfiguration, teamName) {
			// var that = this;
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					url: Constants.hostbeta + "/sp_pl/save-epic-configuration/" + teamName,
					contentType: "application/json",
					data: JSON.stringify(epicConfiguration),
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						MessageToast.show("Unable to save. Please try again !!");
						// that.getView().byId("createItemDialog").close();
						ErrorHandler.handleError(error);
					}
				});
			});
		},
		deleteEpicConfiguration: function (epicConfiguration) {
			// var that = this;
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					url: Constants.hostbeta + "/sp_pl/delete-epic-configuration",
					contentType: "application/json",
					data: JSON.stringify(epicConfiguration),
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						MessageToast.show("Unable to delete. Please try again !!");
						// that.getView().byId("createItemDialog").close();
						ErrorHandler.handleError(error);
					}
				});
			});
		},
		createNewItem: function (body) {
			var that = this;
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					url: Constants.hostbeta + "/sp_pl/create-new-item/" + teamName,
					contentType: "application/json",
					data: JSON.stringify(body),
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						MessageToast.show("Unable to save. Please try again !!");
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			});
		},

		deleteLeaveAppointment: async function (id) {
			var uri = Constants.hostbeta + "/sp_pl/delete-employee-leaves-details/" + id;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					async: true,
					dataType: "json",
					contentType: 'application/json',
					url: uri,
					success: function (data) {
						resolve(data);
					},
					error: function (error) {
						reject(error);
					}
				});
			}));
		},
		saveDefaultItems: async function (data, teamName) {
			var that = this;
			var body = {
				teamName: teamName,
				epicName: null,
				jiraItem: data
			};
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					url: Constants.hostbeta + "/sp_pl/save-defaultItems/" + teamName,
					contentType: "application/json",
					data: JSON.stringify(body),
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						MessageToast.show("Unable to save. Please try again !!");
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			});
		},
		updateTeamConfiguration: async function (data) {
			var that = this;
			// var body = {
			// 	data
			// };
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "PUT",
					url: Constants.hostbeta + "/sp_pl/update-team",
					contentType: "application/json",
					data: JSON.stringify(data),
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						MessageToast.show("Unable to save. Please try again !!");
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			});
		},
		saveSpillOverItems: async function (data, teamName) {
			var that = this;
			// var body = {
			// 	jiraItem: data
			// };
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					url: Constants.hostbeta + "/sp_pl/save-spillOverItems/" + teamName,
					contentType: "application/json",
					data: JSON.stringify(data),
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						MessageToast.show("Unable to save. Please try again !!");
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			});
		},
		getSprintStatus: async function () {
			var that = this;
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "GET",
					url: Constants.hostbeta + "/sp_pl/fetch-sprintstatus/",
					success: function (data, message, request) {
						resolve(data);
					},
					error: function (error) {
						MessageToast.show("Unable to fetch the sprint Status. Please try again !!");
						that.getView().setBusy(false);
					}
				});
			});
		},
		saveSprintStatus: async function (data, teamName) {
			var that = this;
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					url: Constants.hostbeta + "/sp_pl/save-sprintstatus/" + teamName,
					contentType: "application/json",
					data: JSON.stringify(data),
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						MessageToast.show("Unable to save. Please try again !!");
						// ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			});
		},
		onBoardNewTeam: function (body) {
			var that = this;
			var d = {
				"sprint": sprint,
				"startDate": "",
				"endDate": "",
				"remark": ""
			};
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					url: Constants.hostbeta + "/sp_pl/create-new-existing-sprint/" + teamName,
					contentType: "application/json",
					data: JSON.stringify(teamName),
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			});
		},
		sendSprintStatusReport: async function (teamName) {
			var that = this;
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "GET",
					// url: "http://10.236.6.63:8086/hello-jira-mail-test/fetch-logged-efforts?jiraProject=" + teamName,
					url: Constants.jiraHost + "/hello-jira-2.0/fetch-logged-efforts?jiraProject=" + teamName,
					contentType: "application/json",
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			});
		},
		sendNotificationMail: async function (mailDetails, teamName) {
			var that = this;
			return new Promise((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					url: Constants.hostbeta + "/sp_pl/schedule-mail/" + teamName,
					contentType: "application/json",
					data: JSON.stringify(mailDetails),
					success: function (data, message, request) {
						resolve(request.status);
					},
					error: function (error) {
						ErrorHandler.handleError(error);
						that.getView().setBusy(false);
					}
				});
			});
		}

	};
});