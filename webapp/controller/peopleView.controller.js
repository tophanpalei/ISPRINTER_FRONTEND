sap.ui.define(["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel", "sap/ui/core/Fragment",
	"Capacity-Planning/Capacity_Planning_App/model/formatter",
	"sap/ui/model/Filter", "sap/ui/model/FilterOperator", "sap/m/MessageToast", "sap/m/MessageBox", "sap/viz/ui5/format/ChartFormatter",
	"sap/viz/ui5/data/FlattenedDataset", "sap/viz/ui5/controls/common/feeds/FeedItem", "sap/f/Card"
], function (e, t, a, s, i, r, o, n, l, u, d, c) {
	"use strict";
	return e.extend("Capacity-Planning.Capacity_Planning_App.controller.releaseView", {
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
		onInit: async function () {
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
			await this.onLoadUserInfo();
			// await this.onLoadReleaseItems();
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
			this.sJiraAPI = "https://jira.tools.sap";
		},
		onFocus: function () {
			this.dFocusTime = new Date;
		},
		onBlur: function () {
			this.dBlurTime = new Date;
			var e = this.dBlurTime - this.dFocusTime;
			this.aUserActions = {
				ScreenTime: e
			};
		},
		onBeforeRendering: function () {
			this.oRouter = this.getOwnerComponent().getRouter();
			this.dFocusTime = new Date;
			this.onLoadUserInfo();
		},
		onLoad: function () {
			var e = e || webkitSpeechRecognition;
			this.recognition = new e;
			this.aIssues = [];
			if (!("webkitSpeechRecognition" in window)) {
				sap.m.MessageToast.show("Browser doesn't support speech recognition");
			} else {
				this.recognition.continuous = true;
				this.recognition.interimResults = true;
				this.recognition.lang = "en-in";
				this.recognition.maxAlternatives = 1;
			}
		},
		onLoadCurrentDay: function () {
			function e(e) {
				var t = new Date(e.valueOf());
				var a = (e.getDay() + 6) % 7;
				t.setDate(t.getDate() - a + 3);
				var s = t.valueOf();
				t.setMonth(0, 1);
				if (t.getDay() !== 4) {
					t.setMonth(0, 1 + (4 - t.getDay() + 7) % 7);
				}
				return 1 + Math.ceil((s - t) / 6048e5);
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
					return [i, a, s].join("-");
				}
				s = d(u);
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
					return [i, a, s].join("-");
				}
				s = d(u);
			}
			this.onLoadRecentlyLogged(s);
		},

		// onPressRelelaseView: function () {
		// 	if (!this._oReleaseDialog) {
		// 		this._oReleaseDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.releaseView", this);
		// 		this.getView().addDependent(this._oReleaseDialog);
		// 	}
		// 	this.onLoadReleaseItems();
		// },
		onLoadUserInfo: async function () {
			var e = this;
			var t = new sap.ui.model.json.JSONModel;
			this.getView().setModel(t, "UserData");
			sap.ui.getCore().setModel(t, "UserData");
			t.loadData("/services/userapi/currentUser");
			t.attachRequestCompleted(function t(a) {
				if (a.getParameter("success")) {
					e.onLoadUserDetails();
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
		onLoadUserDetails: function () {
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
					a.fetchJIRATeam()
					// a.onPressConsolidatedView();
					// a.onLoadPreference();
				}
			})
		},
			fetchJIRATeam: function () {
			var e = this.getView().getModel("vruserModel").getData();
			var t = this.getView().getModel("UserData").getData();
			var a = "";
			for (var s = 0; s < e.length; s++) {
				if (t.name === e[s].uid) {
					if (e[s].jiraProject.length > 1) {
						// this.getView().byId("idSprintNameLabel").setText("Jira Projects: ");
						a = e[s].jiraProject.map(function (e) {
							return e["jiraProject"]
						})
					} else {
						// this.getView().byId("idSprintNameLabel").setText("Jira Project: ");
						a = e[s].jiraProject[0].jiraProject
					}
					// if (Array.isArray(a) === true) {
					// 	for (var i = 0; i < a.length; i++) {
					// 		this.getView().byId("idSprintProjectname").addToken(new sap.m.Token({
					// 			text: a[i],
					// 			editable: false
					// 		}))
					// 	}
					// } else {
					// 	this.getView().byId("idSprintProjectname").addToken(new sap.m.Token({
					// 		text: a,
					// 		editable: false
					// 	}))
					// }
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
					// s.getView().byId("idActiveSprintname").setValue(s.sprintid)
				},
				error: function (e) {}
			})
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
						itemtype: e[0].issues[u].fields.issuetype.name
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
							itemtype: e[0].issues[u].fields.subtasks[c].fields.issuetype.name
						});
						o.push({
							backlogkey: e[0].issues[u].fields.subtasks[c].key,
							name: e[0].issues[u].fields.subtasks[c].fields.summary,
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
			this.onPressConsolidatedView();
		},
		onPressConsolidatedView: function () {
			//this.oBenchMarking.peopleView = "Yes";
			//this.oBenchMarking.statusView = "No";
			//this.onSavebenchmarking(this.oBenchMarking);
			// if (!this._oConsolidatedViewDialog) {
			// 	this._oConsolidatedViewDialog = sap.ui.xmlfragment("Capacity-Planning.Capacity_Planning_App.fragments.consolidationView", this);
			// 	this.getView().addDependent(this._oConsolidatedViewDialog)
			// }
			// this._oConsolidatedViewDialog.open();
			if (this.getView().byId("TreeTableStatusSunburst").getModel("BaseTableModelSunburst") !== undefined) {
				this.getView().byId("TreeTableStatusSunburst").getModel("BaseTableModelSunburst").setData([])
			}
			this.onLoadChartDataD3()
		},
		onLoadChartDataD3: function () {
			var e = [];
			var t = this.getView().getModel("AddChartBaseModel").getData().items.Details.backlog;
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
			var b = o.append("circle").attr("r", a / 2).style("opacity", 0).style("pointer-events", "all").style("cursor", "pointer").on("click", V);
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
				sap.ui.controller("Capacity-Planning.Capacity_Planning_App.controller.peopleView").onLoadTableD31(e);
				if (e.depth > 1) e = e.parent;
				if (!e.children) return;
				S(e, e)
			}

			function V(e) {
				if (!e.parent) return;
				sap.ui.controller("Capacity-Planning.Capacity_Planning_App.controller.peopleView").onLoadTableD31(e);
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
				sap.ui.controller("Capacity-Planning.Capacity_Planning_App.controller.peopleView").onLoadTableSunburst(e);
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
	});
});