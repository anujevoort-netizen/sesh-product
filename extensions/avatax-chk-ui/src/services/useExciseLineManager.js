import { useApplyCartLinesChange } from "@shopify/ui-extensions-react/checkout";

export const useExciseLineManager = () => {
  const changeLine = useApplyCartLinesChange();

  const handleLine = async (cartLine, exciseItem, taxAmount) => {
    const attributes = [
      {
        key: "Tax",
        value: taxAmount + "",
      },
      {
        key: "Note",
        value: "Click on info button to get the tax break-down.",
      },
    ];

    if (cartLine && taxAmount > 0) {
      return await changeLine({
        type: "updateCartLine",
        id: cartLine.id,
        quantity: 1,
        attributes,
      });
    } else if (!cartLine && taxAmount > 0) {
      return await changeLine({
        type: "addCartLine",
        merchandiseId: exciseItem.id,
        quantity: 1,
        attributes,
      });
    } else if (cartLine && taxAmount == 0) {
      return await changeLine({
        type: "removeCartLine",
        id: cartLine.id,
        quantity: 1,
      });
    } else {
      console.log("No scenario found to manage cart line");
      return Promise.resolve(null);
    }
  };

  return handleLine;
};
