import { toId } from "../common";
import constants from "../common/constants";

export const DataMapper = (function () {
  function init(shop) {
    if (!shop) throw new Error("Missing Shop argument");

    const getAlternateUnitPrice = (line) => {
      switch (shop) {
        case "vaperistadev.myshopify.com":
        case "vaperista.myshopify.com":
        case "new-install-test-store.myshopify.com":
        case "glyciphon-evoort.myshopify.com":
        case "evoort.myshopify.com":
          return (
            +(line.variant?.inventoryItem || line.inventoryItem)?.unitCost
              ?.amount || 0
          );
        default: {
          const v_alternateUnitPrice = (
            line.variant || line
          )?.metafields?.nodes?.find(
            (m) => m.key == constants.Config.Metafield.Keys.AlternateUnitPrice,
          )?.value;
          const p_alternateUnitPrice = line.product?.metafields?.nodes?.find(
            (m) => m.key == constants.Config.Metafield.Keys.AlternateUnitPrice,
          )?.value;
          return +v_alternateUnitPrice || +p_alternateUnitPrice || 0;
        }
      }
    };

    const getManufacturerPrice = (line) => {
      switch (shop) {
        case "glyciphon-evoort.myshopify.com":
        case "avalarataxsesh.myshopify.com":
        case "avalarawholesaletax.myshopify.com":
        case "seshusa.myshopify.com": 
	case "seshb2bus.myshopify.com": {
          const p_manufacturerPrice = line.product?.metafields?.nodes?.find(
            (m) => m.key == constants.Config.Metafield.Keys.ManufacturerPrice,
          )?.value;
          return p_manufacturerPrice;
        }
        default: {
          return undefined;
        }
      }
    };

    const getProductCode = (line) => {
      const useVariantId = !!constants.Config.storesUsingVariantMap.find(
        (s) => s == shop,
      );

      return useVariantId ? toId(line.variant?.id || line.id) : line.sku;
    };

    const isWholesaleCustomer = (customer) => {
      const type = customer?.metafields?.nodes?.find(
        (m) => m.key == constants.Config.Metafield.Keys.CustomerType,
      )?.value;

      return type === "WHOLESALE";
    };

    const getBuyerId = (customer) => {
      if (!customer) return null;
      console.log(
        "PURCHASING ENTITY",
        JSON.stringify(customer.purchasingEntity, null, 2),
      );

      switch (shop) {
        case "mi-pod-avalara-testing.myshopify.com":
        case "vaping-usa.myshopify.com":
        case "smoking-vapor-consumer.myshopify.com":
        case "mi-one-com.myshopify.com":
        case "mipodwholesale-avalara.myshopify.com":
          return customer?.metafields?.nodes?.find(
            (m) => m.key == constants.Config.Metafield.Keys.CustomerNo,
          )?.value;
        case "bad-distro-sandbox.myshopify.com":
        case "bad-distro.myshopify.com":
        case "glyciphon-evoort.myshopify.com":
        case "avalarataxsesh.myshopify.com":
        case "avalarawholesaletax.myshopify.com":
        case "seshusa.myshopify.com":
	case "seshb2bus.myshopify.com":
          return toId(
            customer.purchasingEntity?.company?.id ||
              customer.purchasingEntity?.location?.id ||
              customer.customer?.id ||
              customer.id,
          );
      }
    };

    const getCustomerId = (customer) => {
      if (!customer) return null;
      return toId(customer.id);
    };

    const getOrderNumber = (name) => {
      return name.replace(/#/g, "");
    };

    const isFreightAllowed = () => {
      switch (shop) {
        case "glyciphon-evoort.myshopify.com":
        case "mipodwholesale-avalara.myshopify.com":
          return true;
        default:
          return false;
      }
    };

    return {
      getAlternateUnitPrice,
      getProductCode,
      getOrderNumber,
      getManufacturerPrice,
      getBuyerId,
      getCustomerId,
      isWholesaleCustomer,
      isFreightAllowed,
    };
  }

  return {
    init,
  };
})();
