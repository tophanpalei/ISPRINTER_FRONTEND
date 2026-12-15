/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"Capacity-Planning/Capacity_Planning_App/test/integration/AllJourneys"
	], function () {
		QUnit.start();
	});
});