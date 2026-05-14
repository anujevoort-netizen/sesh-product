import { createError } from "../common";

export const requestValidator = (function () {
  function init(request) {
    const getShop = () => {
      const shop = request.headers.get("X-Shop-Name");
      if (!shop?.trim()) {
        throw createError({
          name: "ValidationError",
          message: "Missing Shop header from the request",
        });
      }
      return shop;
    };

    const validateSchema = async (schema) => {
      try {
        const body = await request.json();
        await schema.validateAsync(body);
        return body;
      } catch (err) {
        console.log(err);
        throw createError({
          name: "ValidationError",
          message: "Invalid Request",
        });
      }
    };

    return {
      getShop,
      validateSchema,
    };
  }

  return {
    init,
  };
})();
