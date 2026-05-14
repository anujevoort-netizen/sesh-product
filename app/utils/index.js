import { washingtonCounties } from "../data";
import constants from "../common/constants.js";
import {
  createMetafieldDefinition,
  searchMetafieldDefinition,
} from "../queries/metafield.js";
import { toId } from "../common/index.js";
import {
  mut_configProductCreate,
  mut_publish,
  mut_updateVariant,
  query_ConfigProducts,
  query_getPublications,
} from "../queries/raw.js";

const transformVariants = (shopifyVariants, payloadLines) => {
  const combined = payloadLines.map((li, i) => {
    const foundVariant = shopifyVariants.find((sv) => sv.id == li.id);
    return {
      ...foundVariant,
      quantity: li.quantity,
      effectivePrice: li.effectivePrice,
    };
  });
  return combined;
};

const getFinalLineAmount = (line) => {
  const price =
    +line.discountedUnitPriceAfterAllDiscountsSet?.shopMoney?.amount ?? 0;
  return +(price * line.currentQuantity).toFixed(2);
};

const getFinalRefundLineAmount = (line) => {
  const price =
    +line.lineItem.discountedUnitPriceAfterAllDiscountsSet?.shopMoney?.amount ??
    0;
  return -+(price * line.quantity).toFixed(2);
};

const getCountyForATE = (shop, address, taxLines = []) => {
  switch (shop) {
    case "vaperistadev.myshopify.com":
    case "vaperista.myshopify.com": {
      if (address?.provinceCode != "WA") {
        return address?.provinceCode || "-";
      }

      const foundWashingtonCounty = washingtonCounties.find((c) =>
        taxLines.some((tl) => tl.title.includes(c.county)),
      );
      return foundWashingtonCounty?.county || "";
    }
    default:
      return "";
  }
};

const deriveStatusProp = (status) => {
  status = status.toLowerCase();
  return status == "authorized"
    ? "new"
    : status == "pending"
      ? "warning"
      : status == "paid"
        ? "success"
        : status == "partially_paid"
          ? "attention"
          : "info";
};

const deriveProgressProp = (status) => {
  status = status.toLowerCase();
  return status == "authorized"
    ? "incomplete"
    : status == "pending"
      ? "incomplete"
      : status == "paid"
        ? "complete"
        : status == "partially_paid"
          ? "partiallyComplete"
          : undefined;
};

const checkAndRegisterMetafield = async (admin, config) => {
  const { ownerType, namespace, key, name, type, validations } = config;

  const foundMetafields = await admin
    .graphql(
      searchMetafieldDefinition({
        ownerType,
        namespace,
        key,
      }),
    )
    .then((r) => r.json());

  const metafieldExists =
    foundMetafields.data?.metafieldDefinitions?.edges?.length > 0;

  if (metafieldExists) {
    console.log(constants.Messages.Metafield.exists(key, ownerType));
  } else {
    const resp = await admin.graphql(createMetafieldDefinition, {
      variables: {
        definition: {
          key,
          name,
          namespace,
          ownerType,
          type,
          validations,
          pin: true,
          access: {
            admin: "PUBLIC_READ_WRITE",
          },
        },
      },
    });
    const data = await resp.json();
    console.log(
      JSON.stringify(data.data?.metafieldDefinitionCreate?.userErrors),
    );
    console.log(constants.Messages.Metafield.success(name));
  }
};

const wasExciseItemChanged = (changedItems, orderItems) => {
  const matchingOrderLines = orderItems.filter((li) => {
    const id = toId(li.id);
    const found = changedItems?.find((a) => a.id == id);
    return found?.delta > 0;
  });
  return matchingOrderLines.some(
    (li) => li.sku == constants.Item.Excise || li.sku == null,
  );
};

const getLinePrice_REST = (line_item) => {
  const discountSum = (line_item?.discount_allocations || []).reduce(
    (prev, curr) => {
      return (prev += +curr.amount);
    },
    0,
  );
  const unitDiscount = +(discountSum / line_item.quantity).toFixed(2);
  const unitPrice = +line_item.price;
  return +(unitPrice - unitDiscount).toFixed(2);
};

const getCustomerCodeHelp = (usageMode) => {
  switch (usageMode) {
    case "ALL":
      return "Unique Customer ID will serve as a `Buyer` for all customers";
    case "WHOLESALE":
      return "Unique Customer ID will serve as a `Buyer` for Wholesale customers only.";
    case "":
    default:
      return "Default Buyer ID will be used as a `Buyer`.";
  }
};

const prettyPrintGraphQL = (r) => {
  if (r.status == "fulfilled") {
    console.log(JSON.stringify(r.value?.data, null, 2));
  } else if (r.status == "rejected") {
    console.log(JSON.stringify(r.reason, null, 2));
  }
};

const addConfigProductsAndPublish = async (admin) => {
  let success = false;
  let configProducts = [
    {
      sku: constants.Item.Excise,
      title: "Excise Tax",
      price: 0.01,
      tags: ["ES_AVALARA_APP"],
      status: "ACTIVE",
      pid: "",
      vid: "",
    },
    {
      sku: constants.Item.Freight,
      title: "Freight Item",
      price: 0.01,
      tags: ["ES_AVALARA_APP"],
      status: "ACTIVE",
      pid: "",
      vid: "",
    },
  ];

  /**
   * Check if config items exists.
   */
  let response = await admin
    .graphql(query_ConfigProducts)
    .then((r) => r.json());
  prettyPrintGraphQL(response);

  const hasConfigItems = response?.data?.products?.nodes?.length > 0;
  if (hasConfigItems) {
    console.log("Config products exists");
    return;
  }

  /**
   * Create 2 config items
   */
  let promises = configProducts.map((cp) => {
    return admin
      .graphql(mut_configProductCreate, {
        variables: {
          synchronous: true,
          productSet: {
            tags: cp.tags,
            status: cp.status,
            title: cp.title,
            handle: cp.sku,
          },
        },
      })
      .then((r) => r.json());
  });

  let response1 = await Promise.allSettled(promises);
  response1.forEach(prettyPrintGraphQL);

  configProducts = configProducts.map((cp) => {
    const matchingResult = response1.find(
      (r) =>
        r.status == "fulfilled" &&
        r.value?.data?.productSet?.product?.handle == cp.sku,
    );
    const pid = matchingResult.value.data?.productSet?.product?.id || "";
    const vid =
      matchingResult.value.data?.productSet?.product?.variants?.nodes?.[0]
        ?.id || "";
    return { ...cp, vid, pid };
  });

  success = configProducts.every((cp) => cp.pid != "" && cp.vid != "");
  if (!success) {
    console.log("Failed to create Products");
    return;
  }
  console.log("Products Created");

  /**
   * Update sku, price for newly created product items above.
   */
  promises = configProducts.map((cp) => {
    return admin
      .graphql(mut_updateVariant, {
        variables: {
          productId: cp.pid,
          variants: [
            {
              id: cp.vid,
              price: cp.price,
              inventoryItem: {
                sku: cp.sku,
              },
            },
          ],
        },
      })
      .then((r) => r.json());
  });

  response1 = await Promise.allSettled(promises);
  response1.forEach(prettyPrintGraphQL);
  success = response1.every(
    (r) =>
      r.status == "fulfilled" &&
      r.value?.data?.productVariantsBulkUpdate?.userErrors?.length == 0,
  );
  if (!success) {
    console.log("Failed to update variants");
    return;
  }
  console.log("Product Variants Updated.");

  /**
   * Get all publications
   */
  response = await admin.graphql(query_getPublications).then((r) => r.json());
  prettyPrintGraphQL(response);

  const publicationId = response?.data?.publications?.nodes?.[0]?.id;
  if (!publicationId) {
    console.log("Failed to get publication info");
    return;
  }
  console.log("Publication Id: ", publicationId);

  /**
   * Publish products to channels
   */
  promises = configProducts.map((ci) => {
    return admin
      .graphql(mut_publish, {
        variables: {
          id: ci.pid,
          input: {
            publicationId,
          },
        },
      })
      .then((r) => r.json());
  });
  response1 = await Promise.allSettled(promises);
  response1.forEach(prettyPrintGraphQL);

  success = response1.every(
    (r) =>
      r.status == "fulfilled" &&
      r.value?.data?.publishablePublish?.userErrors?.length == 0,
  );
  if (!success) {
    console.log("Failed to publish products");
    return;
  }
  console.log("Config Products Published");
};

const getUpdatedMetafield = (order, response) => {
  if (!order.metafield?.jsonValue) return null;

  const newValue = {
    kind: "invoice",
    transId: response?.TranId || null,
    userTransId: response?.UserTranId || null,
    avalaraErrors: response?.TransactionErrors || [],
    totalTax: response?.TotalTaxAmount ?? 0,
  };

  return {
    id: order.id,
    metafields: [
      {
        id: order.metafield.id,
        value: JSON.stringify(newValue),
      },
    ],
  };
};

const setPurchasingEntityToCustomer = (order) => {
  if (!order || !order.customer) return;

  const firstProfile = order.customer.companyContactProfiles?.[0]?.company;
  if (!firstProfile) return;

  const location = firstProfile.locations?.nodes?.[0];

  if (order.purchasingEntity?.company) {
    order.customer.purchasingEntity = order.purchasingEntity;
  } else if (firstProfile) {
    order.customer.purchasingEntity = {
      company: {
        id: firstProfile.id,
        name: firstProfile.name,
        externalId: firstProfile.externalId,
      },
      location,
    };
  }
};

export {
  deriveProgressProp,
  deriveStatusProp,
  transformVariants,
  getCountyForATE,
  checkAndRegisterMetafield,
  wasExciseItemChanged,
  getLinePrice_REST,
  getCustomerCodeHelp,
  getFinalLineAmount,
  getFinalRefundLineAmount,
  addConfigProductsAndPublish,
  getUpdatedMetafield,
  setPurchasingEntityToCustomer,
};
