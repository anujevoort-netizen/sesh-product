import { useDeliveryGroups } from "@shopify/ui-extensions-react/checkout";
import { useMemo } from "react";

export const useSelectedShippingMethod = () => {
  const deliveryGroups = useDeliveryGroups();
  const shippingMethod = useMemo(() => {
    const selected = deliveryGroups?.[0]?.selectedDeliveryOption;
    if (!selected) return undefined;
    return deliveryGroups?.[0]?.deliveryOptions?.find(
      (d) => d.handle == selected.handle,
    );
  }, [deliveryGroups]);

  return shippingMethod;
};
