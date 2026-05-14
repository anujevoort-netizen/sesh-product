import { useApi } from "@shopify/ui-extensions-react/checkout";
import { useEffect, useState } from "react";

export const useConfigItem = () => {
  const { query } = useApi();
  const [item, setItem] = useState(null);

  useEffect(() => {
    query(`{
      product (handle: "es-shipping-protection") {
        id
        variants (first: 1) {
          nodes {
            id
            sku
            price {
              amount
            }
          }
        }
      }
    }`)
      .then(async (d) => {
        const configItem = d.data?.product?.variants?.nodes?.[0] || null;
        if (configItem) {
          console.info("Shipment protection item loaded");
        } else {
          console.error("Failed to Load shipment protection item.");
        }
        setItem(configItem);
      })
      .catch(async (err) => {
        console.error("Failed to load config shipment protection item.", err);
        setItem(null);
      });
  }, [query]);

  return item;
};
