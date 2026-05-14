import { useApplyMetafieldsChange } from "@shopify/ui-extensions-react/checkout";

export const useTransactionLogs = () => {
  const changeMetafield = useApplyMetafieldsChange();

  const updateMetafield = async (data) => {
    return await changeMetafield({
      type: "updateMetafield",
      valueType: "json_string",
      key: "transaction_logs",
      namespace: "avatax_excise",
      value: JSON.stringify(data),
    });
  };

  return updateMetafield;
};
