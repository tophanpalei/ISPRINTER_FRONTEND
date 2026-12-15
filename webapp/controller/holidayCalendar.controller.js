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
	return Controller.extend("Capacity-Planning.Capacity_Planning_App.controller.holidayCalendar", {
		formatter: Formatter,
		oFormatYyyymmdd: null,
		onInit: async function () {
			if (!this.getOwnerComponent().getModel()){
				const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
				oRouter.navTo("RouteHome");
				return;
			}
			this.oFormatYyyymmdd = DateFormat.getInstance({
				pattern: "yyyy-MM-dd",
				calendarType: s.Gregorian
			});
			this.getView().byId("PC1").setBuiltInViews(["Day", "Month"]);
			await APIHelper.getAllLeavePlans.bind(this)();
			this.localModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(this.localModel, "localModel");
			var oHolidayCalendar = new sap.ui.model.json.JSONModel(); // created a JSON model
			oHolidayCalendar.setData(this.getOwnerComponent().getModel().getData());
			this.getView().setModel(oHolidayCalendar);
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
				oData.results[iIndex].appointments.push(oAppointment);
			} else {
				aSelectedRows = oPC.getSelectedRows();
				for (i = 0; i < aSelectedRows.length; i++) {
					iIndex = oPC.indexOfRow(aSelectedRows[i]);
					oData.people[iIndex].appointments.push(oAppointment);
				}
			}
			APIHelper.saveEmployeeLeave(oAppointment).then((data) => {
				oAppointment = data;
				MessageToast.show("Leave Plan Saved. Please refresh the app to reflect changes in planning Sheet.")
				this.getView().byId("PC1").setStartDate(strt_dt);
			});
			oEvent.getParameter("row").oParent.setStartDate(strt_dt);
			oEvent.getSource().getModel().setData(oData);
		},
		handleAppointmentSelect: function (oEvent) {
			var oAppointment = oEvent.getParameter("appointment");

			if (oAppointment) {
				this._handleSingleAppointment(oAppointment);
			} else {
				this._handleGroupAppointments(oEvent);
			}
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
					oView.addDependent(oDialog);
					oDetailsPopover.setBindingContext(oAppointment.getBindingContext());
					oDialog.openBy(oAppointment);
				});

			} else {
				oDetailsPopover.setBindingContext(oAppointment.getBindingContext());
				oDetailsPopover.openBy(oAppointment);
			}

		},
		handleDeleteAppointment: async function (oEvent) {
			this.byId('detailsPopover').close();
			var id = oEvent.getSource().getBindingContext().getObject().id;
			if (id) {
				APIHelper.deleteLeaveAppointment(id);
			}
			var oData = oEvent.getSource().getModel().getData();
			let sPath = oEvent.getSource().getBindingContext().sPath.split("/");
			var oLeave = oData.results[+sPath[2]].appointments[+sPath[4]];

			oData.results[+sPath[2]].appointments.splice(+sPath[4], 1);
			oEvent.getSource().getModel().setData(oData);
		}
	});
});