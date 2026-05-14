import { useApi } from "@shopify/ui-extensions-react/checkout";
import { useEffect, useState } from "react";

export const useConfigItems = () => {
  const { query } = useApi();
  const [items, setItems] = useState([]);

  useEffect(() => {
    query(`{
        products(first:2, query:"tag:ES_AVALARA_APP") {
          nodes {
            variants(first: 1) {
              nodes {
                id
                sku
                price {
                  amount
                }
              }
            }
          }
        }
      }`)
      .then(async (d) => {
        const configItems =
          d.data?.products?.nodes?.map((n) => {
            return n.variants?.nodes?.[0];
          }) || [];
        if (configItems.length > 0) {
          console.info("config items", configItems);
        } else {
          console.error(
            "Failed to Load config Items, Please verify access scopes / product configuration.",
          );
        }
        setItems(configItems);
      })
      .catch(async (err) => {
        console.error("Failed to load config items.", err);
        setItems([]);
      });
  }, [query]);

  return items;
};
