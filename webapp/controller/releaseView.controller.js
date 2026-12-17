sap.ui.define(["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel", "sap/ui/core/Fragment", "Capacity-Planning/Capacity_Planning_App/model/formatter",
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
					a.onLoadReleaseItems();
					// a.onLoadPreference();
					// a.fetchJIRATeam()
				}
			})
		},
		onLoadReleaseItems: async function () {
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
							return e["jiraProject"];
						});
					} else {
						r = s[l].jiraProject[0].jiraProject;
					}
					r = r.toString();
					n = i.name;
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
					e.onPopulateDialog(s);
					e.onLoadTeams();
				},
				error: function (e) {
					o.show("No data found");
				}
			});
		},
		onPopulateDialog: function (e) {
			var t = this.getView();
			var a = this.getView().getController();
			// this._oReleaseDialog.open();
			var s = new sap.ui.model.json.JSONModel;
			s.setData(e);
			t.setModel(s, "FixModel");
		},
		onLoadTeams: function () {
			var teams = new sap.ui.model.json.JSONModel({
				Details: [{
					team: "All"
				},{
					team: "DTAPPSLOGISTICS1"
				}, {
					team: "DTAPPSLOGISTICS2"
				}, {
					team: "DTAPPSFIN1"
				}, {
					team: "DTAPPSFIN2"
				},{
					team: "DTAPPSGGN"
				}]
			});
			this.getView().setModel(teams, "DTTeamsModel");
		},
		// toGetReleaseDetails: function(){
		// 	this.getView().byId("releaseViewPageId").setBusy(true);
		// 	var t = this.getView().byId("")
		// },
		onChangeValue: function (e) {
			if(e.getSource().getLabels()[0].getText()==="Team Name"){
				if(!this.getView().byId("versionId").getSelectedItem()){
					o.show("Please select Release/Version");
					return;
				}
			}
			if(e.getSource().getLabels()[0].getText()==="Release Version"){
				if(!this.getView().byId("teamNameId").getSelectedItem()){
					o.show("Please select Team");
					return;
				} 
			}
			this.getView().byId("releaseViewPageId").setBusy(true);
			var t = this.getView().byId("versionId").getSelectedItem().getProperty("text");
			this.getView().byId("idPanel").removeAllContent();
			this.aOriginalEstimate = [];
			this.onLoadReleaseView(t);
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
							return e["jiraProject"];
						});
					} else {
						r = s[l].jiraProject[0].jiraProject;
					}
					r = r.toString();
					n = i.name;
				}
			}
			r=this.getView().byId("teamNameId").getSelectedItem().getText();
			if(r=="All"){
				r = "DTAPPSFIN2"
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
					t.getView().byId("releaseViewPageId").setBusy(false);
					var data = result.value || result;
					if (!data || data === "[]" || (typeof data === "string" && JSON.parse(data).length === 0)) {
						o.show("There is no open epic available");
					} else {
						var parsed = typeof data === "string" ? JSON.parse(data) : data;
						t.onLoadCardRelease(parsed);
					}
				},
				error: function (e) {
					o.show("No data found");
					sap.ui.getCore().byId("releaseViewPageId").setBusy(false);
				}
			});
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
						sap.m.URLHelper.redirect(a, true);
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
					o = "-";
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
				this.getView().byId("idPanel").addContent(a);
			}
		},
		onReleaseChartCancelButton: function () {
			this._oReleaseDialog.close();
		}
	});
});