"use strict";
module.exports = function ({ options }) {
    const user = {
        name:        options.name      || "C5375739",
        firstName:   options.firstName || "Tophan",
        lastName:    options.lastName  || "Palei",
        firstname:   options.firstName || "Tophan",
        lastname:    options.lastName  || "Palei",
        email:       options.email     || "tophan.palei@sap.com",
        displayName: (options.firstName || "Tophan") + " " + (options.lastName || "Palei")
    };
    return function (_req, res) {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(user));
    };
};
