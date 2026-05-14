import { json } from "@remix-run/node";
import shopify from "../shopify.server.js";
import { requestValidator } from "../utils/validator";

export const action = async ({ request }) => {
  try {
    const validator = requestValidator.init(request);
    const shop = validator.getShop();
    await shopify.unauthenticated.admin(shop);

    /**
     * Place for testing locally.
     */

    return json({ success: true });
  } catch (err) {
    console.log("Product creation error => ", err);

    const data = {
      success: false,
      message: err.message,
    };

    return json(data, { status: err.code || 500 });
  }
};
