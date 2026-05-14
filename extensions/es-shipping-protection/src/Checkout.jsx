import {
  reactExtension,
  Banner,
  Text,
  useInstructions,
  useTranslate,
  Image,
  TextBlock,
  Switch,
  View,
  InlineLayout,
  InlineSpacer,
  useApplyCartLinesChange,
  useCartLines,
} from "@shopify/ui-extensions-react/checkout";
import { useEffect, useMemo, useState } from "react";
import { useConfigItem } from "./services/useConfigItem";

// 1. Choose an extension target
export default reactExtension("purchase.checkout.block.render", () => (
  <Extension />
));

function Extension() {
  const translate = useTranslate();
  const instructions = useInstructions();
  const changeLine = useApplyCartLinesChange();
  const [isProtectionEnabled, setIsProtectionEnabled] = useState(true);
  const cartLines = useCartLines();
  const item = useConfigItem();

  const shippingProtectionLine = useMemo(() => {
    return (
      cartLines.find((l) => l.merchandise?.sku == "es-shipping-protection") ||
      null
    );
  }, [cartLines]);

  useEffect(() => {
    if (isProtectionEnabled && !shippingProtectionLine && item) {
      changeLine({
        type: "addCartLine",
        merchandiseId: item.id,
        quantity: 1,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);

  if (!instructions.attributes.canUpdateAttributes) {
    return (
      <Banner title="es-shipping-protection" status="warning">
        {translate("attributeChangesAreNotSupported")}
      </Banner>
    );
  }

  const handleChange = async (selected) => {
    if (selected && item) {
      await changeLine({
        type: "addCartLine",
        merchandiseId: item.id,
        quantity: 1,
      });
    } else if (shippingProtectionLine) {
      await changeLine({
        type: "removeCartLine",
        id: shippingProtectionLine.id,
        quantity: shippingProtectionLine.quantity,
      });
    }
    setIsProtectionEnabled(selected);
  };

  return (
    <InlineLayout blockAlignment="center" columns={["20%", "fill"]}>
      <View inlineAlignment="center">
        <Image source="https://inkcept.com/cdn/shop/files/Untitleddesign_76.png?v=1714132507&width=60" />
      </View>
      <View>
        <InlineLayout columns={["60%", "fill", "10%"]}>
          <Text emphasis="bold">ES Shipping Protection</Text>
          <InlineSpacer />
          <Switch checked={isProtectionEnabled} onChange={handleChange} />
        </InlineLayout>
        <TextBlock appearance="subdued" size="small">
          Just at <Text emphasis="bold">$1.95</Text> to guard against damage,
          loss & theft.
        </TextBlock>
        <TextBlock appearance="subdued" size="small">
          Enjoy peace of mind with our Delivery Guarantee, protecting you in
          case your delivery is damaged, stolen, or lost during transit.
        </TextBlock>
      </View>
    </InlineLayout>
  );
}
