sap.ui.define(["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel", "sap/ui/core/Fragment",
	"Capacity-Planning/Capacity_Planning_App/model/formatter",
	"sap/ui/model/Filter", "sap/ui/model/FilterOperator", "sap/m/MessageToast", "sap/m/MessageBox", "sap/viz/ui5/format/ChartFormatter",
	"sap/viz/ui5/data/FlattenedDataset", "sap/viz/ui5/controls/common/feeds/FeedItem", "sap/f/Card"
], function (e, t, a, s, i, r, o, n, l, u, d, c) {
	"use strict";
	var userDayPlanner = {};
	return e.extend("Capacity-Planning.Capacity_Planning_App.controller.HelloJiraHome", {
		formatter: s,
		settingsModel: {
			dataLabel: {
				name: "Value Label",
				defaultState: false
			},
			axisTitle: {
				name: "Axis Title",
				defaultState: false
			},
			chartType: {
				name: "Chart Type",
				defaultSelected: 0,
				values: [{
					name: "Column + Line",
					vizType: "combination",
					value: ["Revenue", "Cost"]
				}]
			}
		},
		onInit: function () {
			this.oPage = this.byId("page");
			this.micStatus = false;
			this.onLoad();
			this.VoiceFlag = "";
			this.subtaskprefset = "";
			this.aBacklogFinal = [];
			this.backlodDatad3 = [];
			this.aResults = [];
			this.day = "";
			this.micFlag = 0;
			this.addButtonFlag = 0;
			this.aUserActions = {};
			this.aTranscripts = {};
			this.aOriginalEstimate = [];
			this.voiceEfforts = "";
			this.sUniqueId = "";
			this.oBenchMarking = {
				speechEnabled: "No",
				btnAddJiraItemEnabled: "No",
				jiraProject: "",
				backLogKey: "",
				backlogSummary: "",
				Status: "",
				WorklogHours: 0,
				transcriptSummary: "",
				backlogCountBySpeech: "",
				backlogCountByBtnAddJiraItem: "",
				comment: "",
				peopleView: "",
				statusView: "",
				uniqueUser_id: "",
				timestamp: ""
			};
			this.dFocusTime = new Date;
			this.dBlurTime;
			window.onfocus = this.onFocus;
			window.onblur = this.onBlur;
			this.SubTaskStatusComment = "";
			this.aInsight = [];
			this.aInsightEfforts = [];
			this.aBreadCrumb = [];
			this.sDispatchGetCallRecent = "/VRGET/hello-jira-2.0/DispatchGetCallRecent";
			this.sDispatchGetCall = "/jira-proxy";
			this.sDispatchMLPostCall = "/VRGET/hello-jira-2.0/DispatchMLPostCall";
			this.sDispatchPostCall = "/jira-proxy";
			this.sJiraAPI = "https://jira.tools.sap"
			this.getDayPlanner();
		},
		onFocus: function () {
			this.dFocusTime = new Date
		},
		onBlur: function () {
			this.dBlurTime = new Date;
			var e = this.dBlurTime - this.dFocusTime;
			this.aUserActions = {
				ScreenTime: e
			}
		},
		onBeforeRendering: function () {
			this.oRouter = this.getOwnerComponent().getRouter();
			this.dFocusTime = new Date;
			this.onLoadUserInfo()
		},
		onLoadCurrentDay: function () {
			function e(e) {
				var t = new Date(e.valueOf());
				var a = (e.getDay() + 6) % 7;
				t.setDate(t.getDate() - a + 3);
				var s = t.valueOf();
				t.setMonth(0, 1);
				if (t.getDay() !== 4) {
					t.setMonth(0, 1 + (4 - t.getDay() + 7) % 7)
				}
				return 1 + Math.ceil((s - t) / 6048e5)
			}
			var t = new Date;
			var a = t.getFullYear();
			var s = "";
			if (e(t) % 2 !== 0) {
				var i = new Date(a, 0, 1).getDay();
				var r = a;
				var o = e(t);
				var n = new Date("Jan 01, " + r + " 01:00:00");
				var l = n.getTime() - 36e5 * 24 * (i - 1) + 6048e5 * (o - 1);
				var u = new Date(l);

				function d(e) {
					var t = new Date(e),
						a = "" + (t.getMonth() + 1),
						s = "" + t.getDate(),
						i = t.getFullYear();
					if (a.length < 2) a = "0" + a;
					if (s.length < 2) s = "0" + s;
					return [i, a, s].join("-")
				}
				s = d(u)
			} else {
				var i = new Date(a, 0, 1).getDay();
				var r = a;
				var o = e(t) - 1;
				var n = new Date("Jan 01, " + r + " 01:00:00");
				var l = n.getTime() - 36e5 * 24 * (i - 1) + 6048e5 * (o - 1);
				var u = new Date(l);

				function d(e) {
					var t = new Date(e),
						a = "" + (t.getMonth() + 1),
						s = "" + t.getDate(),
						i = t.getFullYear();
					if (a.length < 2) a = "0" + a;
					if (s.length < 2) s = "0" + s;
					return [i, a, s].join("-")
				}
				s = d(u)
			}
			this.onLoadRecentlyLogged(s)
		},
		onLoadRecentlyLogged: function (e) {
			var t = this;
			var a = [];
			var s = this.getView().getModel("vruserModel").getData();
			var i = this.getView().getModel("UserData").getData();
			var r = "";
			var n = "";
			for (var l = 0; l < s.length; l++) {
				if (i.name === s[l].uid) {
					if (s[l].jiraProject.length > 1) {
						r = s[l].jiraProject.map(function (e) {
							return e["jiraProject"]
						})
					} else {
						r = s[l].jiraProject[0].jiraProject
					}
					r = r.toString();
					n = i.name
				}
			}
			var u = this.sJiraAPI + "/rest/api/2/search?jql=project%20=%20" + r + "%20and%20worklogDate%20%3E=%27" + e +
				"%27%20and%20(worklogComment%20~%22" + n + "%22%20or%20worklogAuthor%20=%22" + n + "%22)%20ORDER%20BY%20updatedDate%20desc";
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCallRecent,
				cache: false,
				dataType: "json",
				data: {
					Url: u,
					RecentlyLog: "1"
				},
				success: function (e) {
					a.push(JSON.parse(e.Json));
					t.oPage.setBusy(false);
					t.loadHistoryTable(a)
				},
				error: function (e) {
					o.show("No data found during Recently logged Fetch");
					t.oPage.setBusy(false)
				}
			})
		},
		getDayPlanner: function () {
			var u = "http://10.236.6.63:8085/dummyservice/getIncidentList";

			jQuery.ajax({
				type: "POST",
				Url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					url: u,
				},
				success: function (e) {
					console.log(e);
				},
				error: function (e) {
					console.log(e)
				}
			})
		},
		loadHistoryTable: function (e) {
			var a = {};
			var s = new Date;
			var i = new Date(s.getTime() - s.getTimezoneOffset() * 6e4).toISOString().split("T")[0];
			var r = [];
			for (var o = 0; o < e.issues.length; o++) {
				var n = [];
				if (e.issues[o].fields.subtasks !== null) {
					for (var l = 0; l < e.issues[o].fields.subtasks.length; l++) {
						n.push({
							name: e.issues[o].fields.subtasks[l].fields.summary,
							backlogkey: e.issues[o].fields.subtasks[l].key,
							status: e.issues[o].fields.subtasks[l].status.name,
							date: i,
							type: false
						})
					}
					r.push({
						backlogkey: e.issues[o].key,
						name: e.issues[o].fields.summary,
						totaleffort: parseFloat(e.issues[o].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e.issues[o].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e.issues[o].fields.timespent / 3600),
						comment: "",
						date: i,
						type: true,
						status: e.issues[o].fields.status.name,
						summary: e.issues[o].fields.summary,
						issuetype: e.issues[o].fields.issuetype.name,
						assignee: e.issues[o].fields.assignee.name,
						responsible: e.issues[o].fields.assignee.displayName,
						backlog: n,
						updated: e.issues[o].worklogs[0].started.split("T")[0]
					})
				} else {
					r.push({
						backlogkey: e.issues[o].key,
						name: e.issues[o].fields.summary,
						totaleffort: parseFloat(e.issues[o].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e.issues[o].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e.issues[o].fields.timespent / 3600),
						comment: "",
						date: i,
						type: true,
						status: e.issues[o].fields.status.name,
						summary: e.issues[o].fields.summary,
						issuetype: e.issues[o].fields.issuetype.name,
						assignee: e.issues[o].fields.assignee.name,
						responsible: e.issues[o].fields.assignee.displayName,
						backlog: n,
						updated: e.issues[o].worklogs[0].started.split("T")[0]
					})
				}
			}
			if (this.getView().getModel("MLModel") !== undefined) {
				var u = this.getView().getModel("MLModel").getData();
				for (var d = 0; d < r.length; d++) {
					for (var c = 0; c < u.length; c++) {
						if (r[d].backlogkey === u[c]["Issue key"]) {
							r[d].predictedValue = parseInt((u[c]["Original Estimate"] - u[c].Predicted) / 3600)
						}
					}
				}
			}
			var g = {
				items: {
					Details: {
						backlog: r
					}
				}
			};
			var f = new t;
			f.setData(g);
			this.getView().setModel(f, "vrModel")
		},
		onPressMLView: function () {
			this.getView().byId("idTablePredictedValue").setVisible(true)
			var e = this.getView().getModel("vrModel").getData();
			var a = e.items.Details.backlog;
			console.log(e.items.Details.backlog);
			var s = new t;
			var i = this.getView().getModel("vruserModel").getData();
			var r = this.getView().getModel("UserData").getData();
			var o = "";
			var n = "";
			for (var l = 0; l < i.length; l++) {
				if (r.name === i[l].uid) {
					if (i[l].jiraProject.length > 1) {
						o = i[l].jiraProject.map(function (e) {
							return e["jiraProject"]
						})
					} else {
						o = i[l].jiraProject[0].jiraProject
					}
					o = o.toString();
					n = r.name
				}
			}
			var u = [];
			for (var l = 0; l < a.length; l++) {
				if (a[l].status === "In Progress" && a[l].loggedeffort > 0) {
					var d = {};
					d.Summary = a[l].summary;
					d["Issue key"] = a[l].backlogkey;
					d["Issue id"] = "";
					d["Parent id"] = "";
					d["Issue Type"] = a[l].issuetype;
					d.Status = a[l].status;
					d["Project key"] = o;
					d["Project name"] = o;
					d["Project type"] = "software";
					d["Project lead"] = "I058982";
					d["Project description"] = "";
					d["Project url"] = "";
					d.Priority = "Very High";
					d.Resolution = "";
					d.Assignee = a[l].assignee;
					d.Reporter = "I058982";
					d.Creator = "I058982";
					d.Created = "2020-08-21 05:59:00";
					d.Updated = "25/08/2020 21:21";
					d["Last Viewed"] = "26/08/2020 08:31";
					d.Resolved = "";
					d.Delivery = {
						" Versions": "D_S4CE_2011_Q4/2020"
					};
					d.Component = {
						s: "GL Rename",
						"s.1": ""
					};
					d["Due Date"] = "";
					d.Votes = 0;
					d.Labels = "Exempted:Toggling";
					d.Description = "";
					d.Environment = "";
					d.Watchers = "";
					d["Log Work"] = ";25/Aug/20 9:21 PM;C5140054;28800";
					d["Original Estimate"] = parseInt(a[l].totaleffort * 3600);
					d["Remaining Estimate"] = parseInt(a[l].remainingeffort * 3600);
					d["Time Spent"] = parseInt(a[l].loggedeffort * 3600);
					d["Work Ratio"] = a[l].loggedeffort / a[l].totaleffort * 100 + "%";
					d.NRemainTime = parseInt(a[l].remainingeffort * 3600);
					d.WorkRatio2 = parseFloat(a[l].loggedeffort / a[l].totaleffort * 100);
					d.resolution_period = "";
					u.push(d)
				} else if (a[l].status === "In Progress" && a[l].loggedeffort === 0) {}
			}
			var c = {
				score: u
			};
			var g = JSON.stringify(c);
			this.onLoadMLData(g)
		},
		onLoadMLData: function (e) {
			var a = new t;
			var s = this.getView().getModel("vruserModel").getData();
			var i = this.getView().getModel("UserData").getData();
			var r = "";
			var o = "";
			for (var n = 0; n < s.length; n++) {
				if (i.name === s[n].uid) {
					if (s[n].jiraProject.length > 1) {
						r = s[n].jiraProject.map(function (e) {
							return e["jiraProject"]
						})
					} else {
						r = s[n].jiraProject[0].jiraProject
					}
					r = r.toString();
					o = i.name
				}
			}
			var l = this;
			var u = "http://10.236.6.63:8096/team/" + r + "/";
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchMLPostCall,
				cache: false,
				dataType: "json",
				data: {
					url: u,
					json: e
				},
				success: function (e) {
					console.log(e);
					var a = JSON.parse(e.MLJson);
					var s = new t;
					s.setData(a);
					l.getView().setModel(s, "MLModel");
					l.onLoadMLValue()
				},
				error: function (e) {
					console.log(e)
				}
			})
		},
		onLoadMLValue: function () {
			var e = this.getView().getModel("vrModel").getData();
			var a = e.items.Details.backlog;
			if (this.getView().getModel("MLModel") !== undefined) {
				var s = this.getView().getModel("MLModel").getData();
				for (var i = 0; i < a.length; i++) {
					for (var r = 0; r < s.length; r++) {
						if (a[i].backlogkey === s[r]["Issue key"]) {
							a[i].predictedValue = parseInt((s[r]["Original Estimate"] - s[r].Predicted) / 3600)
						}
					}
				}
			}
			var o = {
				items: {
					Details: {
						backlog: a
					}
				}
			};
			var n = new t;
			n.setData(o);
			this.getView().setModel(n, "vrModel")
		},
		onLoadUserDetails: function () {
			this.oPage.setBusy(true);
			var e = new t;
			var a = this;
			var s = jQuery.ajax({
				type: "GET",
				contentType: "application/json",
				url: "/odata/v4/capacity-planning/UserJiraProjects",
				dataType: "json",
				async: false,
				success: function (result, s, i) {
					var grouped = {};
					(result.value || []).forEach(function (item) {
						if (!grouped[item.userId]) {
							grouped[item.userId] = { uid: item.userId, jiraProject: [] };
						}
						grouped[item.userId].jiraProject.push({ jiraProject: item.teamName });
					});
					e.setData(Object.values(grouped));
					a.getView().setModel(e, "vruserModel");
					a.onLoadPreference();
					a.fetchJIRATeam()
				}
			})
		},
		fetchJIRATeam: function () {
			var e = this.getView().getModel("vruserModel").getData();
			var t = this.getView().getModel("UserData").getData();
			var a = "";
			this.getView().byId("idSprintProjectname").removeAllTokens();
			for (var s = 0; s < e.length; s++) {
				if (t.name === e[s].uid) {
					if (e[s].jiraProject.length > 1) {
						this.getView().byId("idSprintNameLabel").setText("Jira Projects: ");
						a = e[s].jiraProject.map(function (e) {
							return e["jiraProject"]
						})
					} else {
						this.getView().byId("idSprintNameLabel").setText("Jira Project: ");
						a = e[s].jiraProject[0].jiraProject
					}
					if (Array.isArray(a) === true) {
						for (var i = 0; i < a.length; i++) {
							this.getView().byId("idSprintProjectname").addToken(new sap.m.Token({
								text: a[i],
								editable: false
							}))
						}
					} else {
						this.getView().byId("idSprintProjectname").addToken(new sap.m.Token({
							text: a,
							editable: false
						}))
					}
					a = a.toString();
					this.oBenchMarking.jiraProject = a;
					this.loadActiveSprint(a);
					this.onLoadBacklogJSON(a)
				}
			}
			var r = e.findIndex(function (e, a) {
				if (e.uid == t.name) return true
			});
			if (r === -1) {
				sap.m.MessageToast.show("You do not have permission. Redirecting to user creation page", {
					duration: 1e4
				});
				this.oRouter.navTo("UserUpload")
			}
		},
		onLoadPreference: function () {
			var e = new t;
			var a = this;
			this.saveLoginUserData(this.getView().getModel("UserData").getData().name);
			this.preferenceData = {};
			this.predictData = {};
			this.oPreferencedataModel = new t;
			this.oPredictdataModel = new t;
			var userId = this.getView().getModel("UserData").getData().name;
			var s = jQuery.ajax({
				type: "GET",
				contentType: "application/json",
				url: "/odata/v4/capacity-planning/UserPreferences(userId='" + userId + "')",
				dataType: "json",
				async: false,
				success: function (e, t, s) {
					a.preferenceData.userId = e.userId;
					var i;
					var r;
					var o;
					var n;
					if (e.isEmailEnabled === "Yes") {
						i = true
					} else {
						i = false
					}
					if (e.isCommentEnabled === "Yes") {
						r = true;
						a.getView().byId("idTableComment").setVisible(true)
					} else {
						r = false;
						a.getView().byId("idTableComment").setVisible(false)
					}
					if (e.isPredictedEffort === "Yes") {
						o = true;
						a.getView().byId("idTablePredictedValue").setVisible(true)
					} else {
						o = false;
						a.getView().byId("idTablePredictedValue").setVisible(false)
					}
					if (e.isSubTaskLavelView === "Yes") {
						n = true;
						a.subtaskprefset = true
					} else {
						n = false;
						a.subtaskprefset = false
					}
					a.preferenceData.Email = i;
					a.preferenceData.Comment = r;
					a.preferenceData.Predict = o;
					a.preferenceData.Subtask = n;
					a.oPreferencedataModel.setData(a.preferenceData);
					a.getView().setModel(a.oPreferencedataModel, "PreferenceModel");
					a.oPredictdataModel.setData(a.predictData);
					a.getView().setModel(a.oPredictdataModel, "PredictModel");
					a.loadmybacklog()
				},
				error: function (e) {
					var t = {
						Email: true,
						Comment: false,
						Predict: false,
						Subtask: false
					};
					a.oPreferencedataModel.setData(t);
					a.getView().setModel(a.oPreferencedataModel, "PreferenceModel")
				}
			})
		},
		saveLoginUserData: function (e) {},
		onLoadUserInfo: function () {
			var e = this;
			var t = new sap.ui.model.json.JSONModel;
			this.getView().setModel(t, "UserData");
			sap.ui.getCore().setModel(t, "UserData");
			t.loadData("/services/userapi/currentUser");
			t.attachRequestCompleted(function t(a) {
				if (a.getParameter("success")) {
					e.onLoadUserDetails();
					// this.getJSON().replace("I518747","I330390");
					e.getView().getModel("UserData").setData({
						json: this.getJSON(),
						status: "Success"
					}, true);
					sap.ui.getCore().getModel("UserData").setData({
						json: this.getJSON(),
						status: "Success"
					}, true)
				} else {
					var s = a.getParameter("errorObject").textStatus;
					if (s) {
						this.setData("status", s)
					} else {
						this.setData("status", "Unknown error retrieving user info")
					}
				}
			})
		},
		handleImagePress: function () {
			if (this.micStatus === false) {
				this.getView().byId("idimage").setSrc("./img/microphone_ani.gif");
				this.recognition.start();
				this.startRecognition();
				this.micStatus = true;
				this.micFlag = parseInt(this.micFlag) + 1;
				this.oBenchMarking.speechEnabled = "Yes"
			} else {
				this.micStatus = false;
				this.getView().byId("idimage").setSrc("./img/microphone-off.png");
				this.recognition.stop()
			}
		},
		onLoad: function () {
			var e = e || webkitSpeechRecognition;
			this.recognition = new e;
			this.aIssues = [];
			if (!("webkitSpeechRecognition" in window)) {
				sap.m.MessageToast.show("Browser doesn't support speech recognition")
			} else {
				this.recognition.continuous = true;
				this.recognition.interimResults = true;
				this.recognition.lang = "en-in";
				this.recognition.maxAlternatives = 1
			}
		},
		startRecognition: function () {
			var e = this;
			this.recognition.onresult = function (t) {
				var a = "";
				var s = "";
				for (var i = t.resultIndex; i < t.results.length; ++i) {
					if (t.results[i].isFinal) {
						s += t.results[i][0].transcript;
						if (s.toLowerCase().search("latest") > 0) {
							e.micStatus = false;
							e.getView().byId("idimage").setSrc("./img/microphone-off.png");
							e.recognition.stop();
							e.onLoadRecentlyloggednew()
						} else if (s.toLowerCase().search("recent") > 0) {
							e.micStatus = false;
							e.getView().byId("idimage").setSrc("./img/microphone-off.png");
							e.recognition.stop();
							e.onLoadRecentlyloggednew()
						} else if (s.toLowerCase().includes("my") === true) {
							e.micStatus = false;
							e.getView().byId("idimage").setSrc("./img/microphone-off.png");
							e.recognition.stop();
							e.loadmybacklog()
						} else if (s.toLowerCase().includes("all") === true) {
							e.micStatus = false;
							e.getView().byId("idimage").setSrc("./img/microphone-off.png");
							e.recognition.stop();
							e.loadmybacklog()
						} else if (s.toLocaleLowerCase().includes("log") === true || s.toLocaleLowerCase().includes("lock") === true || s.toLocaleLowerCase()
							.includes("loc") === true) {
							e.micStatus = false;
							e.getView().byId("idimage").setSrc("./img/microphone-off.png");
							e.recognition.stop();
							e.voiceCommandLog(s)
						} else if (s.toLowerCase().search("view") > 0 || s.toLowerCase().search("status view") > 0 || s.toLowerCase().search("people") >
							0 || s.toLowerCase().search("release") > 0) {
							e.micStatus = false;
							e.getView().byId("idimage").setSrc("./img/microphone-off.png");
							e.recognition.stop();
							e.onLoadView(s)
						} else if (s.toLocaleLowerCase().includes("change") === true || s.toLocaleLowerCase().includes("status") === true || s.toLocaleLowerCase()
							.includes("move") === true) {
							e.micStatus = false;
							e.getView().byId("idimage").setSrc("./img/microphone-off.png");
							e.recognition.stop();
							e.voiceCommandStatus(s)
						}
					} else {
						a += t.results[i][0].transcript;
						e.oBenchMarking.transcriptSummary = a;
						e.getView().byId("idSpeechtext").setValue(a);
						e.recognizeBacklog(a)
					}
				}
			}
		},
		onLoadView: function (e) {
			var t = e.trim();
			if (t.toLowerCase().search("people") !== -1) {
				//this.oBenchMarking.peopleView = "Yes";
				//this.oBenchMarking.statusView = "No";
				//this.onSavebenchmarking(this.oBenchMarking);
				if (!this._oConsolidatedViewDialog) {
					this._oConsolidatedViewDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.consolidationView", this);
					this.getView().addDependent(this._oConsolidatedViewDialog)
				}
				this._oConsolidatedViewDialog.open();
				if (sap.ui.getCore().byId("TreeTableStatusSunburst").getModel("BaseTableModelSunburst") !== undefined) {
					sap.ui.getCore().byId("TreeTableStatusSunburst").getModel("BaseTableModelSunburst").setData([])
				}
				this.onLoadChartDataD3()
			} else if (t.toLowerCase().search("status") !== -1) {
				//this.oBenchMarking.statusView = "Yes";
				//this.oBenchMarking.peopleView = "No";
				//this.onSavebenchmarking(this.oBenchMarking);
				if (!this._oStatuschartViewDialog) {
					this._oStatuschartViewDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.StatusView", this);
					this.getView().addDependent(this._oStatuschartViewDialog)
				}
				this._oStatuschartViewDialog.open();
				this.onLoadChartStatusDataD3()
			} else if (t.toLowerCase().search("release") !== -1) {
				if (!this._oReleaseDialog) {
					this._oReleaseDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.releaseView", this);
					this.getView().addDependent(this._oReleaseDialog)
				}
				this.onLoadReleaseItems()
			}
		},
		voiceCommandStatus: function (e) {
			this.VoiceFlag = "Status";
			var a = new t;
			a.setData([]);
			this.getView().byId("idVoiceTablewl").setModel(a);
			var s = e.trim();
			var i = [];
			var r = "";
			var o = s.replace(/(\b(\w{1,3})\b(\s|$))/g, "").split(" ");
			var n = this.getView().getModel("BaseModel").getData();
			var l = [];
			if (o.length > 0) {
				for (var u = 0; u < n.items.Details.backlog.length; u++) {
					var d = 0;
					for (var c = 0; c < o.length; c++) {
						if (n.items.Details.backlog[u].name.toLowerCase().search(o[c].toLowerCase()) >= 0) {
							d = d + 1
						}
						for (var g = 0; g < n.items.Details.backlog[u].backlog.length; g++) {
							if (n.items.Details.backlog[u].backlog[g].name.toLowerCase().search(o[c].toLowerCase()) >= 0) {
								d = d + 1
							}
						}
						n.items.Details.backlog[u].count = d
					}
					i.push(n)
				}
			}
			if (i[0].items !== undefined) {
				for (var f = 0; f < i[0].items.Details.backlog.length; f++) {
					if (i[0].items.Details.backlog[f].count > 0) {
						l.push(i[0].items.Details.backlog[f])
					}
				}
			}
			if (s.search("progress") !== -1) {
				r = "Goto Progress"
			} else if (s.search("review") !== -1) {
				r = "Ready for Review"
			} else if (s.search("validate") !== -1) {
				r = "Validate"
			} else if (s.search("done") !== -1) {
				r = "Done"
			} else if (s.search("drop") !== -1) {
				r = "Drop"
			} else if (s.search("test") !== -1) {
				r = "Ready for Test"
			} else if (s.search("reopen") !== -1) {
				r = "Reopen"
			} else {
				r = "next"
			}
			this.voicestatus = r;
			if (l.length > 0) {
				this.getView().byId("idVoiceTablewl").setVisible(true);
				var h = "Set to " + r;
				for (var g = 0; g < l.length; g++) {
					l[g].btntext = h
				}
				var p = this;
				var m = {
					items: l
				}
			}
			this.getView().byId("idVoiceTablewl").setVisibleRowCount(m.items.length);
			var a = new t;
			a.setData(m);
			this.getView().byId("idVoiceTablewl").setModel(a)
		},
		voiceCommandLog: function (e) {
			this.VoiceFlag = "Log";
			var a = new t;
			a.setData([]);
			this.getView().byId("idVoiceTablewl").setModel(a);
			var s = e.trim();
			var i = [];
			var r = "";
			var o = s.replace(/(\b(\w{1,3})\b(\s|$))/g, "").split(" ");
			var n = this.getView().getModel("BaseModel").getData();
			if (s.search("one") !== -1) {
				s = s.replace("one", "1")
			} else if (s.search("two") !== -1) {
				s = s.replace("two", "2")
			} else if (s.search("three") !== -1) {
				s = s.replace("three", "3")
			} else if (s.search("four") !== -1) {
				s = s.replace("four", "4")
			} else if (s.search("five") !== -1) {
				s = s.replace("five", "5")
			} else if (s.search("six") !== -1) {
				s = s.replace("six", "6")
			} else if (s.search("seven") !== -1) {
				s = s.replace("seven", "7")
			} else if (s.search("eight") !== -1) {
				s = s.replace("eight", "8")
			} else if (s.search("lock") !== -1) {
				s = s.replace("lock", "log")
			} else if (s.search("loc") !== -1) {
				s = s.replace("loc", "log")
			}
			if (s.search("Log") !== -1 || s.search("log") !== -1 || s.search("worklog") !== -1) {
				r = parseInt(s.match(/\d+/), 10);
				if (isNaN(r)) {
					r = 1
				}
				if (o.length > 0) {
					for (var l = 0; l < n.items.Details.backlog.length; l++) {
						var u = 0;
						for (var d = 0; d < o.length; d++) {
							if (n.items.Details.backlog[l].name.toLowerCase().search(o[d].toLowerCase()) >= 0) {
								u = u + 1
							}
							for (var c = 0; c < n.items.Details.backlog[l].backlog.length; c++) {
								if (n.items.Details.backlog[l].backlog[c].name.toLowerCase().search(o[d].toLowerCase()) >= 0) {
									u = u + 1
								}
							}
							n.items.Details.backlog[l].count = u
						}
						i.push(n)
					}
				}
				var g = [];
				if (i[0].items !== undefined) {
					for (var f = 0; f < i[0].items.Details.backlog.length; f++) {
						if (i[0].items.Details.backlog[f].count > 0) {
							g.push(i[0].items.Details.backlog[f])
						}
					}
				}
				if (g.length === n.items.Details.backlog.length || g.length === 0) {} else {
					this.getView().byId("idVoiceTablewl").setVisible(true);
					if (r === "") {
						r = "2"
					}
					this.voiceEfforts = r;
					var h = "Log " + r + " Hours";
					for (var c = 0; c < g.length; c++) {
						g[c].btntext = h
					}
					var p = this;
					var m = {
						items: g
					}
				}
				if (m !== undefined) {
					this.getView().byId("idVoiceTablewl").setVisibleRowCount(m.items.length)
				}
				var a = new t;
				a.setData(m);
				this.getView().byId("idVoiceTablewl").setModel(a)
			}
		},
		onPressLogEffortVoice: function (e) {
			if (this.VoiceFlag === "Status") {
				var t = e.getSource().getParent().getParent().getModel().getProperty(e.getSource().getParent().getBindingContext().sPath);
				this.onPressStatusChange(t)
			} else {
				var t = e.getSource().getParent().getParent().getModel().getProperty(e.getSource().getParent().getBindingContext().sPath);
				var a = new Date;
				var s = this;
				var i = new Date(a.getTime() - a.getTimezoneOffset() * 6e4).toISOString().split("T")[0];
				var r = this.getView().getModel("UserData").getData().name + "\\n" + this.getView().getModel("UserData").getData().firstName + " " +
					this.getView().getModel("UserData").getData().lastName;
				var n = i + "T00:00:00.531+0000";
				var l = t.backlogkey;
				var u = this.sJiraAPI + "/rest/api/2/issue/" + l + "/worklog";
				var d = '{"timeSpentSeconds":"' + this.voiceEfforts * 3600 + '","comment":"' + r + '","started":"' + n + '"}';
				jQuery.ajax({
					type: "POST",
					url: this.sDispatchPostCall,
					cache: false,
					dataType: "json",
					data: {
						Url: u,
						Json: d
					},
					success: function (e) {
						o.show("Effort logged successfully");
						s.getView().byId("idVoiceTablewl").setVisible(false);
						s.updateWorklogData(l, r, this.voiceEfforts)
					},
					error: function (e) {
						o.show("Error occured during effort logging")
					}
				})
			}
		},
		onPressStatusChange: function (e) {
			var a = e.backlogkey;
			var s = this;
			s.oPage.setBusy(true);
			if (e.status == "Open") {
				this.voicestatus = "Goto Progress"
			} else if (e.status == "In Testing") {
				this.voicestatus = "Validate"
			}
			var i = this.sJiraAPI + "/rest/api/2/issue/" + a + "/transitions?expand=transitions.fields";
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					Url: i
				},
				success: function (e) {
					s.oPage.setBusy(false);
					var i = JSON.parse(e.Json);
					var r = new t;
					r.setData(i);
					s.getView().setModel(r, "StatusModel");
					s.voicestatuschange(a)
				},
				error: function (e) {
					s.oPage.setBusy(false);
					o.show("Error occured during transition Fetch")
				}
			})
		},
		voicestatuschange: function (e) {
			var t = this.getView().getModel("StatusModel").getData();
			var a = "";
			var s = this;
			var i = this.voicestatus;
			if (i == "next") {
				a = t.transitions[0].id
			} else {
				for (var r = 0; r < t.transitions.length; r++) {
					if (t.transitions[r].name === i) {
						a = t.transitions[r].id
					}
				}
			}
			if (i === "Goto Progress") {
				var n = this.sJiraAPI + "/rest/api/2/issue/" + e;
				jQuery.ajax({
					type: "POST",
					url: this.sDispatchGetCall,
					cache: false,
					dataType: "json",
					data: {
						Url: n
					},
					success: function (t) {
						s.getView().byId("idVoiceTablewl").setVisible(false);
						if (JSON.parse(t.Json).fields.customfield_19640 !== undefined) {
							s.aDOR = JSON.parse(t.Json).fields.customfield_19640;
							s.confirmDOR(s.aDOR, e)
						} else {
							s.gotoProgressTransitionIdforSubtasks(e)
						}
					},
					error: function (e) {
						o.show("Error occured during DOR Fetch")
					}
				})
			} else if (i === "Validate") {
				var l = this.sJiraAPI + "/rest/api/2/issue/" + e;
				jQuery.ajax({
					type: "POST",
					url: this.sDispatchGetCall,
					cache: false,
					dataType: "json",
					data: {
						Url: l
					},
					success: function (t) {
						s.getView().byId("idVoiceTablewl").setVisible(false);
						s.aDOD = JSON.parse(t.Json).fields.customfield_18240;
						s.confirmDOD(s.aDOD, e, a)
					},
					error: function (e) {
						o.show("Error occured during DOD Fetch");
						s.oPage.setBusy(false)
					}
				})
			} else {
				if (a == "") {
					s.getView().byId("idVoiceTablewl").setVisible(false);
					o.show("Status change is not possible")
				} else {
					s.UpdateStatus(e, a)
				}
			}
		},
		loadmybacklog: function () {
			var e = this.getView().getModel("vruserModel").getData();
			var t = this.getView().getModel("UserData").getData();
			var a = "";
			var s = "";
			for (var i = 0; i < e.length; i++) {
				if (t.name === e[i].uid) {
					if (e[i].jiraProject.length > 1) {
						a = e[i].jiraProject.map(function (e) {
							return e["jiraProject"]
						})
					} else {
						a = e[i].jiraProject[0].jiraProject
					}
					a = a.toString();
					s = t.name
				}
			}
			if (this.subtaskprefset === true) {
				var r = this;
				this.aData = [];
				jQuery.ajax({
					type: "GET",
					url: "/VRGET/hello-jira-2.0/fetch-my-all-jira-items?assignee=" + t.name + "&jiraProject=" + a + "",
					cache: false,
					dataType: "json",
					success: function (e) {
						r.oPage.setBusy(false);
						r.aData.push(e);
						r.loadJIRATablebackTasks(r.aData)
					},
					error: function (e) {
						r.oPage.setBusy(false)
					}
				})
			} else {
				var o = this.sJiraAPI + "/rest/api/2/search?jql=assignee%20%3D%20" + t.name +
					"%20AND%20status%20!=%20Done%20AND%20Sprint%20in%20openSprints()";
				var r = this;
				this.aData = [];
				jQuery.ajax({
					type: "GET",
					url: this.sDispatchGetCall,
					cache: false,
					dataType: "json",
					data: {
						Url: o
					},
					success: function (e) {
						// r.oPage.setBusy(false);
						r.aData.push(JSON.parse(e.Json));
						r.loadJIRATableback(r.aData)
					},
					error: function (e) {}
				})
			}
		},
		loadJIRATablebackTasks: function (e) {
			var a = {};
			var s = "";
			var i = [];
			var r = [];
			var o = [];
			var n = new Date;
			var l = new Date(n.getTime() - n.getTimezoneOffset() * 6e4).toISOString().split("T")[0];
			for (var u = 0; u < e[0].issues.length; u++) {
				var d = [];
				if (e[0].issues[u].fields.assignee !== null) {
					s = e[0].issues[u].fields.assignee.displayName
				} else {
					s = ""
				}
				i.push({
					backlogkey: e[0].issues[u].key,
					name: e[0].issues[u].fields.summary,
					totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
					remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
					loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
					comment: "",
					date: l,
					type: true,
					status: e[0].issues[u].fields.status.name,
					summary: e[0].issues[u].fields.summary,
					issuetype: e[0].issues[u].fields.issuetype.name,
					assignee: e[0].issues[u].fields.assignee.name,
					responsible: s,
					updated: e[0].issues[u].fields.updated.slice(0, 10),
					backlog: d,
					itemtype: e[0].issues[u].fields.issuetype.name
				})
			}
			var c = {
				items: {
					Details: {
						backlog: i
					}
				}
			};
			var g = new t;
			g.setData(c);
			this.getView().setModel(g, "vrModel");
			this.getView().getModel("vrModel").refresh()
		},
		loadJIRATableback: function (e) {
			var a = {};
			var s = "";
			var i = [];
			var r = [];
			var o = [];
			var n = new Date;
			var l = new Date(n.getTime() - n.getTimezoneOffset() * 6e4).toISOString().split("T")[0];
			for (var u = 0; u < e[0].issues.length; u++) {
				var d = [];
				if (e[0].issues[u].fields.assignee !== null) {
					s = e[0].issues[u].fields.assignee.displayName
				} else {
					s = ""
				}
				if (e[0].issues[u].fields.subtasks.length > 0 && e[0].issues[u].fields.parent === undefined) {
					for (var c = 0; c < e[0].issues[u].fields.subtasks.length; c++) {
						var g = "";
						for (var f = 0; f < e[0].issues.length; f++) {
							if (e[0].issues[f].key === e[0].issues[u].fields.subtasks[c].key) {
								g = e[0].issues[f].fields.assignee.displayName
							}
						}
						d.push({
							name: e[0].issues[u].fields.subtasks[c].fields.summary,
							backlogkey: e[0].issues[u].fields.subtasks[c].key,
							status: e[0].issues[u].fields.subtasks[c].fields.status.name,
							type: false,
							responsible: g,
							itemtype: e[0].issues[u].fields.subtasks[c].fields.issuetype.name,
							comment: "",
							date: l
						})
					}
					i.push({
						backlogkey: e[0].issues[u].key,
						name: e[0].issues[u].fields.summary,
						totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
						comment: "",
						date: l,
						type: true,
						status: e[0].issues[u].fields.status.name,
						summary: e[0].issues[u].fields.summary,
						issuetype: e[0].issues[u].fields.issuetype.name,
						assignee: e[0].issues[u].fields.assignee.name,
						responsible: s,
						updated: e[0].issues[u].fields.updated.slice(0, 10),
						backlog: d,
						itemtype: e[0].issues[u].fields.issuetype.name,
						labels: e[0].issues[u].fields.labels
					})
				} else if (e[0].issues[u].fields.parent === undefined) {
					i.push({
						backlogkey: e[0].issues[u].key,
						name: e[0].issues[u].fields.summary,
						totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
						comment: "",
						date: l,
						type: true,
						status: e[0].issues[u].fields.status.name,
						summary: e[0].issues[u].fields.summary,
						issuetype: e[0].issues[u].fields.issuetype.name,
						assignee: e[0].issues[u].fields.assignee.name,
						responsible: s,
						updated: e[0].issues[u].fields.updated.slice(0, 10),
						backlog: d,
						itemtype: e[0].issues[u].fields.issuetype.name,
						labels: e[0].issues[u].fields.labels
					})
				}
			}
			var h = {
				items: {
					Details: {
						backlog: i
					}
				}
			};
			var p = new t;
			p.setData(h);
			this.getView().setModel(p, "vrModel");
			this.getView().getModel("vrModel").refresh()
		},
		onLoadJSON: function () {
			var e = {
				items: {
					Details: {
						backlog: [{
							name: "Maintainance",
							totaleffort: 36,
							remainingeffort: 20,
							loggedeffort: 16,
							comment: "",
							date: "2020-05-22",
							type: true,
							backlog: [{
								name: "LT Maintainance",
								type: false
							}, {
								name: "TDMS Maintainance",
								type: false
							}]
						}]
					}
				}
			}
		},
		recognizeBacklog: function (e) {
			this.aTranscripts = {
				Transcript: e
			};
			var t = this;
			var a = new Date;
			var s = e.trim();
			if (s.search("ed") !== -1 || s.search("was") !== -1 || s.search("were") !== -1 || s.search("yesterday") !== -1 || s.search(
					"Yesterday") !== -1) {
				a.setDate(a.getDate() - 1);
				var i = a.getMonth() + 1;
				this.day = a.getFullYear() + "-" + (i < 10 ? "0" : "") + i + "-" + a.getDate()
			} else {
				this.day = new Date(a.getTime() - a.getTimezoneOffset() * 6e4).toISOString().split("T")[0]
			}
			var r = s.replace(/(\b(\w{1,3})\b(\s|$))/g, "").split(" ");
			var o = this.getView().getModel("BaseModel").getData();
			if (r.length > 0) {
				for (var n = 0; n < o.items.Details.backlog.length; n++) {
					var l = 0;
					for (var u = 0; u < r.length; u++) {
						if (o.items.Details.backlog[n].name.toLowerCase().search(r[u].toLowerCase()) >= 0) {
							l = l + 1
						}
						for (var d = 0; d < o.items.Details.backlog[n].backlog.length; d++) {
							if (o.items.Details.backlog[n].backlog[d].name.toLowerCase().search(r[u].toLowerCase()) >= 0) {
								l = l + 1
							}
						}
						o.items.Details.backlog[n].count = l
					}
					this.aBacklogFinal.push(o);
					this.bindjiratotable(this.aBacklogFinal)
				}
			}
		},
		bindjiratotable: function (e) {
			var a = [];
			for (var s = 0; s < e[0].items.Details.backlog.length; s++) {
				if (e[0].items.Details.backlog[s].count > 0) {
					e[0].items.Details.backlog[s].date = this.day;
					a.push(e[0].items.Details.backlog[s])
				}
			}
			var i = {
				items: {
					Details: {
						backlog: a
					}
				}
			};
			this.oBenchMarking.backlogCountBySpeech = a.length;
			var r = new t;
			r.setData(i);
			this.getView().setModel(r, "vrModel")
		},
		onPressWorklog: function (e) {
			var t = e.getSource();
			this.worklogPath = t.getParent()._getPropertiesToPropagate().oBindingContexts.vrModel.sPath;
			this.byId("actionSheetworklog").openBy(t)
		},
		onPressStatus: function (e) {
			var t = this;
			var a = e.getSource();
			if (a.getBindingInfo("visible") !== undefined) {
				this.statusPath = a.getBindingInfo("visible").binding.getContext().sPath
			} else {
				this.statusPath = a.oPropagatedProperties.oBindingContexts.vrModel.sPath
			}
			this.sIssueID = this.getView().getModel("vrModel").getProperty(this.statusPath).backlogkey;
			this.oPage = this.byId("page");
			this.oPage.setBusy(true);
			this.onLoadStatusButtons(a)
		},
		onLoadStatusButtons: function (e) {
			var a = this;
			for (var s = 0; s < this.getView().byId("actionSheetstatus").getAggregation("buttons").length; s++) {
				this.getView().byId("actionSheetstatus").getAggregation("buttons")[s].setVisible(false)
			}
			var i = this.getView().getModel("vrModel").getProperty(this.statusPath).backlogkey;
			var r = this.sJiraAPI + "/rest/api/2/issue/" + i + "/transitions?expand=transitions.fields";
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					Url: r
				},
				success: function (s) {
					var i = JSON.parse(s.Json);
					var r = new t;
					r.setData(i);
					a.getView().setModel(r, "StatusModel");
					a.setStatusButtonVisibility(e);
					a.oPage.setBusy(false)
				},
				error: function (e) {
					a.oPage.setBusy(false)
				}
			})
		},
		setStatusButtonVisibility: function (e) {
			var t = this.getView().getModel("StatusModel").getData();

			for (var a = 0; a < this.getView().byId("actionSheetstatus").getAggregation("buttons").length; a++) {
				for (var s = 0; s < t.transitions.length; s++) {
					if (this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].getProperty("text") === t.transitions[s].name) {
						this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].setVisible(true)
					}
					if (this.getView().getModel("vrModel").getProperty(this.statusPath).status === "Open") {
						if (this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].getProperty("text") === "Goto Progress") {
							this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].setVisible(true)
						}
					}
					if (this.getView().getModel("vrModel").getProperty(this.statusPath).status === "In Testing") {
						if (this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].getProperty("text") === "Validate") {
							this.getView().byId("actionSheetstatus").getAggregation("buttons")[a].setVisible(true)
						}
					}
				}
			}
			this.byId("actionSheetstatus").openBy(e)
		},
		onPressDoD: function (e) {
			var t = e.getSource();
			if (!this._dodDialog) {
				a.load({
					name: "Capacity-Planning.Capacity_Planning_App.fragments.DoDConfirmation",
					controller: this
				}).then(function (e) {
					this._dodDialog = e;
					this.getView().addDependent(this._dodDialog);
					this._dodDialog.open(t);
					this.showRelaventDoD();
				}.bind(this))
			} else {
				this._dodDialog.open(t)
				this.showRelaventDoD();
			}
		},
		onPresscloseConfirmDoD: function () {
			this._dodDialog.close();
			this.oPage.setBusy(false);
		},
		onPressConfirmDoD: function () {
			this.afterDoDConfirmation.bind(this)();
			this.onPresscloseConfirmDoD();
		},
		showRelaventDoD: function () {
			var label = this.getView().getModel("vrModel").getProperty(this.statusPath).labels[0];
			if (label == "TestCase/Document") {
				for (const d of sap.ui.getCore().byId("dodVoxId").getItems()) {
					d.setVisible(false);
				}
				sap.ui.getCore().byId("dodVoxId").getItems()[7].setVisible(true);
			} else {
				for (const d of sap.ui.getCore().byId("dodVoxId").getItems()) {
					d.setVisible(true);
				}
				sap.ui.getCore().byId("dodVoxId").getItems()[7].setVisible(false);
			}
		},
		showUserinfo: function (e) {
			var t = e.getSource();
			if (!this._oPopover) {
				a.load({
					name: "Capacity-Planning.Capacity_Planning_App.fragments.userinfo",
					controller: this
				}).then(function (e) {
					this._oPopover = e;
					this.getView().addDependent(this._oPopover);
					this._oPopover.openBy(t)
				}.bind(this))
			} else {
				this._oPopover.openBy(t)
			}
		},
		showInformation: function (e) {
			if (!this._oInformationDialog) {
				this._oInformationDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.information", this);
				this.getView().addDependent(this._oInformationDialog)
			}
			this._oInformationDialog.open();
			var t = new sap.ui.core.HTML("l1");
			t.setContent(
				'<p class="p1"><strong>Hello Jira!</strong></p><p class="p1">This is a Speech based Jira update using Machine Learning, application which helps you to use Jira more efficiently.</p><p class="p1">The demo of the tool can be found here: <a href="https://video.sap.com/media/1_i30iz2nb">Demo Video</a></p><p class="p2">&nbsp;</p><p class="p1"><strong>Speech Feature:</strong></p><p class="p1">When you click the microphone icon, the application starts listening to you. As you speak, it identifies relevant Jira items and also actions such as, logging of efforts, change of status etc. You can choose relevant action to log efforts or change the status or do additional actions based on the identified Jira Items.</p><p class="p2">&nbsp;</p><p class="p1"><strong>Logging of efforts or change of status:</strong></p><p class="p1">You can add individual or multiple Jira items using <strong>Add Jira Items</strong>. You can do a free text search of any Jira items based on the summary, description, ID, status or name of the person assigned to. After the items are added, you can either change the status or log efforts using corresponding buttons. You can log efforts on the previous date too, using the date option. By default it will log for the current date.</p><p class="p2">&nbsp;</p><p class="p1"><strong>Show Items</strong></p><ul type="disc"><li class="p1"><strong><em>Show Latest Items</em></strong> will show the Jira items where you have logged efforts or you have been assigned to, during the current sprint.</li><li class="p1"><strong><em>Show My Items</em></strong> will show the Jira items which you have been assigned to.</li></ul><p class="p2">&nbsp;</p><p class="p1"><strong>People View</strong></p><p class="p1">This provides a consolidated view of the whole team and the items they are assigned to, along with the status.</p><p class="p2">&nbsp;</p><p class="p1"><strong>Status View</strong></p><p class="p1">This provides a consolidated view based on the status of Jira items and the assignees.</p><p class="p2">&nbsp;</p><p class="p1"><strong>Release View</strong></p><p class="p1">Based on the Release Version, it gives an overview of capacity utilisation for all the Epics in the release version chosen. Jira Items must be issues in the EPIC to see the capacity utilisation.<span class="apple-converted-space">&nbsp;</span></p><p class="p2">&nbsp;</p><p class="p2"><strong>Feedback</strong></p><p class="p1">You may report any issues or provide your feedback to DL PI S4HANA CFND DT Dev VRJIRAML <a href="mailto:DL_5E8AD1350E4364693234F52D@global.corp.sap">DL_5E8AD1350E4364693234F52D@global.corp.sap</a></p><p class="p2">&nbsp;</p><p class="p2"><strong>Community</strong></p><p class="p1">Join the Hello Jira! distribution list to keep yourself updated about the latest information and features. Join via this link: <a title="https://profiles.wdf.sap.corp/groups/5fabb28f1dfe00027e55af66/users" href="https://profiles.wdf.sap.corp/groups/5fabb28f1dfe00027e55af66/users">https://profiles.wdf.sap.corp/groups/5fabb28f1dfe00027e55af66/users</a></p><div><p class="p1">&nbsp;</p></div>\r\n'
			);
			sap.ui.getCore().byId("idVerticalInfo").addContent(t)
		},
		onInfoCancelButton: function () {
			this._oInformationDialog.close()
		},
		showUserPreference: function (e) {
			var t = e.getSource();
			if (!this._oPopoveruser) {
				a.load({
					name: "Capacity-Planning.Capacity_Planning_App.fragments.userPreference",
					controller: this
				}).then(function (e) {
					this._oPopoveruser = e;
					this.getView().addDependent(this._oPopoveruser);
					this._oPopoveruser.openBy(t)
				}.bind(this))
			} else {
				this._oPopoveruser.openBy(t)
			}
		},
		handleSavePreference: function () {
			if (this.getView().getModel("PreferenceModel").getData().Comment === true) {
				var e = "Yes"
			} else {
				var e = "No"
			}
			if (this.getView().getModel("PreferenceModel").getData().Email === true) {
				var t = "Yes"
			} else {
				var t = "No"
			}
			if (this.getView().getModel("PreferenceModel").getData().Predict === true) {
				var a = "Yes"
			} else {
				var a = "No"
			}
			if (this.getView().getModel("PreferenceModel").getData().Subtask === true) {
				var s = "Yes"
			} else {
				var s = "No"
			}
			var i = this.getView().getModel("UserData").getData().name;
			var r = {
				userId: this.getView().getModel("UserData").getData().name,
				isEmailEnabled: t,
				isCommentEnabled: e,
				isPredictedEffort: a,
				isSubTaskLavelView: s
			};
			var n = JSON.stringify(r);
			this._oPopoveruser.close();
			if (this.getView().getModel("PreferenceModel").getData().Comment === true) {
				this.getView().byId("idTableComment").setVisible(true)
			} else {
				this.getView().byId("idTableComment").setVisible(false)
			}
			if (this.getView().getModel("PreferenceModel").getData().Predict === true) {
				this.getView().byId("idTablePredictedValue").setVisible(true)
			} else {
				this.getView().byId("idTablePredictedValue").setVisible(false)
			}
			if (this.getView().getModel("PreferenceModel").getData().Subtask === true) {
				this.subtaskprefset = true
			} else {
				this.subtaskprefset = false
			}
			var l = this;
			var prefExists = this.preferenceData.userId !== undefined;
			if (!prefExists) {
				jQuery.ajax({
					type: "POST",
					contentType: "application/json",
					url: "/odata/v4/capacity-planning/UserPreferences",
					dataType: "json",
					async: true,
					data: n,
					success: function (e, t, a) {
						o.show("User Preference Saved Successfully");
						l.preferenceData.userId = r.userId;
						l.loadmybacklog()
					},
					error: function () {
						o.show("Error occured")
					}
				})
			} else {
				jQuery.ajax({
					type: "PATCH",
					contentType: "application/json",
					url: "/odata/v4/capacity-planning/UserPreferences(userId='" + i + "')",
					dataType: "json",
					async: true,
					data: n,
					success: function (e, t, a) {
						o.show("User Preference Saved Successfully");
						if (l.getView().getModel("PreferenceModel").getData().Subtask === true) {
							l.loadmybacklog()
						}
					},
					error: function () {
						o.show("Error occured")
					}
				})
			}
		},
		onPressRecentlyLogged: function (e) {
			if (e.getParameters("item").item.getProperty("text") === "Show Latest Items") {
				this.oPage.setBusy(true);
				this.onLoadRecentlyloggednew()
			} else {
				this.oPage.setBusy(true);
				this.loadmybacklog()
			}
		},
		onPressDifferentViews: function (e) {
			if (e.getParameters("item").item.getProperty("text") === "People View") {
				this.onPressConsolidatedView()
			} else if (e.getParameters("item").item.getProperty("text") === "Status View") {
				this.onPressStatusView()
			} else if (e.getParameters("item").item.getProperty("text") === "Insight View") {
				this.onLoadInisghtPopup()
			} else {
				this.onPressRelelaseView()
			}
		},
		onLoadRecentlyloggednew: function () {
			var e = this;
			var t = [];
			var a = this.getView().getModel("vruserModel").getData();
			var s = this.getView().getModel("UserData").getData();
			var i = "";
			var r = "";
			for (var n = 0; n < a.length; n++) {
				if (s.name === a[n].uid) {
					if (a[n].jiraProject.length > 1) {
						i = a[n].jiraProject.map(function (e) {
							return e["jiraProject"]
						})
					} else {
						i = a[n].jiraProject[0].jiraProject
					}
					i = i.toString();
					r = s.name
				}
			}
			i = i.replace(/,/g, '","');
			i = '"' + i + '"';
			jQuery.ajax({
				type: "GET",
				url: "/VRGET/hello-jira-2.0/fetch-logged-by-me?assignee=" + r + "&jiraProject=" + i,
				cache: false,
				dataType: "json",
				success: function (t) {
					e.loadHistoryTable(t);
					e.oPage.setBusy(false)
				},
				error: function (t) {
					o.show("No data found during Recently logged Fetch");
					e.oPage.setBusy(false)
				}
			})
		},
		onhistoryCancelButton: function () {
			this._oRecentlyLoggedDialog.close()
		},
		onPressmailPlanning: function () {
			if (!this._oMailPlannerDialog) {
				this._oMailPlannerDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.mailPlanner", this);
				this.getView().addDependent(this._oMailPlannerDialog)
			}
			// this._oMailPlannerDialog.setConfirmButtonText("Add");
			this._oMailPlannerDialog.open();
			// this.addButtonFlag = parseInt(this.addButtonFlag) + 1;
			// this.oBenchMarking.btnAddJiraItemEnabled = "Yes"
		},
		closeNotifyDialog: function () {
			this._oMailPlannerDialog.close();
		},
		onPressAddBacklog: function () {
			if (!this._oAddBacklogDialog) {
				this._oAddBacklogDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.addbacklog", this);
				this.getView().addDependent(this._oAddBacklogDialog)
			}
			this._oAddBacklogDialog.setConfirmButtonText("Add");
			this._oAddBacklogDialog.open();
			this.addButtonFlag = parseInt(this.addButtonFlag) + 1;
			this.oBenchMarking.btnAddJiraItemEnabled = "Yes"
		},
		onBacklogCancelButton: function () {
			this._oAddBacklogDialog.close()
		},
		onLoadBacklogJSON: function (e) {
			var t = this.getView().getModel("vruserModel").getData();
			var a = this.getView().getModel("UserData").getData();
			var s = e.replace(/,/g, "%22,%20%22");
			for (var i = 0; i < t.length; i++) {
				if (a.name === t[i].uid) {
					if (t[i].jiraProject.length > 1) {
						var r = this.sJiraAPI + "/rest/api/2/search?jql=summary%20~%20%27cross%27%20AND%20project%20in%20(%22" + s +
							"%22)%20AND%20status%20!=%20Done%20AND%20Sprint%20in%20openSprints()"
					} else {
						var r = this.sJiraAPI + "/rest/api/2/search?jql=project=%22" + e + "%22%20and%20sprint%20in%20openSprints(%22" + e +
							"%22)%20and%20issuetype%20in%20(Activity,%20%22Backlog%20Item%22,%20Bug,Idea,%20%22Customer%20Message%22,%20%22Internal%20Message%22,Task)&maxResults=-1"
					}
				}
			}
			var o = this;
			this.aData = [];
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					Url: r
				},
				success: function (e) {
					o.aData.length = 0;
					o.aData.push(JSON.parse(e.Json));
					o.backlodDatad3 = o.aData;
					o.loadJIRATable(o.aData)
				},
				error: function (e) {}
			})
		},
		loadActiveSprint: function (e) {
			var t;
			if (e === "DSCEDITIONPPDS") {
				t = "DSC Edition : PP/DS"
			} else {
				t = e
			}
			var a = e.replace(/,/g, "%22,%20%22");
			var s = this.sJiraAPI + "/rest/agile/1.0/board?name=" + t + "&type=scrum";
			var i = "";
			var r = this;
			r.cData = [];
			jQuery.ajax({
				type: "GET",
				url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					Url: s
				},
				success: function (e) {
					r.cData.push(JSON.parse(e.Json));
					if (r.cData[0].total > 1) {
						r.jiraboardid = r.cData[0].values[1].id
					} else {
						r.jiraboardid = r.cData[0].values[0].id
					}
					r.loadTaktID(r.jiraboardid)
				},
				error: function (e) {}
			})
		},
		loadTaktID: function (e) {
			var t = this.sJiraAPI + "/rest/agile/1.0/board/" + e + "/sprint?state=active";
			var a = "";
			var s = this;
			s.bData = [];
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					Url: t
				},
				success: function (e) {
					s.bData.push(JSON.parse(e.Json));
					if (s.bData[0].values.length > 0) {
						s.sprintid = s.bData[0].values[0].name
					} else {
						s.sprintid = ""
					}
					s.getView().byId("idActiveSprintname").setValue(s.sprintid)
				},
				error: function (e) {}
			})
		},
		loadJIRATable: function (e) {
			var a = {};
			var s = "";
			var i = [];
			var r = [];
			var o = [];
			var n = new Date;
			var l = new Date(n.getTime() - n.getTimezoneOffset() * 6e4).toISOString().split("T")[0];
			for (var u = 0; u < e[0].issues.length; u++) {
				var d = [];
				if (e[0].issues[u].fields.assignee !== null) {
					s = e[0].issues[u].fields.assignee.displayName
				} else {
					s = ""
				}
				if (e[0].issues[u].fields.subtasks.length > 0 && e[0].issues[u].fields.parent === undefined) {
					r.push({
						backlogkey: e[0].issues[u].key,
						name: e[0].issues[u].fields.summary,
						priority: e[0].issues[u].fields.priority.name,
						totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
						comment: "",
						date: "",
						type: true,
						status: e[0].issues[u].fields.status.name,
						summary: e[0].issues[u].fields.summary,
						issuetype: e[0].issues[u].fields.issuetype.name,
						assignee: e[0].issues[u].fields.assignee.name,
						responsible: s,
						updated: e[0].issues[u].fields.updated.slice(0, 10),
						itemtype: e[0].issues[u].fields.issuetype.name,
						labels: e[0].issues[u].fields.labels
					});
					for (var c = 0; c < e[0].issues[u].fields.subtasks.length; c++) {
						var g = "";
						for (var f = 0; f < e[0].issues.length; f++) {
							if (e[0].issues[f].key === e[0].issues[u].fields.subtasks[c].key) {
								if (e[0].issues[f].fields.assignee !== null) {
									g = e[0].issues[f].fields.assignee.displayName
								} else {
									g = ""
								}
							}
						}
						r.push({
							backlogkey: e[0].issues[u].fields.subtasks[c].key,
							name: e[0].issues[u].fields.summary,
							priority: e[0].issues[u].fields.priority.name,
							totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
							remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
							loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
							comment: "",
							date: "",
							type: true,
							status: e[0].issues[u].fields.subtasks[c].fields.status.name,
							responsible: g,
							updated: e[0].issues[u].fields.updated.slice(0, 10),
							subtaskname: e[0].issues[u].fields.subtasks[c].fields.summary,
							itemtype: e[0].issues[u].fields.subtasks[c].fields.issuetype.name,
							labels: e[0].issues[u].fields.labels

						});
						o.push({
							backlogkey: e[0].issues[u].fields.subtasks[c].key,
							name: e[0].issues[u].fields.subtasks[c].fields.summary,
							priority: e[0].issues[u].fields.subtasks[c].fields.priority.name,
							totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
							remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
							loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
							comment: "",
							date: "",
							type: true,
							status: e[0].issues[u].fields.subtasks[c].fields.status.name,
							responsible: g,
							updated: e[0].issues[u].fields.updated.slice(0, 10),
							itemtype: e[0].issues[u].fields.subtasks[c].fields.issuetype.name
						});
						d.push({
							name: e[0].issues[u].fields.subtasks[c].fields.summary,
							backlogkey: e[0].issues[u].fields.subtasks[c].key,
							priority: e[0].issues[u].fields.subtasks[c].fields.priority.name,
							status: e[0].issues[u].fields.subtasks[c].fields.status.name,
							type: false,
							responsible: g,
							itemtype: e[0].issues[u].fields.subtasks[c].fields.issuetype.name,
							comment: "",
							date: l
						})
					}
					i.push({
						backlogkey: e[0].issues[u].key,
						name: e[0].issues[u].fields.summary,
						priority: e[0].issues[u].fields.priority.name,
						totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
						comment: "",
						date: "",
						type: true,
						status: e[0].issues[u].fields.status.name,
						summary: e[0].issues[u].fields.summary,
						issuetype: e[0].issues[u].fields.issuetype.name,
						assignee: e[0].issues[u].fields.assignee.name,
						responsible: s,
						updated: e[0].issues[u].fields.updated.slice(0, 10),
						backlog: d,
						itemtype: e[0].issues[u].fields.issuetype.name
					});
					o.push({
						backlogkey: e[0].issues[u].key,
						name: e[0].issues[u].fields.summary,
						priority: e[0].issues[u].fields.priority.name,
						totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
						comment: "",
						date: "",
						type: true,
						status: e[0].issues[u].fields.status.name,
						responsible: s,
						updated: e[0].issues[u].fields.updated.slice(0, 10),
						backlog: d,
						itemtype: e[0].issues[u].fields.issuetype.name
					})
				} else if (e[0].issues[u].fields.parent === undefined) {
					i.push({
						backlogkey: e[0].issues[u].key,
						name: e[0].issues[u].fields.summary,
						priority: e[0].issues[u].fields.priority.name,
						totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
						comment: "",
						date: "",
						type: true,
						status: e[0].issues[u].fields.status.name,
						summary: e[0].issues[u].fields.summary,
						issuetype: e[0].issues[u].fields.issuetype.name,
						assignee: e[0].issues[u].fields.assignee.name,
						responsible: s,
						updated: e[0].issues[u].fields.updated.slice(0, 10),
						backlog: d,
						itemtype: e[0].issues[u].fields.issuetype.name
					});
					r.push({
						backlogkey: e[0].issues[u].key,
						name: e[0].issues[u].fields.summary,
						priority: e[0].issues[u].fields.priority.name,
						totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
						comment: "",
						date: "",
						type: true,
						status: e[0].issues[u].fields.status.name,
						summary: e[0].issues[u].fields.summary,
						issuetype: e[0].issues[u].fields.issuetype.name,
						assignee: e[0].issues[u].fields.assignee.name,
						responsible: s,
						updated: e[0].issues[u].fields.updated.slice(0, 10),
						subtaskname: "",
						subtaskbacklogkey: "",
						subtaskstatus: "",
						itemtype: e[0].issues[u].fields.issuetype.name
					});
					o.push({
						backlogkey: e[0].issues[u].key,
						name: e[0].issues[u].fields.summary,
						priority: e[0].issues[u].fields.priority.name,
						totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
						comment: "",
						date: "",
						type: true,
						status: e[0].issues[u].fields.status.name,
						responsible: s,
						updated: e[0].issues[u].fields.updated.slice(0, 10),
						subtaskname: "",
						subtaskbacklogkey: "",
						subtaskstatus: "",
						itemtype: e[0].issues[u].fields.issuetype.name
					})
				} else {
					o.push({
						backlogkey: e[0].issues[u].key,
						name: e[0].issues[u].fields.summary,
						priority: e[0].issues[u].fields.priority.name,
						totaleffort: parseFloat(e[0].issues[u].fields.timeoriginalestimate / 3600),
						remainingeffort: parseFloat(e[0].issues[u].fields.timeestimate / 3600),
						loggedeffort: parseFloat(e[0].issues[u].fields.timespent / 3600),
						comment: "",
						date: "",
						type: true,
						status: e[0].issues[u].fields.status.name,
						responsible: s,
						updated: e[0].issues[u].fields.updated.slice(0, 10),
						itemtype: e[0].issues[u].fields.issuetype.name
					});
				}
			}
			if (this.getView().getModel("MLModel") !== undefined) {
				var h = this.getView().getModel("MLModel").getData();
				for (var f = 0; f < i.length; f++) {
					for (var p = 0; p < h.length; p++) {
						if (i[f].backlogkey === h[p]["Issue key"]) {
							i[f].predictedValue = parseInt((h[p]["Original Estimate"] - h[p].Predicted) / 3600)
						}
					}
				}
			}
			var m = {
				items: {
					Details: {
						backlog: i
					}
				}
			};
			var v = new t;
			v.setData(m);
			this.getView().setModel(v, "BaseModel");
			sap.ui.getCore().setModel(v, "BaseModelCore");
			if (this.getView().getModel("MLModel") !== undefined) {
				for (var y = 0; y < r.length; y++) {
					for (var b = 0; b < h.length; b++) {
						if (r[y].backlogkey === h[b]["Issue key"]) {
							r[y].predictedValue = parseInt((h[b]["Original Estimate"] - h[b].Predicted) / 3600)
						}
					}
				}
			}
			var D = {
				items: {
					Details: {
						backlog: r
					}
				}
			};
			var v = new t;
			v.setData(D);
			this.getView().setModel(v, "AddJIraBaseModel");
			var w = {
				items: {
					Details: {
						backlog: o
					}
				}
			};
			var v = new t;
			v.setData(w);
			this.getView().setModel(v, "AddChartBaseModel");
			sap.ui.getCore().setModel(v, "BaseModelCore");
			this.oPage.setBusy(false);
		},
		handleBacklogPress: function (e) {
			var t = e.getSource().getBindingInfo("text").binding.getModel().getProperty(e.getSource().getBindingInfo("text").binding.oContext.sPath)
				.backlogkey;
			var a = this.sJiraAPI + "/browse/" + t;
			sap.m.URLHelper.redirect(a, true)
		},
		handleBacklogNewItemPress: function (e) {
			var t = e.getSource().getBindingInfo("text").binding.getModel().getProperty(e.getSource().getBindingInfo("text").binding.oContext.sPath)
				.backlogkey;
			var a = this.sJiraAPI + "/browse/" + t;
			sap.m.URLHelper.redirect(a, true)
		},
		handleAddSearch: function (e) {
			var t = e.getParameter("value");
			var a = new i("name", r.Contains, t);
			var s = new i("status", r.Contains, t);
			var o = new i("responsible", r.Contains, t);
			var n = new i("backlogkey", r.Contains, t);
			var l = new i("subtaskname", r.Contains, t);
			var u = new i([a, s, o, n, l], false);
			var d = e.getSource().getBinding("items");
			d.filter([u])
		},
		handleAddConfirm: function (e) {
			var a = new Date;
			var s = new Date(a.getTime() - a.getTimezoneOffset() * 6e4).toISOString().split("T")[0];
			var i = new t;
			var r = [];
			var o = e.getSource().getBinding("items");
			o.filter([]);
			var n = e.getParameter("selectedContexts");
			for (var l = 0; l < n.length; l++) {
				var u = n[l].sPath;
				n[l].getModel().getProperty(u).date = s;
				if (n[l].getModel().getProperty(u).subtaskname !== "") {
					var d = n[l].getModel().getProperty(u).name;
					var c = this.getView().getModel("BaseModel");
					for (var g = 0; g < c.getData().items.Details.backlog.length; g++) {
						if (d === c.getData().items.Details.backlog[g].name) {
							c.getData().items.Details.backlog[g].date = s;
							r.push(c.getData().items.Details.backlog[g])
						}
					}
				} else {
					r.push(n[l].getModel().getProperty(u))
				}
			}
			//this.oBenchMarking.backlogCountByBtnAddJiraItem = r.length;
			//this.onSavebenchmarking(this.oBenchMarking);
			var f = {
				items: {
					Details: {
						backlog: r
					}
				}
			};
			i.setData(f);
			if (this.getView().getModel("vrModel") === undefined) {
				this.getView().setModel(i, "vrModel")
			} else {
				for (var h = 0; h < f.items.Details.backlog.length; h++) {
					this.getView().getModel("vrModel").getData().items.Details.backlog.push(f.items.Details.backlog[h]);
					var p = this.getView().getModel("vrModel").getData().items.Details.backlog;
					this.getView().getModel("vrModel").getData().items.Details.backlog = p.reduce((e, t) => {
						if (!e.some(e => e.key === t.key && e.name === t.name)) {
							e.push(t)
						}
						return e
					}, []);
					this.getView().getModel("vrModel").refresh()
				}
			}
		},
		onPressWorklogItem: function (e) {
			var t = e.getSource().getProperty("text");
			var a = this.getView().getModel("vrModel").getProperty(this.worklogPath).comment;
			var s = this;
			var i = this.getView().getModel("vrModel").getProperty(this.worklogPath);
			var r = this.getView().getModel("UserData").getData().name + "\\n" + this.getView().getModel("UserData").getData().firstName + " " +
				this.getView().getModel("UserData").getData().lastName + "\\n" + this.getView().getModel("vrModel").getProperty(this.worklogPath).comment;
			var n = this.getView().getModel("vrModel").getProperty(this.worklogPath).date + "T00:00:00.531+0000";
			var l = this.sJiraAPI + "/rest/api/2/issue/" + i.backlogkey + "/worklog";
			var u = '{"timeSpentSeconds":"' + t * 3600 + '","comment":"' + r + '","started":"' + n + '"}';
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchPostCall,
				cache: false,
				dataType: "json",
				data: {
					Url: l,
					Json: u
				},
				success: function (e) {
					o.show("Effort logged successfully");
					s.oPage.setBusy(false);
					//s.oBenchMarking.backLogKey = i.backlogkey;
					//s.oBenchMarking.backlogSummary = i.name;
					//s.oBenchMarking.worklogHours = t * 3600;
					//s.oBenchMarking.comment = r;
					//s.onSavebenchmarking(s.oBenchMarking);
					s.updateWorklogData(i.backlogkey, a, t)
				},
				error: function (e) {
					o.show("Error occured during effort logging");
					s.oPage.setBusy(false)
				}
			})
		},
		onPressStatusItem: function (e) {
			var t = this;
			var a = e.getSource().getProperty("text");
			var s = this.getView().getModel("vrModel").getProperty(this.statusPath).backlogkey;
			this.SubTaskStatusComment = this.getView().getModel("vrModel").getProperty(this.statusPath).comment;
			var i = this.getView().getModel("StatusModel").getData();
			var r = "";
			this.oPage.setBusy(true);
			t.oBenchMarking.backLogKey = this.getView().getModel("vrModel").getProperty(this.statusPath).backlogkey;
			t.oBenchMarking.backlogSummary = this.getView().getModel("vrModel").getProperty(this.statusPath).name;
			for (var n = 0; n < i.transitions.length; n++) {
				if (i.transitions[n].name === a) {
					r = i.transitions[n].id
				}
			}
			if (a === "Goto Progress") {
				var l = this.sJiraAPI + "/rest/api/2/issue/" + this.getView().getModel("vrModel").getProperty(this.statusPath).backlogkey;
				jQuery.ajax({
					type: "POST",
					url: this.sDispatchGetCall,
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
						o.show("Error occured during DOR Fetch")
					}
				})
			} else if (a === "Validate") {
				this.onPressDoD(e);
				// this.afterDoDConfirmation();
			} else {
				t.UpdateStatus(s, r)
			}
		},
		afterDoDConfirmation: function (s) {
			var s = this.getView().getModel("vrModel").getProperty(this.statusPath).backlogkey;
			var that = this;
			var u = this.sJiraAPI + "/rest/api/2/issue/" + s;
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					Url: u
				},
				success: function (e) {
					that.aDOD = JSON.parse(e.Json).fields.customfield_18240;
					that.confirmDOD(that.aDOD, s, r)
				},
				error: function (e) {
					o.show("Error occured during DOD Fetch");
					that.oPage.setBusy(false)
				}
			})
		},
		onSelectDoDConfirmation: function (oEvent) {
			var confirmEnabled = true;
			var label = this.getView().getModel("vrModel").getProperty(this.statusPath).labels[0];
			if (label == "TestCase/Document") {
				// for (const d in oEvent.getSource().getParent().getItems()){
				if (!oEvent.getSource().getParent().getItems()[7].getSelected()) {
					confirmEnabled = false;
					// sap.ui.getCore().byId("dodConfirmId").setEnabled(false);
					return
				}
				// }
				// oEvent.getSource().getParent().getItems()[7].setVisible(true);
			} else {
				for (const d in oEvent.getSource().getParent().getItems()) {
					if (!oEvent.getSource().getParent().getItems()[d].getSelected() && d != 7) {
						confirmEnabled = false;
						// sap.ui.getCore().byId("dodConfirmId").setEnabled(false);
						return
					}
				}
				// oEvent.getSource().getParent().getItems()[7].setVisible(false);
			}

			// for(const d of oEvent.getSource().getParent().getItems()){
			// 	if(!d.getSelected()){
			// 		confirmEnabled = false;
			// 		sap.ui.getCore().byId("dodConfirmId").setEnabled(false);
			// 		return
			// 	}
			// }
			// sap.ui.getCore().byId("dodConfirmId").setEnabled(true);
		},
		UpdateStatus: function (e, t) {
			var a = this;
			this.aCurrentStatus = e;
			var s = this.sJiraAPI + "/rest/api/2/issue/" + e + "/transitions";
			var i = '{"fields": {},"transition": {"id":' + t + "}}";
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchPostCall,
				cache: false,
				dataType: "json",
				data: {
					Url: s,
					Json: i
				},
				success: function (e) {
					o.show("Status is updated successfully");
					a.updateStatusModel(a.aCurrentStatus);
					a.oPage.setBusy(false)
				},
				error: function (e) {
					o.show("Error occured during status update");
					a.oPage.setBusy(false)
				}
			})
		},
		updateWorklogData: function (e, t, a) {
			var s = this;
			var i = this.sJiraAPI + "/rest/api/2/issue/" + e;
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					Url: i
				},
				success: function (i) {
					var r = JSON.parse(i.Json);
					for (var o = 0; o < s.getView().getModel("vrModel").getData().items.Details.backlog.length; o++) {
						if (s.getView().getModel("vrModel").getData().items.Details.backlog[o].backlogkey === e) {
							s.getView().getModel("vrModel").getData().items.Details.backlog[o].totaleffort = parseFloat(r.fields.timeoriginalestimate /
								3600);
							s.getView().getModel("vrModel").getData().items.Details.backlog[o].remainingeffort = parseFloat(r.fields.timeestimate / 3600);
							s.getView().getModel("vrModel").getData().items.Details.backlog[o].loggedeffort = parseFloat(r.fields.timespent / 3600);
							s.getView().getModel("vrModel").refresh()
						}
					}
					if (s.getView().getModel("PreferenceModel").getData().Email === true) {
						s.sendEmailNotification(e, t, a)
					}
				},
				error: function (e) {}
			})
		},
		updateStatusModel: function (e) {
			var t = this;
			var a = this.sJiraAPI + "/rest/api/2/issue/" + e;
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					Url: a
				},
				success: function (a) {
					var s = JSON.parse(a.Json);
					for (var i = 0; i < t.getView().getModel("vrModel").getData().items.Details.backlog.length; i++) {
						if (t.getView().getModel("vrModel").getData().items.Details.backlog[i].backlogkey === t.aCurrentStatus) {
							t.getView().getModel("vrModel").getData().items.Details.backlog[i].status = s.fields.status.name;
							t.getView().getModel("vrModel").refresh();
							var r = s.fields.status.name;
							if (t.getView().getModel("PreferenceModel").getData().Email === true) {
								t.sendEmailNotificationforstatus(e, s.fields.status.name)
							}
							t.addCommentforStatus(e, r)
						}
						if (t.getView().getModel("vrModel").getData().items.Details.backlog[i].backlog !== undefined) {
							for (var o = 0; o < t.getView().getModel("vrModel").getData().items.Details.backlog[i].backlog.length; o++) {
								if (t.getView().getModel("vrModel").getData().items.Details.backlog[i].backlog[o].backlogkey === t.aCurrentStatus) {
									t.getView().getModel("vrModel").getData().items.Details.backlog[i].backlog[o].status = s.fields.status.name;
									t.getView().getModel("vrModel").refresh();
									var r = s.fields.status.name;
									if (t.getView().getModel("PreferenceModel").getData().Email === true) {
										t.sendEmailNotificationforstatus(e, s.fields.status.name)
									}
									t.addCommentforStatus(e, r)
								}
							}
						}
					}
					//t.oBenchMarking.status = s.fields.status.name;
					//t.onSavebenchmarking(t.oBenchMarking)
				},
				error: function (e) {}
			})
		},
		addCommentforStatus: function (e, t) {
			var a = this.getView().getModel("UserData").getData().name + "\\n" + this.getView().getModel("UserData").getData().firstName + " " +
				this.getView().getModel("UserData").getData().lastName + "\\n" + " Changed the Status to " + t + "\\n" + this.SubTaskStatusComment;
			var s = this.sJiraAPI + "/rest/api/2/issue/" + e + "/comment";
			var i = '{"body":"' + a + '"}';
			var r = this;
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchPostCall,
				cache: false,
				dataType: "json",
				data: {
					Url: s,
					Json: i
				},
				success: function (e) {
					o.show("Status Comment added successfully");
					r.oPage.setBusy(false)
				},
				error: function (e) {
					o.show("Error occured whikle adding status comment");
					r.oPage.setBusy(false)
				}
			})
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
				var n = this.sJiraAPI + "/rest/api/2/issue/" + t;
				var l = JSON.stringify(r);
				jQuery.ajax({
					type: "POST",
					url: "/VRGET/hello-jira-2.0/DispatchPutCall",
					cache: false,
					dataType: "json",
					data: {
						Url: n,
						Json: l
					},
					success: function (e) {
						o.show("DOR's updated successfully");
						s.gotoProgressTransitionId(t)
					},
					error: function (e) {
						o.show("Error occured during DOD Update")
					}
				})
			} else {
				s.gotoProgressTransitionId(t)
			}
		},
		gotoProgressTransitionIdforSubtasks: function (e) {
			var t = this;
			var a = "";
			var s = this.sJiraAPI + "/rest/api/2/issue/" + e + "/transitions?expand=transitions.fields";
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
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
				error: function (e) {}
			})
		},
		gotoProgressTransitionId: function (e) {
			var t = this;
			var a = "";
			var s = this.sJiraAPI + "/rest/api/2/issue/" + e + "/transitions?expand=transitions.fields";
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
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
				error: function (e) {}
			})
		},
		gotoValidateTransitionId: function (e) {
			var t = this;
			var a = "";
			var s = this.sJiraAPI + "/rest/api/2/issue/" + e + "/transitions?expand=transitions.fields";
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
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
				},
				error: function (e) {}
			})
		},
		confirmDOD: function (e, t, a) {
			var s = this;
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
				var n = this.sJiraAPI + "/rest/api/2/issue/" + t;
				var l = JSON.stringify(r);
				jQuery.ajax({
					type: "POST",
					url: "/VRGET/hello-jira-2.0/DispatchPutCall",
					cache: false,
					dataType: "json",
					data: {
						Url: n,
						Json: l
					},
					success: function (e) {
						o.show("DOD's updated successfully");
						s.gotoValidateTransitionId(t)
					},
					error: function (e) {
						o.show("Error occured during DOD Update");
						s.oPage.setBusy(false)
					}
				})
			} else {
				s.UpdateStatus(t, a)
			}
		},
		sendEmailNotification: function (e, t, a) {
			var s = this.getView().getModel("UserData").getData().name;
			var i = this.sJiraAPI + "/rest/api/2/issue/" + e + "/notify";
			var r = {
				subject: "Jira Update mail from Hello Jira!",
				textBody: "The worklog has been updated successfully",
				htmlBody: '<table style="height: 133px;" width="590"><tbody><tr><td style="width: 189px;">Logged Efforts(in Hours)</td><td style="width: 190px;">Comment</td></tr><tr><td style="width: 189px;">' +
					a + '</td><td style="width: 190px;">' + t + "</td></tr></tbody></table>",
				to: {
					users: [{
						name: s,
						active: true
					}]
				}
			};
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchPostCall,
				cache: false,
				dataType: "json",
				data: {
					Url: i,
					Json: JSON.stringify(r)
				},
				success: function (e) {},
				error: function (e) {
					o.show("Error occured during Email Notification")
				}
			})
		},
		sendEmailNotificationforstatus: function (e, t) {
			var a = this.getView().getModel("UserData").getData().name;
			var s = this.sJiraAPI + "/rest/api/2/issue/" + e + "/notify";
			var i = {
				subject: "Jira Update mail from Hello Jira!",
				textBody: "The worklog has been updated successfully",
				htmlBody: '<table style="height: 133px;" width="590"><tbody><tr><td style="width: 189px;">Updated Status</td></tr><tr><td style="width: 189px;">' +
					t + "</td></tr></tbody></table>",
				to: {
					users: [{
						name: a,
						active: true
					}]
				}
			};
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchPostCall,
				cache: false,
				dataType: "json",
				data: {
					Url: s,
					Json: JSON.stringify(i)
				},
				success: function (e) {},
				error: function (e) {
					o.show("Error occured during Email Notification")
				}
			})
		},
		onPressConsolidatedView: function () {
			//this.oBenchMarking.peopleView = "Yes";
			//this.oBenchMarking.statusView = "No";
			//this.onSavebenchmarking(this.oBenchMarking);
			var that = this;
			if (!this._oConsolidatedViewDialog) {
				this._oConsolidatedViewDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.consolidationView", this);
				this.getView().addDependent(this._oConsolidatedViewDialog)
			}
			if (sap.ui.getCore().byId("TreeTableStatusSunburst").getModel("BaseTableModelSunburst") !== undefined) {
				sap.ui.getCore().byId("TreeTableStatusSunburst").getModel("BaseTableModelSunburst").setData([])
			}
			this._oConsolidatedViewDialog.attachEventOnce("afterOpen", function () {
				that.onLoadChartDataD3();
			});
			this._oConsolidatedViewDialog.open();
		},
		getSystemStatus: function () {
			var that = this;
			return new Promise(((resolve, reject) => {
				jQuery.ajax({
					type: "POST",
					contentType: "text/plain",
					data: chatInput,
					url: "https://hello-jira-dev-pkm-srv.cfapps.eu10.hana.ondemand.com/gpt/api/text-davinci-003",
					success: function (data) {
						that.systemStatus = "";
					},
					error: function (error) {
						// ErrorHandler.handleError(error);
						// that.getView().setBusy(false);
					}
				});
			}))
		},
		// onPressDayPlannerButton: function (oEvent) {
		// 	var flag = false;
		// 	var very_high_incidents = ["2380043974", "vhigh91736", "vhigh07239", "vhigh18204"];
		// 	var high_incidents = ["2370033122", "high91529", "high05630", "high11639"];
		// 	var vhigh_count = Math.floor(Math.random() * 100 + 1) % 3;
		// 	var high_count = Math.floor(Math.random() * 100 + 1) % 4;
		// 	var detailMsg = "";
		// 	for (var i=0; i<vhigh_count; i++) {
		// 		// <p>Get more help <a href='//www.sap.com' target='_top'>here</a>.
		// 		let msg = "https://support.wdf.sap.corp/sap/support/message/"+very_high_incidents[i];
		// 		detailMsg+= "<p>Very High Message "+(i+1)+" : <a href="+msg+" target=/'_top/'>"+very_high_incidents[i]+"</a>."
		// 	}
		// 	for (var i=0; i<high_count; i++) {
		// 		// <p>Get more help <a href='//www.sap.com' target='_top'>here</a>.
		// 		let msg = "https://support.wdf.sap.corp/sap/support/message/"+high_incidents[i];
		// 		detailMsg+= "<p>High Message "+(i+1)+" : <a href="+msg+" target=/'_top/'>"+high_incidents[i]+"</a>."
		// 	}
		// 	try {
		// 		var jsonData = sap.ui.getCore().byId("TreeTableStatusSunburst").getModel("BaseTableModelSunburst").getData().items.Details.backlog;
		// 	} catch (e) {
		// 		o.show("Please select any name");
		// 		return;
		// 	}
		// 	if(oEvent.getSource().getId() == "DayPlannerId")
		// 	flag = true
		// 	if (oEvent.getSource().getId() == "DayPlannerId" && Object.keys(userDayPlanner).includes(jsonData[0].responsible.split(",")[1])) {
		// 		n.information(userDayPlanner[jsonData[0].responsible.split(",")[1]])
		// 	} else {
		// 		sap.ui.getCore().byId("consolidationViewId").setBusy(true);
		// 		var chatInput = "";
		// 		var passString = "";
		// 		var user = jsonData[0].responsible
		// 		if (oEvent.getSource().getId() == "DayPlannerId")
		// 			chatInput += "Create a 1-day 9 to 6 pm planner for " + user.split(",")[1] + " with priority tasks and incident number if any. \n";
		// 		else {
		// 			var date = new Date();
		// 			var currentHour = date.getHours();
		// 			if(oEvent.getParameters("item").item.getText()=="Current Planner"){
		// 			if (date.getHours() > 17) {
		// 				n.information("Done for the day. See you tomorrow.");
		// 				sap.ui.getCore().byId("consolidationViewId").setBusy(false);
		// 				return;
		// 			}
		// 			chatInput += "Considering current time is " + date.getHours() + " hour " + date.getMinutes() +
		// 				" minutes IST, create the remaining day planner for "+user.split(",")[1]+" only for remaining " + (18 - date.getHours()) + " hours today and mention incident number if any. \n";
		// 			}
		// 			else{
		// 			if(parseInt(oEvent.getParameters("item").item.getText().split(":")[0])>17)	{
		// 				n.information("Done for the day. See you tomorrow.");
		// 				sap.ui.getCore().byId("consolidationViewId").setBusy(false);
		// 				return;
		// 			}
		// 			chatInput += "Considering current time is " + parseInt(oEvent.getParameters("item").item.getText().split(":")[0]) + " hour " +
		// 				"IST, create the remaining day planner for "+user.split(",")[1]+" only for remaining " + (18 - parseInt(oEvent.getParameters("item").item.getText().split(":")[0])) + " hours today and mention incident number if any. \n";
		// 			}
		// 		}
		// 		for (const d of jsonData) {
		// 			if (d.status != "Done") {
		// 				passString = "";
		// 				passString = d.responsible.split(",")[1] + " is allocated " + d.itemtype + " \"" + d.name + "\" with a planned total effort of " +
		// 					d.totaleffort + " hour and now remaining effort for that is " + d.remainingeffort + " hour with " + d.priority + " priority with "+d.status+" state";
		// 				chatInput += passString + "\n";
		// 			}
		// 		}
		// 		var systemStatus = Math.floor(Math.random() * 100 + 1) % 2 == 0;
		// 		let avail_1 = Math.floor(Math.random() * 100 + 1) % 5 + 1
		// 		let avail_2 = Math.floor(Math.random() * 100 + 1) % 5 + 1
		// 		if (avail_1 > avail_2)
		// 			chatInput += "ER9 System is down between " + avail_2 + " and " + avail_1 + " pm. so can work upon other task at that time." + "\n";
		// 		else
		// 			chatInput += "MX6 System is down between " + avail_1 + " and " + avail_2 + " pm. so can work upon other task at that time." + "\n";

		// 		chatInput += "There are \"[" + very_high_incidents.splice(0, vhigh_count) + "]\" " + vhigh_count +
		// 			" very high customer messages and \"[" + high_incidents.splice(0, high_count) + "]\" " + high_count +
		// 			" high customer messages that to be resolved between 8 am to 5 pm. \n"
				
		// 		console.log(chatInput);
		// 		var response = "";
		// 		return new Promise(((resolve, reject) => {
		// 			jQuery.ajax({
		// 				type: "POST",
		// 				contentType: "text/plain",
		// 				data: chatInput,
		// 				url: "http://localhost:8080/gpt/api/gpt-4/a",
		// 				success: function (data) {
		// 					// resolve(data);
		// 					if (data === "") {
		// 						n.information("Done for the day. See you tomorrow.")
		// 					} else {
		// 						// data = data.replace("2380043974","https://support.wdf.sap.corp/sap/support/message/2380043974")
		// 						n.information(data,{title:"Planner",details:detailMsg});
		// 						if(flag)
		// 						userDayPlanner[jsonData[0].responsible.split(",")[1]] = data;
		// 					}
		// 					sap.ui.getCore().byId("consolidationViewId").setBusy(false);

		// 				},
		// 				error: function (error) {
		// 					sap.ui.getCore().byId("consolidationViewId").setBusy(false);
		// 					// ErrorHandler.handleError(error);
		// 					// that.getView().setBusy(false);
		// 				}
		// 			});
		// 		}))
		// 	}
		// 	// n.information("respones");
		// },
		onLoadChartData: function () {
			var e = [];
			var t = this.getView().getModel("BaseModel").getData();
			var a = t;
			var s = "In Progress";
			var i = a.items.Details.backlog.reduce(function (e, t) {
				return e + (t.status === s)
			}, 0);
			e.push({
				Status: s,
				value: i
			});
			var r = "Open";
			var o = a.items.Details.backlog.reduce(function (e, t) {
				return e + (t.status === r)
			}, 0);
			e.push({
				Status: r,
				value: o
			});
			var n = "Ready For Review";
			var l = a.items.Details.backlog.reduce(function (e, t) {
				return e + (t.status === n)
			}, 0);
			e.push({
				Status: n,
				value: l
			});
			var u = "Ready For Test";
			var d = a.items.Details.backlog.reduce(function (e, t) {
				return e + (t.status === u)
			}, 0);
			e.push({
				Status: u,
				value: d
			});
			var c = "In Validation";
			var g = a.items.Details.backlog.reduce(function (e, t) {
				return e + (t.status === c)
			}, 0);
			e.push({
				Status: c,
				value: g
			});
			var f = "In Testing";
			var h = a.items.Details.backlog.reduce(function (e, t) {
				return e + (t.status === f)
			}, 0);
			e.push({
				Status: f,
				value: h
			});
			var p = "Done";
			var m = a.items.Details.backlog.reduce(function (e, t) {
				return e + (t.status === p)
			}, 0);
			e.push({
				Status: p,
				value: m
			});
			var v = "Blocked";
			var y = a.items.Details.backlog.reduce(function (e, t) {
				return e + (t.status === v)
			}, 0);
			e.push({
				Status: v,
				value: y
			});
			var b = {
				aBacklogChartData: e
			};
			this.onVizframeLoad(b)
		},
		onVizframeLoad: function (e) {
			var a = this._constants.vizFrame;
			var s = new t(e);
			var i = new u(a.dataset);
			var r = sap.ui.getCore().byId("chartContainerVizFrame");
			r.setVizProperties({
				plotArea: {
					dataLabel: {
						visible: true
					}
				},
				valueAxis: {
					label: {
						visible: true
					},
					title: {
						visible: false
					}
				},
				categoryAxis: {
					label: {
						visible: true
					}
				},
				title: {
					visible: false,
					text: "Worklog Details"
				}
			});
			r.setDataset(i);
			r.setModel(s);
			this._addFeedItems(r, a.feedItems);
			r.setVizType(a.type)
		},
		_addFeedItems: function (e, t) {
			for (var a = 0; a < t.length; a++) {
				e.addFeed(new d(t[a]))
			}
		},
		onChartCancelButton: function () {
			this._oConsolidatedViewDialog.close()
		},
		onPressMyTeamStatus: function () {
			var e = [];
			var a = this.getView().getModel("BaseModel").getData().items.Details.backlog;
			var s = [],
				i = [],
				r = a.length,
				o;
			for (o = 0; o < r; o++) {
				if (s[a[o].responsible]) continue;
				s[a[o].responsible] = true;
				i.push(a[o].responsible)
			}
			var n = this.getView().getModel("BaseModel").getData();
			var l = n;
			var u = 0;
			for (var d = 0; d < i.length; d++) {
				var c = {};
				c.Assignee = i[d];
				var g = [];
				var f = {
					responsible: i[d],
					status: "In Progress"
				};
				g = a.filter(function (e) {
					for (var t in f) {
						if (e[t] === undefined || e[t] != f[t]) return false
					}
					return true
				});
				c.InProgress = g.length;
				var h = [];
				var f = {
					responsible: i[d],
					status: "Open"
				};
				h = a.filter(function (e) {
					for (var t in f) {
						if (e[t] === undefined || e[t] != f[t]) return false
					}
					return true
				});
				c.Open = h.length;
				var p = [];
				var f = {
					responsible: i[d],
					status: "Ready For Review"
				};
				p = a.filter(function (e) {
					for (var t in f) {
						if (e[t] === undefined || e[t] != f[t]) return false
					}
					return true
				});
				c.ReadyforReview = p.length;
				var m = [];
				var f = {
					responsible: i[d],
					status: "Ready For Test"
				};
				m = a.filter(function (e) {
					for (var t in f) {
						if (e[t] === undefined || e[t] != f[t]) return false
					}
					return true
				});
				c.ReadyforTest = m.length;
				var v = [];
				var f = {
					responsible: i[d],
					status: "In Validation"
				};
				v = a.filter(function (e) {
					for (var t in f) {
						if (e[t] === undefined || e[t] != f[t]) return false
					}
					return true
				});
				c.InValidation = v.length;
				var y = [];
				var f = {
					responsible: i[d],
					status: "In Testing"
				};
				y = a.filter(function (e) {
					for (var t in f) {
						if (e[t] === undefined || e[t] != f[t]) return false
					}
					return true
				});
				c.InTesting = y.length;
				var b = [];
				var f = {
					responsible: i[d],
					status: "Done"
				};
				b = a.filter(function (e) {
					for (var t in f) {
						if (e[t] === undefined || e[t] != f[t]) return false
					}
					return true
				});
				c.Done = b.length;
				var D = [];
				var f = {
					responsible: i[d],
					status: "Blocked"
				};
				D = a.filter(function (e) {
					for (var t in f) {
						if (e[t] === undefined || e[t] != f[t]) return false
					}
					return true
				});
				c.Blocked = D.length;
				e.push(c)
			}
			this._oTeamViewDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.myTeamView", this);
			this.getView().addDependent(this._oTeamViewDialog);
			this._oTeamViewDialog.open();
			var w = new t;
			w.setData([]);
			this.getView().setModel(w, "BaseTableModel")
		},
		onTeamChartCancelButton: function () {
			sap.ui.getCore().byId("chartContainerVizFrameteam").destroyFeeds();
			this._oTeamViewDialog.destroy()
		},
		onSelectTeamChart: function (e) {
			var a = [];
			var s = [];
			var i = this.getView().getModel("BaseModel").getData().items.Details.backlog;
			for (var r = 0; r < e.getParameters("data").data.length; r++) {
				var o = e.getParameters("data").data[r].data.Assignee;
				var n = e.getParameters("data").data[r].data.measureNames;
				if (n === "Ready for Review") {
					n = "Ready For Review"
				}
				if (n === "Ready for Test") {
					n = "Ready For Test"
				}
				var l = {
					responsible: o,
					status: n
				};
				a = i.filter(function (e) {
					for (var t in l) {
						if (e[t] === undefined || e[t] != l[t]) return false
					}
					return true
				});
				s.push(a)
			}
			var u = {
				items: {
					Details: {
						backlog: s[0]
					}
				}
			};
			var d = new t;
			d.setData(u);
			this.getView().setModel(d, "BaseTableModel")
		},
		onLoadChartDataD3: function () {
			var e = [];
			var oModel = this.getView().getModel("AddChartBaseModel");
			if (!oModel) {
				sap.m.MessageToast.show("Loading Jira project data, please wait and try again in a moment.");
				this.fetchJIRATeam();
				return;
			}
			var t = oModel.getData().items.Details.backlog;
			var a = [],
				s = [],
				i = t.length,
				r;
			for (r = 0; r < i; r++) {
				if (a[t[r].responsible]) continue;
				a[t[r].responsible] = true;
				s.push(t[r].responsible)
			}
			var o = [];
			for (var n = 0; n < s.length; n++) {
				var l = {};
				var u = {};
				var d = [];
				var c = [];
				var g = {
					responsible: s[n],
					status: "In Progress"
				};
				c = t.filter(function (e) {
					for (var t in g) {
						if (e[t] === undefined || e[t] != g[t]) return false
					}
					return true
				});
				u.name = "In Progress";
				u.size = c.length;
				if (c.length > 0) {
					var f = [];
					for (var h = 0; h < c.length; h++) {
						var p = {};
						p.name = c[h].name;
						p.size = 1;
						f.push(p)
					}
					var m = {
						name: u.name,
						size: u.size,
						children: f
					};
					d.push(m)
				}
				var v = [];
				var y = {};
				var g = {
					responsible: s[n],
					status: "Open"
				};
				v = t.filter(function (e) {
					for (var t in g) {
						if (e[t] === undefined || e[t] != g[t]) return false
					}
					return true
				});
				y.name = "Open";
				y.size = v.length;
				if (v.length > 0) {
					var b = [];
					for (var D = 0; D < v.length; D++) {
						var w = {};
						w.name = v[D].name;
						w.size = 1;
						b.push(w)
					}
					y.children = b;
					d.push(y)
				}
				var k = [];
				var M = {};
				var g = {
					responsible: s[n],
					status: "Ready For Review"
				};
				k = t.filter(function (e) {
					for (var t in g) {
						if (e[t] === undefined || e[t] != g[t]) return false
					}
					return true
				});
				M.name = "Ready For Review";
				M.size = k.length;
				if (k.length > 0) {
					var P = [];
					for (var V = 0; V < k.length; V++) {
						var S = {};
						S.name = k[V].name;
						S.size = 1;
						P.push(S)
					}
					M.children = P;
					d.push(M)
				}
				var j = [];
				var T = {};
				var g = {
					responsible: s[n],
					status: "Ready For Test"
				};
				j = t.filter(function (e) {
					for (var t in g) {
						if (e[t] === undefined || e[t] != g[t]) return false
					}
					return true
				});
				T.name = "Ready For Test";
				T.size = j.length;
				if (j.length > 0) {
					var I = [];
					for (var C = 0; C < j.length; C++) {
						var x = {};
						x.name = j[C].name;
						x.size = 1;
						I.push(x)
					}
					T.children = I;
					d.push(T)
				}
				var B = [];
				var R = {};
				var g = {
					responsible: s[n],
					status: "In Validation"
				};
				B = t.filter(function (e) {
					for (var t in g) {
						if (e[t] === undefined || e[t] != g[t]) return false
					}
					return true
				});
				R.name = "In Validation";
				R.size = B.length;
				if (B.length > 0) {
					var L = [];
					for (var J = 0; J < B.length; J++) {
						var A = {};
						A.name = B[J].name;
						A.size = 1;
						L.push(A)
					}
					R.children = L;
					d.push(R)
				}
				var O = [];
				var F = {};
				var g = {
					responsible: s[n],
					status: "In Testing"
				};
				O = t.filter(function (e) {
					for (var t in g) {
						if (e[t] === undefined || e[t] != g[t]) return false
					}
					return true
				});
				F.name = "In Testing";
				F.size = O.length;
				if (O.length > 0) {
					var U = [];
					for (var N = 0; N < O.length; N++) {
						var E = {};
						E.name = O[N].name;
						E.size = 1;
						U.push(E)
					}
					F.children = U;
					d.push(F)
				}
				var _ = [];
				var z = {};
				var g = {
					responsible: s[n],
					status: "Done"
				};
				_ = t.filter(function (e) {
					for (var t in g) {
						if (e[t] === undefined || e[t] != g[t]) return false
					}
					return true
				});
				z.name = "Done";
				z.size = _.length;
				if (_.length > 0) {
					var G = [];
					for (var Q = 0; Q < _.length; Q++) {
						var H = {};
						H.name = _[Q].name;
						H.size = 1;
						G.push(H)
					}
					z.children = G;
					d.push(z)
				}
				var Y = [];
				var W = {};
				var g = {
					responsible: s[n],
					status: "Blocked"
				};
				Y = t.filter(function (e) {
					for (var t in g) {
						if (e[t] === undefined || e[t] != g[t]) return false
					}
					return true
				});
				W.name = "Blocked";
				W.size = Y.length;
				if (Y.length > 0) {
					var q = [];
					for (var K = 0; K < Y.length; K++) {
						var $ = {};
						$.name = Y[K].name;
						$.size = 1;
						q.push($)
					}
					W.children = q;
					d.push(W)
				}
				l = {
					name: s[n],
					children: d
				};
				o.push(l)
			}
			var X = this.getView().getModel("vruserModel").getData();
			var Z = this.getView().getModel("UserData").getData();
			var ee = ";";
			for (var r = 0; r < X.length; r++) {
				if (Z.name === X[r].uid) {
					ee = X[r].jiraProject[0].jiraProject
				}
			}
			var te = {
				name: ee,
				children: o
			};
			this.onLoadD31(te)
		},
		onLoadD31: function (e) {
			var t = {
					top: 400,
					right: 480,
					bottom: 550,
					left: 480
				},
				a = Math.min(t.top, t.right, t.bottom, t.left) - 2;
			d3.select("#idVbox").selectAll("svg").remove();

			function s(e, t) {
				return e.dx * e.depth * a / 3 > 14
			}
			var i = d3.scale.category20c();
			var r = d3.scale.sqrt().domain([0, 1e6]).clamp(true).range([90, 20]);
			var o = d3.select("#idVbox").append("svg").attr("width", t.left + t.right).attr("height", t.top + t.bottom).append("g").attr(
				"transform", "translate(" + t.left + "," + t.top + ")");
			var n = d3.layout.partition().sort(function (e, t) {
				return d3.ascending(e.name, t.name)
			}).size([2 * Math.PI, a]);
			var l = d3.svg.arc().startAngle(function (e) {
				return e.x
			}).endAngle(function (e) {
				return e.x + e.dx - .01 / (e.depth + .5)
			}).innerRadius(function (e) {
				return a / 3 * e.depth
			}).outerRadius(function (e) {
				return a / 3 * (e.depth + 1) - 1
			});
			var u = d3.select("#idVBox").append("div").attr("id", "tooltip").style("position", "absolute").style("z-index", "10").style(
				"opacity", 0);

			function d(e) {
				return e.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")
			}

			function c(e) {
				var t = e.description;
				return "<b>" + e.name + "</b></br>" + e.description + "<br> (" + d(e.value) + ")"
			}

			function g(e) {
				var t = (e.x + e.dx / 2) * 180 / Math.PI - 90;
				return t
			}

			function f(e) {
				d3.select(this).attr("stroke", "black");
				u.html(c(e));
				return u.transition().duration(50).style("opacity", .9)
			}

			function h() {
				d3.select(this).attr("stroke", "");
				return u.style("opacity", 0)
			}

			function p(e) {
				return u.style("top", d3.event.pageY - 10 + "px").style("left", d3.event.pageX + 10 + "px")
			}
			var m = null;
			var v = e;
			var y = o.selectAll("g").data(n.nodes(e)).enter().append("g");
			n.value(function (e) {
				return e.size
			}).nodes(e).forEach(function (e) {
				e._children = e.children;
				e.sum = e.value;
				e.key = j(e);
				e.fill = T(e)
			});
			n.children(function (e, t) {
				return t < 2 ? e._children : null
			}).value(function (e) {
				return e.sum
			});
			var b = o.append("circle").attr("r", a / 2).style("opacity", 0).on("click", V);
			b.append("title").text(e.name);
			var D = n.nodes(e).slice(1);
			var w = o.selectAll("path").data(D).enter().append("path").attr("d", l).style("fill", function (e) {
				return e.fill
			}).each(function (e) {
				this._current = C(e)
			}).on("click", P).on("mouseover", f).on("mousemove", p).on("mouseout", h);

			function k(e, t) {
				e.each(function () {
					var e = d3.select(this),
						a = e.text().split("(").reverse(),
						s, i = [],
						r = 0,
						o = .5,
						n = e.attr("x"),
						l = e.attr("y"),
						u = 0,
						d = e.text(null).append("tspan").attr("x", n).attr("y", l).attr("dy", u + "em");
					while (s = a.pop()) {
						i.push(s);
						d.text(i.join(" "));
						if (d.node().getComputedTextLength() > t) {
							i.pop();
							d.text(i.join(" "));
							i = [s];
							d = e.append("tspan").attr("x", n).attr("y", l).attr("dy", ++r * o + u + "em").text(s)
						}
					}
				})
			}
			var M = o.selectAll("text").data(D).enter().append("text").filter(s).attr("transform", function (e) {
				return "rotate(" + g(e) + ")"
			}).attr("x", function (e) {
				return a / 3 * e.depth
			}).attr("dx", "6").attr("dy", ".35em").text(function (e) {
				var t = e.name;
				var a = e.size;
				if (a === undefined) {
					var s = t
				} else {
					var s = t + " [" + a + "]"
				}
				return s
			}).call(k, 30);

			function P(e) {
				sap.ui.controller("Capacity-Planning.Capacity_Planning_App.controller.HelloJiraHome").onLoadTableD31(e);
				if (e.depth > 1) e = e.parent;
				if (!e.children) return;
				S(e, e)
			}

			function V(e) {
				sap.ui.controller("Capacity-Planning.Capacity_Planning_App.controller.HelloJiraHome").onLoadTableD31(e);
				if (!e.parent) return;
				S(e.parent, e)
			}

			function S(e, t) {
				if (document.documentElement.__transition__) return;
				var i, r, o = d3.scale.linear().domain([0, 2 * Math.PI]);

				function l(e) {
					return t.key > e.key ? {
						depth: e.depth - 1,
						x: 0,
						dx: 0
					} : t.key < e.key ? {
						depth: e.depth - 1,
						x: 2 * Math.PI,
						dx: 0
					} : {
						depth: 0,
						x: 0,
						dx: 2 * Math.PI
					}
				}

				function u(e) {
					return {
						depth: e.depth + 1,
						x: o(e.x),
						dx: o(e.x + e.dx) - o(e.x)
					}
				}
				b.datum(e);
				if (e === t) i = u, r = l, o.range([t.x, t.x + t.dx]);
				var d = n.nodes(e).slice(1);
				w = w.data(d, function (e) {
					return e.key
				});
				if (e !== t) i = l, r = u, o.range([t.x, t.x + t.dx]);
				d3.transition().duration(d3.event.altKey ? 7500 : 750).each(function () {
					w.exit().transition().style("fill-opacity", function (a) {
						return a.depth === 1 + (e === t) ? 1 : 0
					}).attrTween("d", function (e) {
						return I.call(this, r(e))
					}).remove();
					w.enter().append("path").style("fill-opacity", function (a) {
						return a.depth === 2 - (e === t) ? 1 : 0
					}).style("fill", function (e) {
						return e.fill
					}).on("click", P).on("mouseover", f).on("mousemove", p).on("mouseout", h).each(function (e) {
						this._current = i(e)
					});
					w.transition().style("fill-opacity", 1).attrTween("d", function (e) {
						return I.call(this, C(e))
					})
				});
				M = M.data(d, function (e) {
					return e.key
				});
				M.exit().remove();
				M.enter().append("text");
				M.style("opacity", 0).attr("transform", function (e) {
					return "rotate(" + g(e) + ")"
				}).attr("x", function (e) {
					return a / 3 * e.depth
				}).attr("dx", "6").attr("dy", ".35em").filter(s).text(function (e) {
					var t = e.name;
					var a = e.size;
					if (a === undefined) {
						var s = t
					} else {
						var s = t + " [" + a + "]"
					}
					return s
				}).transition().delay(750).style("opacity", 1).call(k, 30)
			}

			function j(e) {
				var t = [],
					a = e;
				while (a.depth) t.push(a.name), a = a.parent;
				return t.reverse().join(".")
			}

			function T(e) {
				var t = e;
				while (t.depth > 1) t = t.parent;
				var a = d3.lab(i(t.name));
				a.l = r(e.sum);
				return a
			}

			function I(e) {
				var t = d3.interpolate(this._current, e);
				this._current = t(0);
				return function (e) {
					return l(t(e))
				}
			}

			function C(e) {
				return {
					depth: e.depth,
					x: e.x,
					dx: e.dx
				}
			}
			d3.select(self.frameElement).style("height", t.top + t.bottom + "px")
		},
		onLoadChartD3: function (e) {
			var t = 960,
				a = 700,
				s = Math.min(t, a) / 2;
			var i = d3.scale.linear().range([0, 2 * Math.PI]);
			var r = d3.scale.linear().range([0, s]);
			var o = d3.scale.category20c();
			var n = d3.select("#idVbox").append("svg").attr("width", t).attr("height", a).append("g").attr("transform", "translate(" + t / 2 +
				"," + (a / 2 + 10) + ")");
			var l = d3.layout.partition().value(function (e) {
				return e.size
			});
			var u = d3.svg.arc().startAngle(function (e) {
				return Math.max(0, Math.min(2 * Math.PI, i(e.x)))
			}).endAngle(function (e) {
				return Math.max(0, Math.min(2 * Math.PI, i(e.x + e.dx)))
			}).innerRadius(function (e) {
				return Math.max(0, r(e.y))
			}).outerRadius(function (e) {
				return Math.max(0, r(e.y + e.dy))
			});
			var d = n.selectAll("g").data(l.nodes(e)).enter().append("g");
			var c = d.append("path").attr("d", u).style("fill", function (e) {
				return o((e.children ? e : e.parent).name)
			}).on("click", f);
			var g = d.append("text").attr("transform", function (e) {
				return "rotate(" + p(e) + ")"
			}).attr("x", function (e) {
				return r(e.y)
			}).attr("dx", "6").attr("dy", ".35em").text(function (e) {
				var t = e.name;
				var a = e.size;
				if (a === undefined) {
					var s = t
				} else {
					var s = t + " (" + a + ")"
				}
				return s
			});

			function f(e) {
				sap.ui.controller("Capacity-Planning.Capacity_Planning_App.controller.HelloJiraHome").onLoadTableSunburst(e);
				g.transition().attr("opacity", 0);
				c.transition().duration(750).attrTween("d", h(e)).each("end", function (t, a) {
					if (t.x >= e.x && t.x < e.x + e.dx) {
						var s = d3.select(this.parentNode).select("text");
						s.transition().duration(750).attr("opacity", 1).attr("transform", function () {
							return "rotate(" + p(t) + ")"
						}).attr("x", function (e) {
							return r(e.y)
						})
					}
				})
			}
			d3.select(self.frameElement).style("height", a + "px");

			function h(e) {
				var t = d3.interpolate(i.domain(), [e.x, e.x + e.dx]),
					a = d3.interpolate(r.domain(), [e.y, 1]),
					o = d3.interpolate(r.range(), [e.y ? 20 : 0, s]);
				return function (e, s) {
					return s ? function (t) {
						return u(e)
					} : function (s) {
						i.domain(t(s));
						r.domain(a(s)).range(o(s));
						return u(e)
					}
				}
			}

			function p(e) {
				return (i(e.x + e.dx / 2) - Math.PI / 2) / Math.PI * 180
			}
		},
		onPressStatusView: function () {
			//this.oBenchMarking.statusView = "Yes";
			//this.oBenchMarking.peopleView = "No";
			//this.onSavebenchmarking(this.oBenchMarking);
			var that = this;
			if (!this._oStatuschartViewDialog) {
				this._oStatuschartViewDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.StatusView", this);
				this.getView().addDependent(this._oStatuschartViewDialog)
			}
			this._oStatuschartViewDialog.attachEventOnce("afterOpen", function () {
				that.onLoadChartStatusDataD3();
			});
			this._oStatuschartViewDialog.open();
		},
		onLoadChartStatusDataD3: function () {
			var e = [];
			var oModel = this.getView().getModel("AddChartBaseModel");
			if (!oModel) {
				sap.m.MessageToast.show("Loading Jira project data, please wait and try again in a moment.");
				this.fetchJIRATeam();
				return;
			}
			var t = oModel.getData().items.Details.backlog;
			var a = [],
				s = [],
				i = t.length,
				r;
			for (r = 0; r < i; r++) {
				if (a[t[r].responsible]) continue;
				a[t[r].responsible] = true;
				s.push(t[r].responsible)
			}
			var o = ["In Progress", "Open", "Ready For Review", "Ready For Test", "In Validation", "In Testing", "Done", "Blocked"];
			var n = [];
			for (var l = 0; l < o.length; l++) {
				var u = [];
				for (var d = 0; d < s.length; d++) {
					var c = {};
					var g = {};
					var f = [];
					var h = {
						responsible: s[d],
						status: o[l]
					};
					f = t.filter(function (e) {
						for (var t in h) {
							if (e[t] === undefined || e[t] != h[t]) return false
						}
						return true
					});
					g.name = s[d];
					g.size = f.length;
					if (f.length > 0) {
						u.push(g)
					}
				}
				c = {
					name: o[l],
					children: u
				};
				n.push(c)
			}
			var p = this.getView().getModel("vruserModel").getData();
			var m = this.getView().getModel("UserData").getData();
			var v = ";";
			for (var r = 0; r < p.length; r++) {
				if (m.name === p[r].uid) {
					v = p[r].jiraProject[0].jiraProject
				}
			}
			var y = {
				name: v,
				children: n
			};
			this.onLoadStatusChartD3(y)
		},
		onLoadStatusChartD3: function (e) {
			var t = {
					top: 30,
					right: 120,
					bottom: 10,
					left: 350
				},
				a = 960 - t.left - t.right,
				s = 350 - t.top - t.bottom;
			d3.select("#idVboxstatus").selectAll("svg").remove();
			var i = d3.scale.linear().range([0, a]);
			var r = 20;
			var o = d3.scale.ordinal().range(["steelblue", "#ccc"]);
			var n = 750,
				l = 25;
			var u = d3.layout.partition().value(function (e) {
				return e.size
			});
			var d = d3.svg.axis().scale(i).orient("top");
			var c = d3.select("#idVboxstatus").append("svg").attr("width", a + t.left + t.right).attr("height", s + t.top + t.bottom).append(
				"g").attr("transform", "translate(" + t.left + "," + t.top + ")");
			c.append("rect").attr("class", "background").attr("width", a).attr("height", s).on("click", f);
			c.append("g").attr("class", "x axis");
			c.append("g").attr("class", "y axis").append("line").attr("y1", "100%");
			u.nodes(e);
			i.domain([0, e.value]).nice();
			g(e, 0);

			function g(e, t) {
				sap.ui.controller("Capacity-Planning.Capacity_Planning_App.controller.HelloJiraHome").LoadTableStatusD3(e);
				if (!e.children || window.__transition__) return;
				var a = n + e.children.length * l;
				var s = c.selectAll(".enter").attr("class", "exit");
				s.selectAll("rect").filter(function (t) {
					return t === e
				}).style("fill-opacity", 1e-6);
				var u = h(e).attr("transform", p(t)).style("opacity", 1);
				u.select("text").style("fill-opacity", 1e-6);
				u.select("rect").style("fill", o(true));
				i.domain([0, d3.max(e.children, function (e) {
					return e.value
				})]).nice();
				c.selectAll(".x.axis").transition().duration(n).call(d);
				var g = u.transition().duration(n).delay(function (e, t) {
					return t * l
				}).attr("transform", function (e, t) {
					return "translate(0," + r * t * 1.2 + ")"
				});
				g.select("text").style("fill-opacity", 1);
				g.select("rect").attr("width", function (e) {
					return i(e.value)
				}).style("fill", function (e) {
					return o(!!e.children)
				});
				var f = s.transition().duration(n).style("opacity", 1e-6).remove();
				f.selectAll("rect").attr("width", function (e) {
					return i(e.value)
				});
				c.select(".background").datum(e).transition().duration(a);
				e.index = t
			}

			function f(e) {
				if (!e.parent || this.__transition__) return;
				var t = n + e.children.length * l;
				var a = c.selectAll(".enter").attr("class", "exit");
				var s = h(e.parent).attr("transform", function (e, t) {
					return "translate(0," + r * t * 1.2 + ")"
				}).style("opacity", 1e-6);
				s.select("rect").style("fill", function (e) {
					return o(!!e.children)
				}).filter(function (t) {
					return t === e
				}).style("fill-opacity", 1e-6);
				i.domain([0, d3.max(e.parent.children, function (e) {
					return e.value
				})]).nice();
				c.selectAll(".x.axis").transition().duration(n).call(d);
				var u = s.transition().duration(t).style("opacity", 1);
				u.select("rect").attr("width", function (e) {
					return i(e.value)
				}).each("end", function (t) {
					if (t === e) d3.select(this).style("fill-opacity", null)
				});
				var g = a.selectAll("g").transition().duration(n).delay(function (e, t) {
					return 20 * l
				}).attr("transform", p(e.index));
				g.select("text").style("fill-opacity", 1e-6);
				g.select("rect").attr("width", function (e) {
					return i(e.value)
				}).style("fill", o(true));
				a.transition().duration(t).remove();
				c.select(".background").datum(e.parent).transition().duration(t)
			}

			function h(e) {
				var t = c.insert("g", ".y.axis").attr("class", "enter").attr("transform", "translate(0,5)").selectAll("g").data(e.children).enter()
					.append("g").style("cursor", function (e) {
						return !e.children ? null : "pointer"
					}).on("click", g);
				t.append("text").attr("x", -6).attr("y", r / 2).attr("dy", ".35em").style("text-anchor", "end").text(function (e) {
					return e.name
				});
				t.append("rect").attr("width", function (e) {
					return i(e.value)
				}).attr("height", r);
				return t
			}

			function p(e) {
				var t = 0;
				return function (a) {
					var s = "translate(" + t + "," + r * e * 1.2 + ")";
					t += i(a.value);
					return s
				}
			}
		},
		onChartCancelstautsButton: function () {
			this._oStatuschartViewDialog.close()
		},
		LoadTableStatusD3: function (e) {
			var a = [];
			var s = [];
			var i = sap.ui.getCore().getModel("BaseModelCore").getData().items.Details.backlog;
			if (e.depth === 0) {
				s.push(i);
			} else if (e.depth === 1) {
				var r = e.name;
				var o = "";
				var n = {
					status: r
				};
				a = i.filter(function (e) {
					for (var t in n) {
						if (e[t] === undefined || e[t] != n[t]) return false
					}
					return true
				});
				s.push(a)
			} else if (e.depth === 2) {
				var o = e.name;
				var r = e.parent.name;
				var n = {
					responsible: o,
					status: r
				};
				a = i.filter(function (e) {
					for (var t in n) {
						if (e[t] === undefined || e[t] != n[t]) return false
					}
					return true
				});
				s.push(a)
			}
			var l = {
				items: {
					Details: {
						backlog: s[0]
					}
				}
			};
			var u = new t;
			u.setData(l);
			sap.ui.getCore().byId("TreeTableStatusTeam").setModel(u, "BaseTableModel")
		},
		onLoadTableD31: function (e) {
			var a = [];
			var s = [];
			var i = sap.ui.getCore().getModel("BaseModelCore").getData().items.Details.backlog;
			if (e.parent.parent === undefined) {
				var r = e.name;
				var o = "";
				var n = {
					responsible: r
				};
				a = i.filter(function (e) {
					for (var t in n) {
						if (e[t] === undefined || e[t] != n[t]) return false
					}
					return true
				});
				s.push(a)
			} else if (e.parent.parent.parent === undefined) {
				var o = e.name;
				var r = e.parent.name;
				var n = {
					responsible: r,
					status: o
				};
				a = i.filter(function (e) {
					for (var t in n) {
						if (e[t] === undefined || e[t] != n[t]) return false
					}
					return true
				});
				s.push(a)
			} else if (e.children === undefined) {
				var o = e.name;
				var r = e.parent.name;
				var n = {
					name: o
				};
				a = i.filter(function (e) {
					for (var t in n) {
						if (e[t] === undefined || e[t] != n[t]) return false
					}
					return true
				});
				s.push(a)
			}
			console.log(s);
			if (s.length > 0) {
				for (var l = 0; l < s[0].length; l++) {
					if (s[0][l].backlog !== undefined) {
						s[0].splice(l, 1)
					}
				}
			}
			var u = {
				items: {
					Details: {
						backlog: s[0]
					}
				}
			};
			var d = new t;
			d.setData(u);
			sap.ui.getCore().byId("TreeTableStatusSunburst").setModel(d, "BaseTableModelSunburst")
		},
		onLoadTableSunburst: function (e) {
			var a = [];
			var s = [];
			var i = sap.ui.getCore().getModel("BaseModelCore").getData().items.Details.backlog;
			if (e.depth === 1) {
				var r = e.name;
				var o = "";
				var n = {
					responsible: r
				};
				a = i.filter(function (e) {
					for (var t in n) {
						if (e[t] === undefined || e[t] != n[t]) return false
					}
					return true
				});
				s.push(a)
			} else if (e.depth === 2) {
				var o = e.name;
				var r = e.parent.name;
				var n = {
					responsible: r,
					status: o
				};
				a = i.filter(function (e) {
					for (var t in n) {
						if (e[t] === undefined || e[t] != n[t]) return false
					}
					return true
				});
				s.push(a)
			} else if (e.depth === 3) {
				var o = e.name;
				var r = e.parent.name;
				var n = {
					name: o
				};
				a = i.filter(function (e) {
					for (var t in n) {
						if (e[t] === undefined || e[t] != n[t]) return false
					}
					return true
				});
				s.push(a)
			}
			console.log(s);
			if (s.length > 0) {
				for (var l = 0; l < s[0].length; l++) {
					if (s[0][l].backlog !== undefined) {
						s[0].splice(l, 1)
					}
				}
			}
			var u = {
				items: {
					Details: {
						backlog: s[0]
					}
				}
			};
			var d = new t;
			d.setData(u);
			sap.ui.getCore().byId("TreeTableStatusSunburst").setModel(d, "BaseTableModelSunburst")
		},
		/*	onSavebenchmarking: function (e) {
				var t = this;
				var a = new Date;
				var s = [a.getMonth() + 1, a.getDate(), a.getFullYear()].join("/") + " " + [a.getHours(), a.getMinutes(), a.getSeconds()].join(":");
				this.oBenchMarking.timestamp = s;
				var i = JSON.stringify(this.oBenchMarking);
				var r = jQuery.ajax({
					type: "POST",
					contentType: "application/json",
					url: "/VR/jira-mongo-db-service-1.0/vr-jira/save-benchmarking",
					dataType: "text",
					async: true,
					data: i,
					success: function (e, t, a) {},
					error: function () {}
				})
			},*/
		onPressRelelaseView: function () {
			if (!this._oReleaseDialog) {
				this._oReleaseDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.releaseView", this);
				this.getView().addDependent(this._oReleaseDialog)
			}
			this.onLoadReleaseItems()
		},
		onLoadReleaseItems: function () {
			var e = this;
			var a = [];
			var s = this.getView().getModel("vruserModel").getData();
			var i = this.getView().getModel("UserData").getData();
			var r = "";
			var n = "";
			for (var l = 0; l < s.length; l++) {
				if (i.name === s[l].uid) {
					if (s[l].jiraProject.length > 1) {
						r = s[l].jiraProject.map(function (e) {
							return e["jiraProject"]
						})
					} else {
						r = s[l].jiraProject[0].jiraProject
					}
					r = r.toString();
					n = i.name
				}
			}
			var u = this.sJiraAPI + "/rest/api/2/project/" + r + "/versions";
			jQuery.ajax({
				type: "POST",
				url: this.sDispatchGetCall,
				cache: false,
				dataType: "json",
				data: {
					Url: u
				},
				success: function (a) {
					var s = JSON.parse(a.Json);
					var i = new t;
					i.setData(s);
					e.getView().setModel(i, "FixVersionModel");
					e.onPopulateDialog(s)
				},
				error: function (e) {
					o.show("No data found")
				}
			})
		},
		onPopulateDialog: function (e) {
			var t = this.getView();
			var a = this.getView().getController();
			this._oReleaseDialog.open();
			var s = new sap.ui.model.json.JSONModel;
			s.setData(e);
			sap.ui.getCore().byId("idReleaseCard").setModel(s, "FixModel")
		},
		onChangeValue: function (e) {
			sap.ui.getCore().byId("idReleaseCard").setBusy(true);
			var t = e.getParameter("selectedItem").getProperty("text");
			sap.ui.getCore().byId("idPanel").removeAllContent();
			this.aOriginalEstimate = [];
			this.onLoadReleaseView(t)
		},
		onLoadReleaseView: function (e) {
			var t = this;
			var a = [];
			var s = this.getView().getModel("vruserModel").getData();
			var i = this.getView().getModel("UserData").getData();
			var r = "";
			var n = "";
			for (var l = 0; l < s.length; l++) {
				if (i.name === s[l].uid) {
					if (s[l].jiraProject.length > 1) {
						r = s[l].jiraProject.map(function (e) {
							return e["jiraProject"]
						})
					} else {
						r = s[l].jiraProject[0].jiraProject
					}
					r = r.toString();
					n = i.name
				}
			}
			jQuery.ajax({
				type: "POST",
				url: "/odata/v4/capacity-planning/fetchReleaseViewData",
				cache: false,
				contentType: "application/json",
				dataType: "json",
				data: JSON.stringify({
					teamName: r,
					fixVersion: e
				}),
				success: function (result) {
					sap.ui.getCore().byId("idReleaseCard").setBusy(false);
					var data = result.value || result;
					if (!data || data === "[]" || (typeof data === "string" && JSON.parse(data).length === 0)) {
						o.show("There is no open epic available")
					} else {
						var parsed = typeof data === "string" ? JSON.parse(data) : data;
						t.onLoadCardRelease(parsed)
					}
				},
				error: function (e) {
					o.show("No data found");
					sap.ui.getCore().byId("idReleaseCard").setBusy(false)
				}
			})
		},
		onLoadCardRelease: function (e) {
			for (var t = 0; t < e.length; t++) {
				var a = new c({
					width: "300px",
					height: "200px"
				});
				var s = new sap.f.cards.Header({
					title: e[t].epic,
					subtitle: e[t].summary,
					press: function (e) {
						var t = e.getSource().getProperty("title");
						var a = "https://sapjira.wdf.sap.corp/browse/" + t;
						sap.m.URLHelper.redirect(a, true)
					}
				});
				s.addStyleClass("cardHeader");
				a.setHeader(s);
				var i = e[t].timeSpent + "/" + (e[t].originalEstimate !== 0 ? e[t].originalEstimate : "NaN");
				var r = new sap.m.ObjectNumber({
					number: i,
					unit: "Days",
					state: "Success"
				});
				var o = parseInt(e[t].timeSpent * 100 / e[t].originalEstimate) + "%";
				if (o === "NaN%") {
					o = "-"
				}
				var n = new sap.m.ObjectNumber({
					number: o,
					unit: "Utilized",
					state: "Warning"
				});
				var l = new sap.m.Image({
					height: "15px",
					width: "15px"
				});
				l.setSrc(e[t].imagePrio);
				l.addStyleClass("sapUiSmallMarginTop");
				var u = new sap.ui.layout.VerticalLayout;
				var d = new sap.ui.layout.HorizontalLayout;
				r.addStyleClass("sapUiTinyMargin sapMObjectNumberTextReleaseHours");
				n.addStyleClass("sapUiTinyMargin sapMObjectNumberTextRelease");
				d.addContent(l);
				d.addContent(r);
				u.addContent(d);
				u.addContent(n);
				a.setContent(u);
				a.addStyleClass("sapUiSmallMargin");
				sap.ui.getCore().byId("idPanel").addContent(a)
			}
		},
		onReleaseChartCancelButton: function () {
			this._oReleaseDialog.close()
		}
	})
});