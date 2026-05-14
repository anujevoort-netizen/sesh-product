import { taxQuoteSchema } from "../schema/index.js";
import shopify from "../shopify.server.js";
import { transformVariants } from "../utils/index.js";
import constants from "../common/constants.js";
import { json } from "@remix-run/node";
import { createError, withOrigins } from "../common/index.js";
import { AvalaraPayloadBuilder } from "../utils/avalaraPayloadBuilder.js";
import { AvalaraService } from "../utils/avalaraService.js";
import { requestValidator } from "../utils/validator.js";
import dbClient from "../queries/dbClient.js";
import { shopifyGraph } from "../queries/shopifyGraph.js";

export const loader = async ({ request }) => {
  const cors = withOrigins(constants.Config.CORS.origin);
  return await cors(request, json({}));
};

const customerProfileToPurchasingEntity = (customer) => {
  const firstProfile = customer.companyContactProfiles?.[0]?.company;
  if (!firstProfile) return {};

  const location = firstProfile.locations?.nodes?.[0];
  return {
    company: {
      id: firstProfile.id,
      name: firstProfile.name,
      externalId: firstProfile.externalId,
    },
    location,
  };
};

export const action = async ({ request }) => {
  const cors = withOrigins(constants.Config.CORS.origin);
  try {
    const validator = requestValidator.init(request);
    const shop = validator.getShop();

    const { admin, session } = await shopify.unauthenticated.admin(shop);
    const body = await validator.validateSchema(taxQuoteSchema);
    const config = await dbClient.getAvalaraConfig(session.shop);

    const { email, phone, products, shippingAddress, token, frightItem } = body;
    let customer = null,
      variants = null;

    const shopifyClient = shopifyGraph.init(admin);
    const promises = [
      shopifyClient.getCustomer(email, phone),
      shopifyClient.getProductVariants(products.map((p) => p.id)),
    ];
    const results = await Promise.allSettled(promises);
    if (results[0].status == "fulfilled" && results[0].value) {
      customer = results[0].value;
      customer.purchasingEntity = customerProfileToPurchasingEntity(customer);
    }
    if (results[1].status == "fulfilled") {
      variants = results[1].value;
    }

    if (products.length !== variants?.length) {
      throw createError({
        name: "ProductsMismatch",
        message: "Encountered an error while fetching products.",
      });
    }

    const mappedItems = transformVariants(variants, products);
    const builder = AvalaraPayloadBuilder.init(config, session.shop);
    const payload = builder
      .setAdjustmentType("SalesOrder")
      .setBuyer(customer)
      .setEntityCode(customer)
      .setTransactionType(customer)
      .setUserData(email)
      .setTransactionId(token)
      .setOrderNumber("Test_NIC")
      .setDestinationAddress(shippingAddress)
      .addLines(mappedItems)
      .addFrightLine(frightItem)
      .build();

    const service = AvalaraService.init(config, { enableLogs: true });
    const [taxResult, taxErrors] = await service.createOrAdjust(payload);
    if (taxErrors) {
      return await cors(request, json({ success: false, taxErrors }));
    }

    const avalaraItems = payload.newTransaction.TransactionLines?.map((tl) => {
      return {
        sku: tl.ProductCode,
        units: tl.BilledUnits,
        wholesalePrice: tl.AlternateUnitPrice,
        retailPrice: tl.UnitPrice,
      };
    });

    return await cors(
      request,
      json({ success: true, taxResult, avalaraItems }),
    );
  } catch (err) {
    console.log("TAX generation error => ", err);

    const data = {
      success: false,
      message: err.message,
    };

    return await cors(request, json(data, { status: err.code || 500 }));
  }
};
