"use strict";
const https = require('https');

const JIRA_COOKIE =
    'dtCookie=v_4_srv_15_sn_769387DA530EFEA9C46349A06AD2289D_perc_100000_ol_0_mul_1_app-3Aea7c4b59f27d43eb_1; GCILB="8853c4bbd4b75dd4"; rxVisitor=17974014729129LGMT35JV5N0DFEIFOD69DCHCRC64550; dtSa=-; seraph.rememberme.cookie=13022303%3A31aa0da69e348500f7349a89abdd277750dc70e9; rxvt=1797403293132|1797401472914; dtPC=15$401491124_673h-vUAJCVKAMLQFJFMWNPMKMFBCIUUKLVVTU-0e0; atlassian.xsrf.token=BL21-PM8G-VRX3-HE7F_07b897b8f77d1ad296700f6dd12dd6ef8760f342_lin; JSESSIONID=F65804FDC8909E1D27DE5426C69201E9';

function callJira(jiraUrl) {
    return new Promise((resolve, reject) => {
        try {
            const url = new URL(jiraUrl);
            const req = https.request(
                {
                    hostname: url.hostname,
                    path: url.pathname + url.search,
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                        'Cookie': JIRA_COOKIE
                    }
                },
                (resp) => {
                    let data = '';
                    resp.on('data', chunk => { data += chunk.toString(); });
                    resp.on('end', () => {
                        if (resp.statusCode >= 400) {
                            reject(new Error('Jira ' + resp.statusCode + ': ' + data.slice(0, 300)));
                        } else {
                            try { resolve(JSON.parse(data)); }
                            catch (e) { reject(new Error('Invalid JSON from Jira: ' + data.slice(0, 200))); }
                        }
                    });
                }
            );
            req.on('error', reject);
            req.end();
        } catch (e) {
            reject(e);
        }
    });
}

function callJiraPost(jiraUrl, jsonBody) {
    return new Promise((resolve, reject) => {
        try {
            const url = new URL(jiraUrl);
            const bodyStr = typeof jsonBody === 'string' ? jsonBody : JSON.stringify(jsonBody);
            const req = https.request(
                {
                    hostname: url.hostname,
                    path: url.pathname + url.search,
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(bodyStr),
                        'Cookie': JIRA_COOKIE
                    }
                },
                (resp) => {
                    let data = '';
                    resp.on('data', chunk => { data += chunk.toString(); });
                    resp.on('end', () => {
                        if (resp.statusCode >= 400) {
                            reject(new Error('Jira ' + resp.statusCode + ': ' + data.slice(0, 300)));
                        } else {
                            try { resolve(data ? JSON.parse(data) : {}); }
                            catch (e) { resolve({}); }
                        }
                    });
                }
            );
            req.on('error', reject);
            req.write(bodyStr);
            req.end();
        } catch (e) {
            reject(e);
        }
    });
}

function sendJson(res, statusCode, body) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
}

module.exports = function ({ options }) {
    return function (req, res, next) {
        const handleGet = async (jiraUrl) => {
            if (!jiraUrl) return next();
            try {
                const data = await callJira(jiraUrl);
                sendJson(res, 200, { Json: JSON.stringify(data) });
            } catch (e) {
                sendJson(res, 500, { error: e.message });
            }
        };

        const handlePost = async (jiraUrl, jsonBody) => {
            if (!jiraUrl) return next();
            try {
                const data = await callJiraPost(jiraUrl, jsonBody);
                sendJson(res, 200, { Json: JSON.stringify(data) });
            } catch (e) {
                sendJson(res, 500, { error: e.message });
            }
        };

        if (req.method === 'GET') {
            const { searchParams } = new URL(req.url, 'http://localhost');
            handleGet(searchParams.get('Url'));
        } else if (req.method === 'POST') {
            let body = '';
            req.on('data', chunk => { body += chunk.toString(); });
            req.on('end', () => {
                const params = new URLSearchParams(body);
                const jiraUrl = params.get('Url');
                const jsonBody = params.get('Json');
                if (jsonBody) {
                    handlePost(jiraUrl, jsonBody);
                } else {
                    handleGet(jiraUrl);
                }
            });
        } else {
            next();
        }
    };
};
