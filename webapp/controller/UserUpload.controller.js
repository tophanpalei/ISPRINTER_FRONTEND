sap.ui.define(["sap/ui/core/mvc/Controller"], function (e) {
	"use strict";
	return e.extend("Capacity-Planning.Capacity_Planning_App.controller.UserUpload", {
		onInit: function () {
			var e = new sap.ui.model.json.JSONModel;
			this.getView().setModel(e, "MainData");
			this.getView().byId("idMultiUser").setVisible(false);
			this.getView().byId("idSingleUserforme").setVisible(false)
		},
		onSelectSingle: function () {
			this.getView().byId("idSingleUser").setVisible(true);
			this.getView().byId("idMultiUser").setVisible(false);
			this.getView().byId("idSingleUserforme").setVisible(false)
		},
		onSelectSingleforme: function () {
			this.getView().byId("idSingleUser").setVisible(false);
			this.getView().byId("idMultiUser").setVisible(false);
			this.getView().byId("idSingleUserforme").setVisible(true)
		},
		onSelectMulti: function () {
			this.getView().byId("idSingleUser").setVisible(false);
			this.getView().byId("idMultiUser").setVisible(true);
			this.getView().byId("idSingleUserforme").setVisible(false)
		},
		onPressSaveUser: function () {
			var e = {
				uid: this.getView().getModel("MainData").getData().inumber,
				userId: this.getView().getModel("MainData").getData().inumber,
				password: "{SSHA}qsVJpupEulV/BXtsmjBjmKsUtJGohOZ+",
				roles: ["2C2E228D8ACD4C15BD173FF7613588E1"],
				jiraProject: [{
					jiraProject: this.getView().getModel("MainData").getData().scrum
				}],
				attributes: [{
					attributeName: "firstname",
					attributeValue: this.getView().getModel("MainData").getData().fname
				}, {
					attributeName: "lastname",
					attributeValue: this.getView().getModel("MainData").getData().lname
				}, {
					attributeName: "email",
					attributeValue: this.getView().getModel("MainData").getData().email
				}],
				timestamp: (new Date).toISOString()
			};
			var t = jQuery.ajax({
				type: "POST",
				contentType: "application/json",
				url: "/VR/jira-mongo-db-service-1.0/vr-jira/saveUserNow",
				dataType: "text",
				async: true,
				data: JSON.stringify(e),
				success: function (e, t, a) {
					sap.m.MessageToast.show("User created successfully")
				},
				error: function () {
					sap.m.MessageToast.show("Error occured")
				}
			})
		},
		onPressSaveUserforme: function () {
			var e = {
				uid: sap.ui.getCore().getModel("UserData").getData().name,
				userId: sap.ui.getCore().getModel("UserData").getData().name,
				password: "{SSHA}qsVJpupEulV/BXtsmjBjmKsUtJGohOZ+",
				roles: ["2C2E228D8ACD4C15BD173FF7613588E1"],
				jiraProject: [{
					jiraProject: this.getView().getModel("MainData").getData().scrum
				}],
				attributes: [{
					attributeName: "firstname",
					attributeValue: sap.ui.getCore().getModel("UserData").getData().firstName
				}, {
					attributeName: "lastname",
					attributeValue: sap.ui.getCore().getModel("UserData").getData().lastName
				}, {
					attributeName: "email",
					attributeValue: sap.ui.getCore().getModel("UserData").getData().email
				}],
				timestamp: (new Date).toISOString()
			};
			var t = jQuery.ajax({
				type: "POST",
				contentType: "application/json",
				url: "/VR/jira-mongo-db-service-1.0/vr-jira/saveUserNow",
				dataType: "text",
				async: true,
				data: JSON.stringify(e),
				success: function (e, t, a) {
					sap.m.MessageToast.show("User created successfully")
				},
				error: function () {
					sap.m.MessageToast.show("Error occured")
				}
			})
		}
	})
});