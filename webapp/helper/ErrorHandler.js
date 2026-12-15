"use strict";
sap.ui.define(["sap/m/MessageToast", ], function (MessageToast) {
	return {
		handleError: function (error) {
			try {
				//MessageToast.show(error.statusText);
				if(error.statusText.endsWith("error")){
					MessageToast.show("Session Expired");
				}
				if (~~(error.status) === 5) {
					MessageToast.show("Server Down. Please contact Administrator");
				} else {
					MessageToast.show("Session Expired. Please refresh the application.");
				}
			} catch (e) {
				MessageToast.show("Server Down. Please try again.");
			}
		}
	};
});