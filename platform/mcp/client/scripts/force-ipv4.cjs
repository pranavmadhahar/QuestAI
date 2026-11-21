// Force Node.js DNS lookups to use IPv4 for the Tavily MCP connection.

const dns = require("dns");

console.error("QuestAI Tavily IPv4 preload loaded");

const originalLookup = dns.lookup;

dns.lookup = function (hostname, options, callback) {
    if (typeof options === "function") {
        callback = options;
        options = {};
    }

    options = {
        ...options,
        family: 4
    };

    return originalLookup.call(this, hostname, options, callback);
};