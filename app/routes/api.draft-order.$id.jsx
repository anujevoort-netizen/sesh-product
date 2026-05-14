import shopify from "../shopify.server.js";
import constants from "../common/constants.js";
import { json } from "@remix-run/node";
import { withOrigins } from "../common/index.js";
import { AvalaraPayloadBuilder } from "../utils/avalaraPayloadBuilder.js";
import { AvalaraService } from "../utils/avalaraService.js";
import { requestValidator } from "../utils/validator.js";
import dbClient from "../queries/dbClient.js";
import { shopifyGraph } from "../queries/shopifyGraph.js";

export const loader = async ({ request }) => {
  const cors = withOrigins(constants.Config.CORS.origin);
  return await cors(request, json({}));
};

export const action = async ({ request, params }) => {
  const cors = withOrigins(constants.Config.CORS.origin);
  try {
    const validator = requestValidator.init(request);
    const shop = validator.getShop();

    const { admin, session } = await shopify.unauthenticated.admin(shop);

    const shopifyClient = shopifyGraph.init(admin);
    const order = await shopifyClient.getDraftOrder(
      `gid://shopify/DraftOrder/${params.id}`,
    );

    const filteredLines = (order.lineItems.nodes || []).filter(
      (li) =>
        li.sku != constants.Item.Excise &&
        !li.sku?.startsWith("ROUTEINS") &&
        li.sku != "es-shipping-protection",
    );

    if (filteredLines.length <= 0 || order.customer == null) {
      return await cors(request, json({ success: true }));
    }

    const mappedLines = filteredLines.map((line) => ({
      ...line,
      quantity: line.quantity,
      effectivePrice:
        +line.approximateDiscountedUnitPriceSet?.shopMoney?.amount || 0,
    }));
    const shippingAddress = {
      address1: order.shippingAddress?.address1,
      city: order.shippingAddress?.city,
      provinceCode: order.shippingAddress?.provinceCode,
      countryCode: order.shippingAddress?.countryCodeV2,
      zip: order.shippingAddress?.zip,
    };
    const tid = order.name.replace(/#/g, "");

    const config = await dbClient.getAvalaraConfig(session.shop);
    const builder = AvalaraPayloadBuilder.init(config, shop);
    const transactionPayload = builder
      .setAdjustmentType("SalesInvoice")
      .setOrderNumber(order.name)
      .setTransactionId(tid)
      .setBuyer(order.customer, order.purchasingEntity)
      .setEntityCode(order.customer)
      .setTransactionType(order.customer)
      .setUserData(order.email)
      .setDestinationAddress(shippingAddress)
      .addLines(mappedLines)
      .addFrightLine({
        sku: constants.Item.Freight,
        amount: +order.totalShippingPriceSet?.shopMoney.amount || 0,
        quantity: 1,
      })
      .build();

    const service = AvalaraService.init(config, { enableLogs: true });
    const [taxResult] = await service.createOrAdjust(transactionPayload);

    const lineItems = filteredLines.map((fl) => {
      return {
        variantId: fl.variant.id || fl.product.id,
        quantity: fl.quantity,
      };
    });

    if (taxResult?.TotalTaxAmount > 0) {
      lineItems.push({
        quantity: 1,
        sku: "es-excise-tax",
        title: "Excise Tax",
        requiresShipping: false,
        taxable: false,
        originalUnitPrice: +taxResult.TotalTaxAmount.toFixed(2),
      });
      await shopifyClient.updateDraftOrder(
        {
          lineItems,
        },
        order.id,
      );
      console.log("Updated with new amount");
    }

    return await cors(request, json({ success: true }));
  } catch (err) {
    console.log("Error from draft order action => ", err);

    const data = {
      success: false,
      message: err.message,
    };

    return await cors(request, json(data, { status: err.code || 500 }));
  }
};
