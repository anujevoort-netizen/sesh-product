// @ts-check

/**
 * @typedef {import("../generated/api").RunInput} RunInput
 * @typedef {import("../generated/api").FunctionRunResult} FunctionRunResult
 */

/**
 * @type {FunctionRunResult}
 */
const NO_CHANGES = {
  operations: [],
};

/**
 * @param {RunInput} input
 * @returns {FunctionRunResult}
 */
export function run(input) {
  console.log("Cart Transform Ran");
  console.log(JSON.stringify(input, null, 2));
  const addedExciseLine = input.cart.lines.find(
    (l) =>
      l.merchandise?.__typename == "ProductVariant" &&
      l.merchandise.sku == "es-excise-tax",
  );

  if (!addedExciseLine) {
    console.log("No Excise Item Detected");
    return NO_CHANGES;
  }

  const taxValue = +(addedExciseLine.attribute?.value ?? 0);
  if (taxValue <= 0) {
    console.log("Line was added with <=0 Tax value");
    return NO_CHANGES;
  }

  const adjustedOp = {
    operations: [
      {
        update: {
          cartLineId: addedExciseLine.id,
          price: {
            adjustment: {
              fixedPricePerUnit: {
                amount: taxValue.toFixed(2),
              },
            },
          },
        },
      },
    ],
  };

  return adjustedOp;
}
