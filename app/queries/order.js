export const getOrders = (variables) => {
  const { limit, cursor, mode, query } = variables;

  const afterString = cursor ? `"${cursor}"` : "null";

  const filters =
    mode == "prev"
      ? `last: ${limit}, before: "${cursor}"`
      : `first: ${limit}, after: ${afterString}`;

  return `{
    orders (${filters}, reverse: true, query: "${query}") {
      nodes {
        id,
        note,
        name,
        processedAt,
        totalPriceSet {
          shopMoney {
            amount
          }
        }
        totalTaxSet {
          shopMoney {
            amount
          }
        }
        totalDiscountsSet {
          shopMoney {
            amount
          }
        }
        taxLines {
          title
        }
        metafield (namespace:"avatax_excise", key:"transaction_logs") {
          id,
          key,
          value,
          jsonValue
        }
        shippingAddress {
          address1,
          city,
          country,
          province,
          countryCodeV2,
          provinceCode,
          zip
        }
        customer {
          id,
          firstName,
          lastName,
          email,
          phone
        },
        displayFinancialStatus,
        currencyCode,
      }
      pageInfo {
        hasNextPage,
        hasPreviousPage,
        endCursor,
        startCursor,
      }
    }
  }`;
};

export const getOrdersForATE = (variables) => {
  const { limit, cursor, mode, query } = variables;

  const afterString = cursor ? `"${cursor}"` : "null";

  const filters =
    mode == "prev"
      ? `last: ${limit}, before: "${cursor}"`
      : `first: ${limit}, after: ${afterString}`;

  return `{
    orders (${filters}, reverse: true, query: "${query}") {
      nodes {
        name
        createdAt
        customer {
          firstName
          lastName
          phone
        }
        totalShippingPriceSet {
          shopMoney {
            amount
          }
        }
        shippingAddress {
          address1
          city
          country
          countryCodeV2
          province
          provinceCode
          zip
        }
        refunds (first: 25) {
    			createdAt
    			return {
            id
            name
          }
    			totalRefundedSet {
            shopMoney {
              amount
            }
          }
    			refundLineItems (first: 250) {
						nodes {
              id
              quantity
              lineItem {
                sku
                discountedUnitPriceAfterAllDiscountsSet {
                  shopMoney {
                    amount
                  }
                }
              }
            }
          }
  			}
        lineItems (first: 250) {
          nodes {
            id
            sku
            discountedUnitPriceAfterAllDiscountsSet {
              shopMoney {
                amount
                currencyCode
              }
            }
            currentQuantity
            product {
              id 
              metafield (namespace:"$app:avatax_excise", key:"alternate_unit_price") {
                id
                key
                value
                jsonValue
              }
            }
            variant {
              metafield (namespace:"$app:avatax_excise", key:"alternate_unit_price") {
                id
                key
                value
                jsonValue
              }
            }
          }
        }
      }
      pageInfo {
        hasNextPage,
        hasPreviousPage,
        endCursor,
        startCursor,
      }
    }
  }`;
};
