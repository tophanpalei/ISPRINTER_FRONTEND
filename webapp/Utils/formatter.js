sap.ui.define([],
  function () {
    return {
      formatPriorityStatusState: function (status) {
        switch (status) {
          case "Medium":
            return "Information";
          case "High":
            return "Warning";
          case "Very High":
            return "Error";
          default:
            return "None";
        }
      }
    };
  });
