import { createError } from "../common";
import constants from "../common/constants";

export const shopifyGraph = (function () {
  function init(admin) {
    const sendGraphQL = async (q, input = null, ownerId = undefined) => {
      let payload = {};
      if (input) {
        payload = {
          variables: {
            input,
            ownerId,
          },
        };
      }
      try {
        const res = await admin.graphql(q, payload).then((r) => r.json());
        return res.data;
      } catch (err) {
        throw createError({
          name: "GraphQLError",
          message: err.message || "Failed to get Data from GraphQL",
        });
      }
    };

    const getOrder = async (id) => {
      const q = `{
        order (id:"${id}") {
          id
          name
	  email
          createdAt
          purchasingEntity {
            ... on PurchasingCompany {
              location {
                id
                name
                externalId
              }
              company {
                id
                name
                externalId
              }
            }
          }
          customer {
            id
            firstName
            lastName
            email
            phone
            companyContactProfiles {
              company {
                id
                name
                locations (first: 1) {
                  nodes {
                    id
                    name
                  }
                }
              }
            }
            metafields (first: 100) {
              nodes {
                id
                key
                value
                jsonValue
              }
            }
          }
          totalShippingPriceSet {
            shopMoney {
              amount
            }
          }
          shippingAddress {
            address1
            city
            country
            countryCodeV2
            province
            provinceCode
            zip
          }
          metafield (namespace:"avatax_excise", key:"${constants.Config.Metafield.Keys.TransactionLogs}") {
            id
            key
            value
            jsonValue
          }
          lineItems (first: 250) {
            nodes {
              id
              sku
              discountedUnitPriceAfterAllDiscountsSet {
                shopMoney {
                  amount
                  currencyCode
                }
              }
              quantity
              currentQuantity
              refundableQuantity
              discountAllocations {
                allocatedAmountSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
              }
              product {
                id
                metafields (namespace:"${constants.Config.Avalara.NAMESPACE}", first: 50) {
                  nodes {
                    id
                    key
                    value
                    jsonValue
                  }
                }
              }
              variant {
                id
                sku
                price
                inventoryItem {
                  unitCost {
                    amount
                  }
                }
                metafields (namespace:"${constants.Config.Avalara.NAMESPACE}", first: 50) {
                  nodes {
                    id
                    key
                    value
                    jsonValue
                  }
                }
              }
            }
          }
        }
      }`;
      const data = await sendGraphQL(q);
      if (!data.order) {
        throw createError({
          message: "Order Not Found",
          name: "OrderNotFound",
          code: 404,
        });
      }
      return data.order;
    };

    const getDraftOrder = async (id) => {
      const q = `{
        draftOrder(id: "${id}") {
          id
          name
          email
	  purchasingEntity {
            ... on PurchasingCompany {
              location {
                id
                name
                externalId
              }
              company {
                id
                name
                externalId
              }
            }
          }
          phone
          createdAt
          customer {
            id
            phone
            firstName
            lastName
            companyContactProfiles {
              company {
                id
                name
                locations (first: 1) {
                  nodes {
                    id
                    name
                  }
                }
              }
            }
            verifiedEmail
            metafields(first: 100) {
              nodes {
                id
                key
                value
                jsonValue
              }
            }
          }
          totalShippingPriceSet {
            shopMoney {
              amount
            }
          }
          shippingAddress {
            address1
            city
            country
            countryCodeV2
            province
            provinceCode
            zip
          }
          metafield(
            namespace: "avatax_excise"
            key: "${constants.Config.Metafield.Keys.TransactionLogs}"
          ) {
            id
            key
            value
            jsonValue
          }
          lineItems(first: 250) {
            nodes {
              id
              sku
              quantity
              approximateDiscountedUnitPriceSet {
                shopMoney {
                  amount
                  currencyCode
                }
              }
              appliedDiscount {
                amountSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
              }
              product {
                id
                metafields(namespace: "${constants.Config.Avalara.NAMESPACE}", first: 50) {
                  nodes {
                    id
                    key
                    value
                    jsonValue
                  }
                }
              }
              variant {
                id
                sku
                price
                inventoryItem {
                  unitCost {
                    amount
                  }
                }
                metafields(namespace: "${constants.Config.Avalara.NAMESPACE}", first: 50) {
                  nodes {
                    id
                    key
                    value
                    jsonValue
                  }
                }
              }
            }
          }
        }
      }`;
      const data = await sendGraphQL(q);
      if (!data.draftOrder) {
        throw createError({
          message: "Draft Order Not Found",
          name: "DraftOrderNotFound",
          code: 404,
        });
      }
      return data.draftOrder;
    };

    const updateDraftOrder = async (input, id) => {
      const q = `
      mutation updateDraftOrder($input: DraftOrderInput!, $ownerId: ID!) {
        draftOrderUpdate(input: $input, id: $ownerId) {
          draftOrder {
            id
          }
          userErrors {
            message
            field
          }
        }
      }`;

      const data = await sendGraphQL(q, input, id);
      if (data?.draftOrderUpdate?.userErrors?.length > 0) {
        console.log(JSON.stringify(data.draftOrderUpdate.userErrors));
        throw createError({
          name: "DraftOrderUpdateFailed",
          message: "Failed to update draft order",
        });
      }
      return data;
    };

    const getProductVariants = async (ids) => {
      const q = `{
        nodes(ids: ${JSON.stringify(ids)}) {
          ... on ProductVariant {
            id,
            sku,
            price,
            title,
            taxable,
            displayName,
            inventoryItem {
              unitCost {
                amount
              }
            },
            metafields (namespace: "${constants.Config.Avalara.NAMESPACE}", first: 250) {
              nodes {
                id,
                key,
                value
              }
            },
            product {
              id,
              metafields (namespace: "${constants.Config.Avalara.NAMESPACE}", first: 250) {
                nodes {
                  id,
                  key,
                  value
                }
              }
            }
          }
        }
      }`;
      const data = await sendGraphQL(q);
      const variants = data?.nodes?.filter(Boolean) || [];
      return variants;
    };

    const getCustomer = async (email, phone = null) => {
      let findArr = [];
      if (email) {
        findArr.push("email:" + email);
      }
      if (phone) {
        findArr.push("phone:" + phone);
      }
      const q = `{
        customers (query: "${findArr.length > 0 ? findArr.join(" OR ") : ""}", first: 1) {
          nodes {
            id,
            email,
            companyContactProfiles {
              company {
                id
                name
                locations (first: 1) {
                  nodes {
                    id
                    name
                  }
                }
              }
            }
            firstName,
            lastName,
            defaultAddress {
              id,
              address1,
              address2,
              city,
              country,
              countryCodeV2,
              province,
              provinceCode,
              zip,
            },
            metafields (first: 100) {
              nodes {
                id,
                key
                value
              }
            }
          }
        }
      }`;
      const data = await sendGraphQL(q);
      const customer = data?.customers?.nodes?.[0] || null;
      return customer;
    };

    const beginOrderLineEdit = async (id) => {
      const q = `mutation beginEdit{
       orderEditBegin(id: "${id}"){
          calculatedOrder{
            id
            lineItems (first: 250) {
              nodes {
                id
                sku
                quantity
              }
            }
          }
        }
      }
      `;
      const data = await sendGraphQL(q);
      const calculatedId = data?.orderEditBegin?.calculatedOrder?.id;
      const calculatedExciseLineId =
        data?.orderEditBegin?.calculatedOrder?.lineItems?.nodes?.find(
          (n) => n.quantity > 0 && (n.sku == "es-excise-tax" || n.sku == null),
        )?.id || null;
      if (!calculatedId) {
        throw createError({
          name: "OrderBeginEditFailed",
          message: "Failed to start order edit.",
        });
      }

      return { calculatedId, calculatedExciseLineId };
    };

    const addVariantToOrder = async (calculatedId, variantId, quantity) => {
      const q = `mutation addVariantToOrder{
        orderEditAddVariant(id: "${calculatedId}", variantId: "${variantId}", quantity: ${quantity}){
          calculatedOrder {
            id
          }
          userErrors {
            field
            message
          }
        }
      }
      `;
      const data = await sendGraphQL(q);
      if (data?.userErrors?.length > 0) {
        throw createError({
          name: "AddItemFailed",
          message: "Failed to add variant to order.",
        });
      }
    };

    const addCustomItemToOrder = async (
      calculatedId,
      title,
      usdPrice,
      quantity = 1,
      taxable = false,
      requiresShipping = false,
    ) => {
      const q = `mutation addCustomItem {
        orderEditAddCustomItem(
          id: "${calculatedId}"
          price: {amount: ${usdPrice}, currencyCode: USD}
          quantity: ${quantity}
          taxable: ${taxable}
          title: "${title}"
          requiresShipping: ${requiresShipping}
        ) {
          calculatedOrder {
            id
          }
          userErrors {
            field
            message
          }
        }
      }
      `;
      const data = await sendGraphQL(q);
      if (data?.userErrors?.length > 0) {
        throw createError({
          name: "AddCustomItemFailed",
          message: "Failed to add custom item to order.",
        });
      }
    };

    const orderEditSetQuantity = async (calculatedId, lineItemId, quantity) => {
      console.log("EDIT SET", calculatedId, lineItemId, quantity);
      const q = `mutation changeLineItemQuantity {
        orderEditSetQuantity(id: "${calculatedId}", lineItemId: "${lineItemId}", quantity: ${quantity}) {
          calculatedOrder {
            id
          }
          userErrors {
            field
            message
          }
        }
      }
      `;
      const data = await sendGraphQL(q);
      if (data?.userErrors?.length > 0) {
        throw createError({
          name: "SetQuantityFailed",
          message: "Failed to change quantity of a line.",
        });
      }
    };

    const commitOrderEdit = async (calculatedId) => {
      const q = `mutation commitEdit {
        orderEditCommit(id: "${calculatedId}", notifyCustomer: false, staffNote: "Avalara Tax amount was updated, adjusted the tax item quantity.") {
          order {
            id
          }
          userErrors {
            field
            message
          }
        }
      }
      `;
      const data = await sendGraphQL(q);
      if (data?.userErrors?.length > 0) {
        throw createError({
          name: "CommitOrderEditFailed",
          message: "Failed to Save modified Order",
        });
      }
    };

    const getExciseItem = async () => {
      const q = `{
        products(query: "sku:es-excise-tax", first: 1) {
          nodes {
            id,
            title
            variants (first:1) {
              nodes {
                id
                price
                sku
              }
            }
          }
        }
      }`;
      const data = await sendGraphQL(q);
      const item = data?.products?.nodes?.[0]?.variants?.nodes?.[0];
      if (!item) {
        throw createError({
          name: "FetchExciseItemFailed",
          message: "Failed to Fetch Excise Item",
        });
      }

      return item;
    };

    const webhookSubscriptionCreate = async (input) => {
      const q = `
      mutation webhookSubscriptionCreate($topic: WebhookSubscriptionTopic!, $webhookSubscription: WebhookSubscriptionInput!) {
        webhookSubscriptionCreate(topic: $topic, webhookSubscription: $webhookSubscription) {
          webhookSubscription {
            id
            topic
            format
            endpoint {
              __typename
              ... on WebhookHttpEndpoint {
                callbackUrl
              }
            }
          }
        }
      }`;

      const data = await sendGraphQL(q, input);
      return data;
    };

    const getReturnById = async (id) => {
      const q = `{
        return (id: "${id}") {
          name,
          returnShippingFees {
            amountSet {
              shopMoney {
                amount
              }
            }
          }
          returnLineItems (first: 250) {
            nodes {
              ... on ReturnLineItem {
              	id
              	quantity
                withCodeDiscountedTotalPriceSet {
                  shopMoney {
                    amount
                  }
                }
                fulfillmentLineItem {
                  lineItem {
                    id
                    sku
                  }
                }
              }
            }
          }
          order {
            id
            name
            createdAt
            customer {
              id
              firstName
              lastName
              email
              phone
              metafields (first: 50) {
                nodes {
                  id
                  key
                  value
                  jsonValue
                }
              }
            }
            totalShippingPriceSet {
              shopMoney {
                amount
              }
            }
            shippingAddress {
              address1
              city
              country
              countryCodeV2
              province
              provinceCode
              zip
            }
            metafield (namespace:"avatax_excise", key:"${constants.Config.Metafield.Keys.TransactionLogs}") {
              id
              key
              value
              jsonValue
            }
            lineItems (first: 250) {
              nodes {
                id
                sku
                discountedUnitPriceAfterAllDiscountsSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
                quantity
                currentQuantity
                refundableQuantity
                discountAllocations {
                  allocatedAmountSet {
                    shopMoney {
                      amount
                      currencyCode
                    }
                  }
                }
                product {
                  id
                  metafields (namespace:"${constants.Config.Avalara.NAMESPACE}", first: 50) {
                    nodes {
                      id
                      key
                      value
                      jsonValue
                    }
                  }
                }
                variant {
                  id
                  sku
                  price
                  inventoryItem {
                    unitCost {
                      amount
                    }
                  }
                  metafields (namespace:"${constants.Config.Avalara.NAMESPACE}", first: 50) {
                    nodes {
                      id
                      key
                      value
                      jsonValue
                    }
                  }
                }
              }
            }
          }
        }
      }`;
      const data = await sendGraphQL(q);
      if (!data.return) {
        throw createError({
          name: "ReturnNotFound",
          code: 404,
          message: "Failed to load return.",
        });
      }
      return data;
    };

    const createRefund = async (input) => {
      const q = `mutation M($input: RefundInput!) {
        refundCreate(input: $input) {
          userErrors {
            field
            message
          }
          refund {
            id
            note
            totalRefundedSet {
              presentmentMoney {
                amount
              }
            }
          }
        }
      }`;
      const data = await sendGraphQL(q, input);
      const refundId = data.refundCreate?.refund?.id || null;
      if (!refundId) {
        throw createError({
          name: "FailedCreateRefund",
          code: 404,
          message: "Failed to create refund.",
        });
      }

      return refundId;
    };

    const updateOrder = async (input) => {
      const q = `
      mutation updateOrder ($input: OrderInput!) {
        orderUpdate (input: $input) {
          order {
            id
          }
          userErrors {
            field
            message
          }
        }
      }`;

      const data = await sendGraphQL(q, input);
      if (data?.orderUpdate?.userErrors?.length > 0) {
        console.log(JSON.stringify(data.orderUpdate.userErrors));
        throw createError({
          name: "UpdateOrderFailed",
          message: "Failed to Update Order",
        });
      }
      return data;
    };

    const getFulfillmentOrder = async (id) => {
      const q = `
      {
        order (id:"${id}") {
          fulfillmentOrders (first: 250) {
            nodes {
              id
              status
              lineItems (first: 250) {
                nodes {
                  id
                  sku
                  remainingQuantity
                }
              }
            }
          }
        }
      }`;

      const data = await sendGraphQL(q);
      const openFulfillments =
        data.order?.fulfillmentOrders?.nodes.filter(
          (n) => n.status == "OPEN",
        ) || [];
      const exciseFulfillmentOrder = openFulfillments.find((fo) =>
        fo.lineItems?.nodes.some((li) => li.sku == "es-excise-tax"),
      );
      if (!exciseFulfillmentOrder) return null;

      const item = exciseFulfillmentOrder.lineItems?.nodes.find(
        (li) => li.sku == "es-excise-tax",
      );
      if (!item) return null;

      const itemData = {
        fulfillmentOrderId: exciseFulfillmentOrder.id,
        fulfillmentOrderLineItemId: item.id,
        quantity: item.remainingQuantity,
      };

      return itemData;
    };

    const fulfillmentCreate = async (input) => {
      const q = `
      mutation createFulfillment($input: FulfillmentInput!) {
        fulfillmentCreate(fulfillment: $input, message: "") {
          fulfillment {
            id
          }
          userErrors {
            field
            message
          }
        }
      }`;

      const data = await sendGraphQL(q, input);
      if (data?.fulfillmentCreate?.userErrors?.length > 0) {
        console.log(JSON.stringify(data.fulfillmentCreate.userErrors));
        throw createError({
          name: "ExciseFulfillmentFailed",
          message: "Failed to fulfill excise tax item",
        });
      }
      return data;
    };

    const getVariantsMeta = async (variables) => {
      const { limit, cursor, mode, query } = variables;
      const afterString = cursor ? `"${cursor}"` : "null";
      const filters =
        mode == "prev"
          ? `last: ${limit}, before: "${cursor}"`
          : `first: ${limit}, after: ${afterString}`;

      const q = `{
        productVariants (${filters}, reverse: true, query: "${query}") {
          nodes {
            id
            metafields (first: 50) {
              nodes {
                id
                namespace
                key
                value
                jsonValue
              }
            }
          }
          pageInfo {
            hasNextPage,
            hasPreviousPage,
            endCursor,
            startCursor,
          }
        }
      }`;

      const data = await sendGraphQL(q);
      return data;
    };

    const getProductsMeta = async (variables) => {
      const { limit, cursor, mode, query } = variables;
      const afterString = cursor ? `"${cursor}"` : "null";
      const filters =
        mode == "prev"
          ? `last: ${limit}, before: "${cursor}"`
          : `first: ${limit}, after: ${afterString}`;

      const q = `{
        products (${filters}, reverse: true, query: "${query || ""}") {
          nodes {
            id
            metafields (first: 50) {
              nodes {
                id
                namespace
                key
                value
                jsonValue
              }
            }
          }
          pageInfo {
            hasNextPage,
            hasPreviousPage,
            endCursor,
            startCursor,
          }
        }
      }`;

      const data = await sendGraphQL(q);
      return data;
    };

    const getCustomersMeta = async (variables) => {
      const { limit, cursor, mode, query } = variables;
      const afterString = cursor ? `"${cursor}"` : "null";
      const filters =
        mode == "prev"
          ? `last: ${limit}, before: "${cursor}"`
          : `first: ${limit}, after: ${afterString}`;

      const q = `{
        customers (${filters}, reverse: true, query: "${query}") {
          nodes {
            id
            metafields (first: 50) {
              nodes {
                id
                namespace
                key
                value
                jsonValue
              }
            }
          }
          pageInfo {
            hasNextPage,
            hasPreviousPage,
            endCursor,
            startCursor,
          }
        }
      }`;

      const data = await sendGraphQL(q);
      return data;
    };

    const metaSet = async (input) => {
      const q = `#graphql
        mutation MetafieldsSet($input: [MetafieldsSetInput!]!) {
          metafieldsSet(metafields: $input) {
            metafields {
              id
            }
            userErrors {
              field
              message
              code
            }
          }
        }`;

      const data = await sendGraphQL(q, input);
      return data;
    };

    return {
      getProductVariants,
      getCustomer,
      beginOrderLineEdit,
      addVariantToOrder,
      addCustomItemToOrder,
      orderEditSetQuantity,
      commitOrderEdit,
      getExciseItem,
      webhookSubscriptionCreate,
      getReturnById,
      createRefund,
      getOrder,
      getDraftOrder,
      updateOrder,
      updateDraftOrder,
      getFulfillmentOrder,
      fulfillmentCreate,
      getVariantsMeta,
      getProductsMeta,
      getCustomersMeta,
      metaSet,
    };
  }

  return {
    init,
  };
})();
