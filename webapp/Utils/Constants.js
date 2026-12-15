/*Copyright 2020 SAP SE or an SAP affiliate company. All rights reserved.*/

"use strict";
sap.ui.define([], function () {
  /**
     * @enum {string}
     * @public
     */
  return {
    /**
         * @type string
         * @public
         */
    // host: "http://10.236.6.63:8081/spring-planning--db-service-1.0"

    /**
     * For Local Development 
     */
    // host: "http://localhost:8080/spring-planning--db-service",
    // hostbeta: "http://localhost:8080/spring-planning--db-service",
    // jiraHost: "http://10.236.6.63:8085"

    /**
     * For Production
     */
    host: "/VR/spring-planning--db-service-1.0",
    hostbeta: "/VR/spring-planning--beta--rollout",
    jiraHost: "/VRGET"

  };

});
