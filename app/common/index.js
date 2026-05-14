import { cors } from "remix-utils/cors";

const toId = (gid) => {
  const startIndex = gid.lastIndexOf("/") + 1;
  const endIndex = gid.indexOf("?");

  const extractedId = gid.substring(
    startIndex,
    endIndex !== -1 ? endIndex : undefined,
  );

  return extractedId;
};

const safeParse = (note) => {
  try {
    return JSON.parse(note);
  } catch (err) {
    return null;
  }
};

const groupBy = (arr, criteria) => {
  return arr.reduce((obj, item) => {
    var key = typeof criteria === "function" ? criteria(item) : item[criteria];

    if (!obj.hasOwnProperty(key)) {
      obj[key] = [];
    }

    obj[key].push(item);
    return obj;
  }, {});
};

const asyncWrapper = (asyncFunction) => {
  return async (...args) => {
    try {
      const data = await asyncFunction(...args);
      return [data, null];
    } catch (error) {
      console.log(error);
      return [null, error];
    }
  };
};

const withOrigins = (origin) => {
  return (request, response, options) => {
    const copyOptions = {
      ...options,
      origin,
    };
    return cors(request, response, copyOptions);
  };
};

const createError = ({ name, message, code = 400 }) => {
  const error = new Error(message);
  error.name = name;
  error.code = code;
  error.isCustom = true;
  return error;
};

export { safeParse, toId, groupBy, asyncWrapper, withOrigins, createError };
