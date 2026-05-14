import constants from "../constants";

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

export const isCompleteAddress = (address) => {
  return (
    address?.address1 && address.provinceCode && address.zip && address.city
  );
};

export const getConfigItems = (items) => {
  const exciseItem = items?.find((i) => i.sku == constants.Item.Excise) || null;
  const freightItem =
    items?.find((i) => i.sku == constants.Item.Freight) || null;
  return { exciseItem, freightItem };
};

export const getESAvalaraBaseUrl = (shop, scriptUrl) => {
  switch (shop) {
    case "mipodwholesale-avalara.myshopify.com":
      return "https://avalara-taxes-mipodb2b-stg.evoortsolutions.com";
    case "mi-pod-avalara-testing.myshopify.com":
      return "https://avalara-taxes-mipod-stg.evoortsolutions.com";
    case "zippix-toothpicks-api-testing-sandbox.myshopify.com":
      return "https://avalara-taxes-zippix-stg.evoortsolutions.com";
    case "seshusa.myshopify.com":
    case "seshb2bus.myshopify.com":
      return "https://avalara-taxes-seshproducts-prd.evoortsolutions.com";
    case "glyciphon-evoort.myshopify.com":
      return new URL(scriptUrl).origin;
    default:
      throw new Error("Unable to get Base URL for ES-UIX-Avalara Tax");
  }
};

export const getFreight = (shop, shippingMethod) => {
  switch (shop) {
    case "glyciphon-evoort.myshopify.com":
    case "mipodwholesale-avalara.myshopify.com":
      return shippingMethod?.cost?.amount || 0;
    default:
      return 0;
  }
};

export const getTaxBreakdown = (res, lines, exciseItem) => {
  const cartItemLines = lines.filter(
    (li) =>
      li.merchandise.id != exciseItem?.id &&
      li.merchandise.sku != "es-shipping-protection" &&
      li.cost.totalAmount.amount > 0 &&
      !li.merchandise?.sku?.startsWith("ROUTEINS"),
  );

  const grouped = groupBy(
    res?.taxResult?.TransactionTaxes || [],
    (k) => k.InvoiceLine,
  );

  const linesSummary = Object.entries(grouped).map(([key, value]) => {
    const matchingShopifyLineIndex = +key - 1;
    return {
      invoiceIndex: key,
      name:
        cartItemLines[matchingShopifyLineIndex]?.merchandise.title ||
        "Freight Item",
      appliedTaxes: value.map((v) => {
        return {
          amount: v.TaxAmount?.toFixed(2),
          rate: (v.TaxRate * 100).toFixed(2) + "%",
          description: v.RateDescription,
        };
      }),
    };
  });

  return {
    taxes: {
      total: res?.taxResult.TotalTaxAmount ?? 0,
      linesSummary,
    },
  };
};
