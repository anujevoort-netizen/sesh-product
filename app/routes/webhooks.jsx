import { authenticate } from "../shopify.server";
import { json } from "@remix-run/node";
import db from "../db.server";
import constants from "../common/constants";
import { toId } from "../common";
import { AvalaraService } from "../utils/avalaraService";
import { AvalaraPayloadBuilder } from "../utils/avalaraPayloadBuilder";
import { getUpdatedMetafield, setPurchasingEntityToCustomer, wasExciseItemChanged } from "../utils";
import dbClient from "../queries/dbClient";
import { shopifyGraph } from "../queries/shopifyGraph";

const webhooksCache = {};
const fulfillmentCache = {};

export const action = async ({ request }) => {
  const { topic, shop, session, admin, payload, webhookId } =
    await authenticate.webhook(request);

  if (!admin && topic !== "SHOP_REDACT") {
    // The admin context isn't returned if the webhook fired after a shop was uninstalled.
    // The SHOP_REDACT webhook will be fired up to 48 hours after a shop uninstalls the app.
    // Because of this, no admin context is available.
    throw new Response();
  }

  /**
   * Shopify sometimes sends same webhook request again, in case there was an error or previous response took so long.
   * Adding local cache.
   *
   * There are only two hard things in computer science: cache invalidation and naming things.
   * -- Phil Karlton.
   */
  if (webhooksCache[webhookId]) {
    console.log(`already processed topic ${topic} for webhook id ${webhookId}`);
    return json({});
  }
  webhooksCache[webhookId] = true;
  console.log(`Processing topic ${topic} for webhook id ${webhookId} `);

  try {
    // The topics handled here should be declared in the shopify.app.toml.
    // More info: https://shopify.dev/docs/apps/build/cli-for-apps/app-configuration
    switch (topic) {
      case "APP_UNINSTALLED":
        if (session) {
          await db.session.deleteMany({ where: { shop } });
        }
        break;
      case "ORDERS_CREATE": {
        const shopifyClient = shopifyGraph.init(admin);
        const order = await shopifyClient.getOrder(
          payload.admin_graphql_api_id,
        );
        setPurchasingEntityToCustomer(order);
        const filteredLines = (order.lineItems.nodes || []).filter(
          (li) =>
            li.sku != constants.Item.Excise &&
            !li.sku?.startsWith("ROUTEINS") &&
            li.sku != "es-shipping-protection",
        );

        const mappedLines = filteredLines.map((line) => ({
          ...line,
          quantity: line.currentQuantity,
          effectivePrice:
            +line.discountedUnitPriceAfterAllDiscountsSet?.shopMoney?.amount ||
            0,
        }));
        const shippingAddress = {
          address1: order.shippingAddress?.address1,
          city: order.shippingAddress?.city,
          provinceCode: order.shippingAddress?.provinceCode,
          countryCode: order.shippingAddress?.countryCodeV2,
          zip: order.shippingAddress?.zip,
        };
        const tid = order.name.replace(/#/g, "");

        const config = await dbClient.getAvalaraConfig(shop);
        const builder = AvalaraPayloadBuilder.init(config, shop);
        const transactionPayload = builder
          .setAdjustmentType("SalesInvoice")
          .setOrderNumber(order.name)
          .setTransactionId(tid)
          .setBuyer(order.customer)
          .setEntityCode(order.customer)
          .setTransactionType(order.customer)
          .setUserData(order.customer?.email || order.customer?.phone)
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

        const foundExciseLine = (order.lineItems.nodes || []).find(
          (n) => n.sku == constants.Item.Excise,
        );

        if (!foundExciseLine && taxResult?.TotalTaxAmount > 0) {
          // const { calculatedId } = await shopifyClient.beginOrderLineEdit(
          //   order.id,
          // );
          // await shopifyClient.addCustomItemToOrder(
          //   calculatedId,
          //   "Excise Tax",
          //   taxResult.TotalTaxAmount,
          // );
          // await shopifyClient.commitOrderEdit(calculatedId);
          console.log(
            `Order ${order.name} didn't have excise tax, added after order placed.`,
          );
        }

        const updatedMetafield = getUpdatedMetafield(order, taxResult);
        if (updatedMetafield) {
          await shopifyClient.updateOrder(updatedMetafield);
        }

        const exciseItemToFulfill = await shopifyClient.getFulfillmentOrder(
          order.id,
        );
        if (exciseItemToFulfill) {
          const input = {
            notifyCustomer: false,
            lineItemsByFulfillmentOrder: [
              {
                fulfillmentOrderId: exciseItemToFulfill.fulfillmentOrderId,
                fulfillmentOrderLineItems: [
                  {
                    id: exciseItemToFulfill.fulfillmentOrderLineItemId,
                    quantity: exciseItemToFulfill.quantity,
                  },
                ],
              },
            ],
          };
          await shopifyClient.fulfillmentCreate(input);
        }

        return json({ success: true });
      }
      case "DRAFT_ORDERS_CREATE": {
        const shopifyClient = shopifyGraph.init(admin);
        const order = await shopifyClient.getDraftOrder(
          payload.admin_graphql_api_id,
        );
        setPurchasingEntityToCustomer(order);

        const filteredLines = (order.lineItems.nodes || []).filter(
          (li) =>
            li.sku != constants.Item.Excise &&
            !li.sku?.startsWith("ROUTEINS") &&
            li.sku != "es-shipping-protection",
        );

        if (filteredLines.length <= 0 || order.customer == null) {
          return json({ success: true });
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
          .setBuyer(order.customer)
          .setEntityCode(order.customer)
          .setTransactionType(order.customer)
          .setUserData(order.email || order.customer?.phone)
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

        return json({ success: true });
      }
      case "ORDERS_EDITED": {
        const shopifyClient = shopifyGraph.init(admin);
        const order_gid = `gid://shopify/Order/${payload.order_edit.order_id}`;
        const order = await shopifyClient.getOrder(order_gid);
        setPurchasingEntityToCustomer(order);

        const { line_items } = payload.order_edit;
        let canIgnore = false;
        if (line_items.additions.length > 0) {
          canIgnore = wasExciseItemChanged(
            line_items.additions,
            order.lineItems.nodes,
          );
        }
        if (line_items.removals.length > 0) {
          canIgnore = wasExciseItemChanged(
            line_items.removals,
            order.lineItems.nodes,
          );
        }

        /**
         * ATTENTION: This check is crucial to avoid infinite loop of webhook trigger.
         *
         * Example:
         * => this webhook endpoint (ORDERS_EDITED) is called when order is edited.
         *
         * => later when processing this request, item can be added or updated to the order.
         *    (i.e. based on tax amount received; excise item is either added or updated)
         *
         * => This is considered update to an order and hence it again triggers ORDERS_EDITED, voila!
         *    above logic checks `WHAT` is added / removed
         */
        if (canIgnore) {
          return json({ success: true });
        }

        const linesToProcess = order.lineItems.nodes.filter(
          (li) =>
            li.currentQuantity > 0 &&
            li.sku != null &&
            li.sku != constants.Item.Excise &&
            !li.sku?.startsWith("ROUTEINS") &&
            li.sku != "es-shipping-protection",
        );
        if (linesToProcess.length == 0) {
          console.log("No items to process for orders / edit.");
          return json({});
        }

        const mappedLines = linesToProcess.map((line) => ({
          ...line,
          quantity: line.currentQuantity,
          effectivePrice:
            +line.discountedUnitPriceAfterAllDiscountsSet?.shopMoney?.amount ||
            0,
        }));
        const shippingAddress = {
          address1: order.shippingAddress?.address1,
          city: order.shippingAddress?.city,
          provinceCode: order.shippingAddress?.provinceCode,
          countryCode: order.shippingAddress?.countryCodeV2,
          zip: order.shippingAddress?.zip,
        };
        const tid = order.name.replace(/#/g, "");

        const config = await dbClient.getAvalaraConfig(shop);
        const builder = AvalaraPayloadBuilder.init(config, shop);
        const transactionPayload = builder
          .setAdjustmentType("SalesInvoice")
          .setTransactionId(tid)
          .setOrderNumber(order.name)
          .setBuyer(order.customer)
          .setEntityCode(order.customer)
          .setTransactionType(order.customer)
          .setUserData(order.email || order.customer?.phone)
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

        // adjust excise item quantity based on response
        const foundExciseLine = (order.lineItems?.nodes || []).find(
          (li) =>
            li.currentQuantity > 0 &&
            (li.sku == constants.Item.Excise || li.sku == null),
        );

        const currentPrice =
          +foundExciseLine?.discountedUnitPriceAfterAllDiscountsSet?.shopMoney
            ?.amount || 0;
        const newPrice = taxResult.TotalTaxAmount || 0;

        if (currentPrice == newPrice) {
          console.log("Older and new tax value is same on order edit");
          return json({});
        }

        const { calculatedId, calculatedExciseLineId } =
          await shopifyClient.beginOrderLineEdit(order_gid);

        if (foundExciseLine) {
          await shopifyClient.orderEditSetQuantity(
            calculatedId,
            calculatedExciseLineId,
            0,
          );
          console.log("removed old line");
        }

        if (newPrice > 0) {
          await shopifyClient.addCustomItemToOrder(
            calculatedId,
            "Excise Tax",
            newPrice,
          );
          console.log("added custom line with new price");
        }

        await shopifyClient.commitOrderEdit(calculatedId);
        console.log("order updated");

        return json({ success: true });
      }
      case "DRAFT_ORDERS_UPDATE": {
        const shopifyClient = shopifyGraph.init(admin);
        const order = await shopifyClient.getDraftOrder(
          payload.admin_graphql_api_id,
        );
        setPurchasingEntityToCustomer(order);

        const filteredLines = (order.lineItems.nodes || []).filter(
          (li) =>
            li.sku != constants.Item.Excise &&
            !li.sku?.startsWith("ROUTEINS") &&
            li.sku != "es-shipping-protection",
        );

        const foundExciseTax = (order.lineItems.nodes || []).find(
          (li) => li.sku == constants.Item.Excise,
        );

        if (filteredLines.length <= 0 || order.customer == null) {
          return json({ success: true });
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
          .setBuyer(order.customer)
          .setEntityCode(order.customer)
          .setTransactionType(order.customer)
          .setUserData(order.email || order.customer?.phone)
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

        const currentPrice =
          +foundExciseTax?.approximateDiscountedUnitPriceSet?.shopMoney
            ?.amount || 0;

        if (currentPrice == taxResult?.TotalTaxAmount) {
          console.log("No change in tax captured");
          /**
           * Check to detect if webhook call was a result of order update or genuine order update.
           */
          return json({});
        }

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

        return json({ success: true });
      }
      case "ORDERS_FULFILLED": {
        const tid = (payload.name || "")?.replace(/#/g, "");
        if (fulfillmentCache[tid]) {
          console.log(
            "Order was already fulfilled, it is likely that refund event added/removed new excise item",
          );
          return json({});
        }
        const config = await dbClient.getAvalaraConfig(shop);
        const service = AvalaraService.init(config, { enableLogs: true });

        await service.commit(tid);
        fulfillmentCache[tid] = true;

        return json({ success: true });
      }
      case "ORDERS_CANCELLED": {
        const config = await dbClient.getAvalaraConfig(shop);
        const service = AvalaraService.init(config, { enableLogs: true });

        const tid = (payload.name || "")?.replace(/#/g, "");
        await service._void(tid);

        return json({ success: true });
      }
      case "REFUNDS_CREATE": {
        /**
         * can detect if Only excise item refund happened
         * how = there is only one refund line with sku == null
         *
         * -when this can happen
         * - quantity decrease
         *
         * can free difference amount ?
         * diff = get payload line price - updated line price
         * map this difference to payload line id and price to difference as to refund.
         */

        if (!payload.return?.id) {
          console.log(
            "Ignore this refund. Either it was auto initiated due to quantity reduction or manual.",
          );
          return json({});
        }

        const { refund_line_items, refund_shipping_lines } = payload;
        const shopifyClient = shopifyGraph.init(admin);
        const { return: associatedReturn } = await shopifyClient.getReturnById(
          payload.return?.admin_graphql_api_id,
        );

        const mappedLines = (refund_line_items || [])
          .filter(
            (rli) =>
              rli.line_item.sku != constants.Item.Excise &&
              rli.line_item.sku != null &&
              !rli.line_item.sku?.startsWith("ROUTEINS") &&
              rli.line_item?.sku != "es-shipping-protection",
          )
          .map((rli) => {
            const foundOrderLine =
              associatedReturn?.order?.lineItems?.nodes?.find(
                (n) => toId(n.id) == rli.line_item_id,
              );

            if (foundOrderLine) {
              return {
                ...foundOrderLine,
                effectivePrice: +(rli.subtotal / rli.quantity).toFixed(2),
                quantity: -rli.quantity,
              };
            }
            return null;
          })
          .filter(Boolean);
        if (mappedLines.length == 0) {
          console.log("No line items to process for refund");
          return json({});
        }
        const shippingAddress = {
          address1: associatedReturn?.order.shippingAddress?.address1,
          city: associatedReturn?.order.shippingAddress?.city,
          provinceCode: associatedReturn?.order.shippingAddress?.provinceCode,
          countryCode: associatedReturn?.order.shippingAddress?.countryCodeV2,
          zip: associatedReturn?.order.shippingAddress?.zip,
        };
        const shippingAmount = (refund_shipping_lines || []).reduce(
          (prev, curr) => {
            return (prev += +curr?.shipping_line?.discounted_price);
          },
          0,
        );

        const tid = (associatedReturn?.name || "").replace(/#/g, "");
        const config = await dbClient.getAvalaraConfig(shop);
        const builder = AvalaraPayloadBuilder.init(config, shop);
        const transactionPayload = builder
          .setAdjustmentType("ReturnInvoice")
          .setTransactionId(tid)
          .setOrderNumber(associatedReturn.order.name)
          .setEffectiveDate(associatedReturn.order.createdAt)
          .setBuyer(associatedReturn.order?.customer)
          .setEntityCode(associatedReturn.order?.customer)
          .setTransactionType(associatedReturn.order?.customer)
          .setUserData(associatedReturn?.order.email)
          .setDestinationAddress(shippingAddress)
          .addLines(mappedLines)
          .addFrightLine({
            sku: constants.Item.Freight,
            amount: +shippingAmount.toFixed(2),
            quantity: -1,
          })
          .build();

        const service = AvalaraService.init(config, { enableLogs: true });
        const [taxResult] = await service.createOrAdjust(transactionPayload);
        await service.commit(tid);

        // decrease excise item quantity based on tax response
        // refund what tax responded with
        const foundExciseLine = (
          associatedReturn?.order.lineItems?.nodes || []
        ).find(
          (li) =>
            li.currentQuantity > 0 &&
            (li.sku == constants.Item.Excise || li.sku == null),
        );

        const currentPrice =
          +foundExciseLine?.discountedUnitPriceAfterAllDiscountsSet?.shopMoney
            ?.amount || 0;
        const newPrice = currentPrice + (taxResult.TotalTaxAmount || 0);

        if (foundExciseLine) {
          const refund = new admin.rest.resources.Refund({
            session,
          });
          refund.order_id = toId(associatedReturn.order?.id);
          const calculatedRefund = await refund.calculate({
            body: {
              refund: {
                currency: "USD",
                refund_line_items: [
                  {
                    line_item_id: toId(foundExciseLine.id),
                    quantity: 1,
                    restock_type: "no_restock",
                  },
                ],
              },
            },
          });

          const input = {
            orderId: associatedReturn?.order.id,
            note: "Excise item refunded from Evoort/Avalara app.",
            refundLineItems: [
              {
                lineItemId: foundExciseLine.id,
                quantity: 1,
              },
            ],
            transactions: (calculatedRefund?.refund.transactions || []).map(
              (t) => ({
                parentId: `gid://shopify/OrderTransaction/${t.parent_id}`,
                amount: currentPrice,
                kind: "REFUND",
                gateway: t.gateway,
                orderId: associatedReturn?.order.id,
              }),
            ),
          };
          const refundId = await shopifyClient.createRefund(input);
          console.log("Refund created with id => ", refundId);
        }
        if (newPrice > 0) {
          const { calculatedId } = await shopifyClient.beginOrderLineEdit(
            associatedReturn.order?.id,
          );
          await shopifyClient.addCustomItemToOrder(
            calculatedId,
            "Excise Tax",
            newPrice,
          );
          await shopifyClient.commitOrderEdit(calculatedId);
          console.log("indicates refund - added custom line with new price");
        }

        return json({ success: true });
      }
      case "CUSTOMERS_DATA_REQUEST":
      case "CUSTOMERS_REDACT":
      case "SHOP_REDACT":
      default:
        throw new Response("Unhandled webhook topic", { status: 404 });
    }
  } catch (err) {
    console.log(err);
    return json({}, { status: err.code || 500 });
  }
};
