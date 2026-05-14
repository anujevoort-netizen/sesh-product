import {
  reactExtension,
  Banner,
  useApi,
  useInstructions,
  useCartLines,
  useCheckoutToken,
  useEmail,
  useExtensionCapability,
  useBuyerJourneyIntercept,
  useDiscountCodes,
} from "@shopify/ui-extensions-react/checkout";
import { useEffect, useState } from "react";
import CheckoutDetails from "./CheckoutDetails.jsx";
import {
  getConfigItems,
  getESAvalaraBaseUrl,
  getFreight,
  getTaxBreakdown,
  isCompleteAddress,
} from "./services/index.js";
import { useConfigItems } from "./services/useConfigItems.js";
import { useExciseLineManager } from "./services/useExciseLineManager.js";
import { useTransactionLogs } from "./services/useTransactionLogs.js";
import { useSelectedShippingMethod } from "./services/useSelectedShippingMethod.js";

let cache;

const actualProductLines = (li) =>
  li.merchandise.sku != "es-excise-tax" &&
  li.merchandise.sku != "es-shipping-protection" &&
  li.cost.totalAmount.amount > 0 &&
  !li.merchandise?.sku?.startsWith("ROUTEINS");

export default reactExtension(
  "purchase.checkout.cart-line-list.render-after",
  () => <Extension />,
);

function Extension() {
  const { shop, shippingAddress, extension } = useApi();
  const instructions = useInstructions();
  const lines = useCartLines();
  const items = useConfigItems();
  const handleLine = useExciseLineManager();
  const token = useCheckoutToken();
  const email = useEmail();
  const appliedCodes = useDiscountCodes();
  const updateLog = useTransactionLogs();
  const shippingMethod = useSelectedShippingMethod();
  const [isLoading, setLoading] = useState(false);
  const [taxes, setTaxes] = useState([]);

  useExtensionCapability("block_progress");

  useBuyerJourneyIntercept(({ canBlockProgress }) => {
    if (canBlockProgress && isLoading) {
      return {
        behavior: "block",
        reason: "Processing ",
        errors: [{ message: "Please wait while we calculate Taxes ..." }],
      };
    }
    return {
      behavior: "allow",
      perform: () => {},
    };
  });

  useEffect(() => {
    const isDataMissing =
      !email || !shippingMethod || !isCompleteAddress(shippingAddress.current);
    if (isDataMissing) {
      console.log("Data missing return");
      return;
    }

    const controller = new AbortController();

    (async () => {
      const { exciseItem, freightItem } = getConfigItems(items);
      if (!exciseItem || !freightItem) {
        console.log("item not loaded return");
        return;
      }

      const fright = getFreight(shop.myshopifyDomain, shippingMethod);
      const currentStr = JSON.stringify({
        ...shippingAddress.current,
        fright,
        email,
        codes: appliedCodes,
        items: lines.filter(actualProductLines).map((li) => li.merchandise.sku),
      });

      if (currentStr == cache) {
        console.log("cache same return");
        return;
      }

      const payload = {
        email,
        token,
        shippingAddress: { ...shippingAddress.current },
        frightItem: {
          amount: fright,
          sku: freightItem.sku,
          quantity: 1,
        },
        products: lines.filter(actualProductLines).map((li) => {
          const effectivePrice = +(
            li.cost?.totalAmount?.amount / li.quantity
          ).toFixed(2);
          return {
            id: li.merchandise.id,
            quantity: li.quantity,
            effectivePrice,
          };
        }),
      };

      setLoading(true);

      const baseUrl = getESAvalaraBaseUrl(
        shop.myshopifyDomain,
        extension.scriptUrl,
      );

      const res = await fetch(`${baseUrl}/api/taxes/excise`, {
        body: JSON.stringify(payload),
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shop-Name": shop.myshopifyDomain,
        },
        signal: controller.signal,
      }).then((r) => r.json());

      cache = currentStr;

      try {
        await updateLog({
          kind: "quote",
          transId: res?.taxResult?.TranId || null,
          userTransId: res?.taxResult?.UserTranId || token,
          avalaraErrors: res?.taxResult?.TransactionErrors || [
            { ErrorLevelInd: "Critical", ErrorMessage: "Something went wrong" },
          ],
          totalTax: res?.taxResult?.TotalTaxAmount ?? 0,
        });

        const { taxes } = getTaxBreakdown(res, lines, exciseItem);
        const cartLine = lines.find((li) => li.merchandise.id == exciseItem.id);

        await handleLine(cartLine, exciseItem, taxes.total);

        setLoading(false);
        setTaxes(taxes);
      } catch (err) {
        console.error(err);
        if (err.name === "AbortError") return;
        setLoading(false);
        setTaxes([]);
      }
    })();

    return () => {
      controller.abort("Unmount Or Dep. Changed");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    email,
    shop?.myshopifyDomain,
    token,
    items.length,
    shippingAddress.current?.zip,
    shippingAddress.current?.city,
    shippingAddress.current?.provinceCode,
    shippingAddress.current?.countryCode,
    shippingMethod?.handle,
    lines,
    appliedCodes?.length,
  ]);

  if (!instructions.attributes.canUpdateAttributes) {
    return (
      <Banner title="test-api-chk-ext" status="warning">
        Extension can't update checkout attributes. Please contact support.
      </Banner>
    );
  }

  return <CheckoutDetails loading={isLoading} taxes={taxes} />;
}
