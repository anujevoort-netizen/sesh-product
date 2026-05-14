export const AvalaraService = (function () {
  function init(config, { enableLogs = false } = {}) {
    if (!config) throw new Error("Failed to load config");

    const version = "v1";
    let baseUrl, companyId, username, password;

    if (config.environmentMode === "dev") {
      baseUrl = `https://excisesbx.avalara.com/api/${version}`;
      companyId = config.devSettings.companyId;
      username = config.devSettings.username;
      password = config.devSettings.password;
    } else {
      baseUrl = `https://excise.avalara.com/api/${version}`;
      companyId = config.prodSettings.companyId;
      username = config.prodSettings.username;
      password = config.prodSettings.password;
    }

    const stringToEncode = `${username}:${password}`;
    const token = Buffer.from(stringToEncode).toString("base64");
    const headers = {
      Authorization: `Basic ${token}`,
      "x-company-id": companyId,
      "Content-Type": "application/json",
    };

    async function call(url, options = { method: "GET" }) {
      const { body, ...rest } = options;
      const response = await fetch(url, {
        ...rest,
        body: body ? JSON.stringify(body) : undefined,
        headers,
      });
      const type = response.headers.get("content-type");
      if (response.ok) {
        const data = await response.json();
        if (enableLogs) {
          console.log("AVALARA RESPONSE => ", JSON.stringify(data, null, 2));
        }
        return [data, null];
      } else {
        let errorObj = {};
        if (type.includes("text")) {
          const errorText = await response.text();
          Object.assign(errorObj, {
            message: errorText,
          });
        } else if (type.includes("json")) {
          const errorJson = await response.json();
          Object.assign(errorObj, errorJson);
        }
        if (enableLogs) {
          console.log("ERROR => ", JSON.stringify(errorObj, null, 2));
        }
        return [null, errorObj];
      }
    }

    async function ping() {
      const url = `${baseUrl}/Utilities/Ping`;
      return await call(url);
    }

    async function createOrAdjust(payload) {
      if (enableLogs) {
        console.log("PAYLOAD TO SEND => ", JSON.stringify(payload, null, 2));
      }
      return await call(`${baseUrl}/AvaTaxExcise/transactions/createoradjust`, {
        method: "POST",
        body: payload,
      });
    }

    async function commit(id) {
      return await call(`${baseUrl}/AvaTaxExcise/transactions/${id}/commit`, {
        method: "POST",
        body: {},
      });
    }

    async function _void(id) {
      return await call(`${baseUrl}/AvaTaxExcise/transactions/${id}/void`, {
        method: "POST",
        body: {},
      });
    }

    // Public API functions
    return {
      ping,
      createOrAdjust,
      commit,
      _void,
    };
  }

  return {
    init,
  };
})();
