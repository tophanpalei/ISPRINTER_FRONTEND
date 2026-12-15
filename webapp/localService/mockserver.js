/*Copyright 2020 SAP SE or an SAP affiliate company. All rights reserved.*/
"use strict";
sap.ui.define([
  "sap/ui/core/util/MockServer",
  "Capacity-Planning/Capacity_Planning_App/Utils/Constants"
], function(MockServer,Constants) {
  let oMockServer;
  const	_sAppModulePath = "Capacity-Planning/Capacity_Planning_App/",
    _sJsonFilesModulePath = _sAppModulePath + "localService/mockdata";

  return {
    /**
		 * Initializes the mock server.
		 * You can configure the delay with the URL parameter "serverDelay".
		 * The local mock data in this folder is returned instead of the real data for testing.
		 * @public
		 */
    init: function() {
      // create
      oMockServer = new MockServer({});

      const host = Constants["host"];

      const sJsonFilesUrl = sap.ui.require.toUrl((_sJsonFilesModulePath).replace(/\./g, "/"));

      const oComponents = jQuery.sap.syncGetJSON(sJsonFilesUrl + "/components.json").data;
      let oSprintName = jQuery.sap.syncGetJSON(sJsonFilesUrl + "/sprintNames.json").data;
      let oNewSprint = jQuery.sap.syncGetJSON(sJsonFilesUrl + "/newSprint.json").data;
      let oleaveDetails = jQuery.sap.syncGetJSON(sJsonFilesUrl + "/leaveDetails.json").data;
      let oCurrentSprint = jQuery.sap.syncGetJSON(sJsonFilesUrl + "/currentSprint.json").data;
      let oLastSprint = jQuery.sap.syncGetJSON(sJsonFilesUrl + "/lastSprint.json").data;
      let oError = {"error": "Some api related issue"};
      //let csrfDummyToken = "somedummytokenforcsrf";
      
      // For getting all the components
      oMockServer.setRequests([{
        method: "POST",
        path: "/VRGET/hello-jira-2.0/DispatchGetCall",
        response: function (oXhr) {
          if (oComponents) {
            oXhr.respond(200, {
              "Content-Type": "application/json"
            }, JSON.stringify(oComponents));
          }

          else {
            oXhr.respond(400, {
              "Content-Type": "application/json"
            }, JSON.stringify(oError));
          }
        }
      },
      // for fetching the sprint names
      {
        method: "GET",
        path: host + "/sp_pl/fetch-sprint-names",
        response: function (oXhr) {
          if(oSprintName){
            oXhr.respond(200, {
              "Content-Type": "application/json"
            }, JSON.stringify(oSprintName));
          } else{
            oXhr.respond(400, {
              "Content-Type": "application/json"
            }, JSON.stringify(oError));
          }
        },
      },
      // Fetching the employee leaves details
      {
        method: "GET",
        path: host + "/sp_pl/fetch-employee-leaves-details",
        response: function (oXhr) {
          if(oleaveDetails){
            oXhr.respond(200, {
              "Content-Type": "application/json"
            }, JSON.stringify(oleaveDetails));
          } else{
            oXhr.respond(400, {
              "Content-Type": "application/json"
            }, JSON.stringify(oError));
          }
        },
      },
      // For creating the new Sprint
      {
        method: "POST",
        path: "/VR/spring-planning--beta/sp_pl/create_new_sprint/DTAPPSFIN2",
        data: JSON.stringify({
          "sprint": "2020_93",
          "startDate": "2021-05-17",
          "endDate": "2021-05-28",
          "remark": "Db design for planning testing phase"
        }),
        response: function (oXhr) {
          if(oNewSprint){
            oXhr.respond(201, {
              "Content-Type": "application/json"
            }, JSON.stringify(oNewSprint));
          }
          else{ oXhr.respond(400, {
            "Content-Type": "application/json"
          }, JSON.stringify(oError));
          }
        }
      },
      {
        method: "POST",
        path: "/VR/spring-planning--beta/sp_pl/fetch_current_sprint/DTAPPSFIN2",
        response: function (oXhr) {
          if(oCurrentSprint){
            oXhr.respond(201, {
              "Content-Type": "application/json"
            }, JSON.stringify(oCurrentSprint));
          }
          else{ oXhr.respond(400, {
            "Content-Type": "application/json"
          }, JSON.stringify(oError));
          }
        }
      },
      {
        method: "POST",
        path: "/VR/spring-planning--beta/sp_pl/fetch_last_sprint/DTAPPSFIN2",
        response: function (oXhr) {
          if(oLastSprint){
            oXhr.respond(201, {
              "Content-Type": "application/json"
            }, JSON.stringify(oLastSprint));
          }
          else{ oXhr.respond(400, {
            "Content-Type": "application/json"
          }, JSON.stringify(oError));
          }
        }
      },
        // For updating the model
        //{
        //  method: "PUT",
        //  path: host + "/sp_pl/update-sprint-details",
        //  response: function (oXhr) {
        //    if(oConnections){
        //      oXhr.respond(200, {
        //        "Content-Type": "application/json"
        //      }, JSON.stringify("Individual connections response"));
        // oConnections.push({
        //   "name": "Connection 1",
        //   "url": "aws/api/v2"
        // });
        //    }
        //    else{ oXhr.respond(400, {
        //      "Content-Type": "application/json"
        //    }, JSON.stringify(oError));
        //    }
        //  }
        //},

      //mocks a REST API for deleting connection
      // {
      //   method: "DELETE",
      //   path: `${runtimeURL}/Connection 1`,
      //   response: function (oXhr) {
      //     if(oConnections){
      //       oXhr.respond(202, {
      //         "Content-Type": "application/json"
      //       }, JSON.stringify("The connections have been deleted successfully."));
      //       oConnections.pop();
      //     }
      //     else{ oXhr.respond(400, {
      //       "Content-Type": "application/json"
      //     }, JSON.stringify(oError));
      //     }
      //   }
      // }
      ]);
      oMockServer.start();
      jQuery.sap.log.info("Running the app with mock data");
    }

  };

});
