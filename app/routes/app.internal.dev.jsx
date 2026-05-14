import {
  BlockStack,
  Button,
  Card,
  InlineStack,
  Page,
  Text,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { json, useFetcher, useLoaderData } from "@remix-run/react";
import { createMetafieldDefinition } from "../queries/metafield";
import {
  mut_cartTransform,
  mut_configProductCreate,
  mut_updateVariant,
} from "../queries/raw";

const commonMetafieldCreateData = {
  pin: true,
  access: {
    admin: "PUBLIC_READ_WRITE",
  },
};

const commonProductCreateData = {
  status: "ACTIVE",
  tags: ["ES_AVALARA_APP"],
};

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);

  const res1 = await admin
    .graphql(
      `{
        products (query: "sku:es-excise-tax OR sku:es-freight-item OR sku:es-sales-tax", first: 3) {
          nodes {
            id
            title
            variants (first: 1) {
              nodes {
                id
                sku
                title
              }
            }
          }
        } 
      }`,
    )
    .then((r) => r.json());

  const products = res1.data?.products?.nodes?.flatMap(
    (n) => n.variants?.nodes,
  );

  let metafields = {};

  const res2 = await admin
    .graphql(
      `{
        metafieldDefinitions (ownerType: PRODUCT, first: 250, namespace: "$app:avatax_excise") {
          nodes {
            id
            key
          }
        }
      }`,
    )
    .then((r) => r.json());

  metafields.products = res2.data?.metafieldDefinitions?.nodes;

  const res3 = await admin
    .graphql(
      `{
        metafieldDefinitions (ownerType: PRODUCTVARIANT, first: 250, namespace: "$app:avatax_excise") {
          nodes {
            id
            key
          }
        }
      }`,
    )
    .then((r) => r.json());
  metafields.variants = res3.data?.metafieldDefinitions?.nodes;

  const res4 = await admin
    .graphql(
      `{
        metafieldDefinitions (ownerType: CUSTOMER, first: 250, namespace: "$app:avatax_excise") {
          nodes {
            id
            key
          }
        }
      }`,
    )
    .then((r) => r.json());
  metafields.customers = res4.data?.metafieldDefinitions?.nodes;

  const res5 = await admin
    .graphql(
      `query GetFunctions {
        shopifyFunctions(first: 25, apiType: "cart_transform") {
          nodes {
            app {
              title
            }
            __typename
            apiType
            title
            id
            apiVersion
          }
        }
      }`,
    )
    .then((r) => r.json());
  const functions = res5.data?.shopifyFunctions?.nodes;

  const res6 = await admin
    .graphql(
      `query CartTransforms {
        cartTransforms (first:25) {
          nodes {
            id
            functionId
            blockOnFailure
          }
        }
      }`,
    )
    .then((r) => r.json());

  const cartTransforms = res6.data?.cartTransforms?.nodes;

  return json({ products, metafields, functions, cartTransforms });
};

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const { _action, ...data } = await request.json();

  try {
    switch (_action) {
      case "PRODUCT_CREATE": {
        const resp = await admin
          .graphql(mut_configProductCreate, {
            variables: {
              synchronous: true,
              productSet: {
                title: data.title,
                handle: data.handle,
                ...commonProductCreateData,
              },
            },
          })
          .then((r) => r.json());

        const resp2 = await admin
          .graphql(mut_updateVariant, {
            variables: {
              productId: resp?.data?.productSet?.product?.id,
              variants: [
                {
                  id: resp?.data?.productSet?.product?.variants?.nodes?.[0]?.id,
                  price: data.price,
                  inventoryItem: {
                    sku: data.handle,
                  },
                },
              ],
            },
          })
          .then((r) => r.json());
        return json(resp2);
      }
      case "METAFIELD_DEFINITION_CREATE": {
        const resp = await admin
          .graphql(createMetafieldDefinition, {
            variables: data,
          })
          .then((r) => r.json());
        return json(resp);
      }
      case "CART_TRANSFORM_CREATE": {
        const resp = await admin
          .graphql(mut_cartTransform, {
            variables: data,
          })
          .then((r) => r.json());
        return json(resp);
      }
      default: {
        return json(
          { status: "error", message: "Unsupported action type" },
          { status: 500 },
        );
      }
    }
  } catch (err) {
    console.log(err);
    return json({ status: "error", message: err.message }, { status: 500 });
  }
};

const InternalDevConfig = () => {
  const data = useLoaderData();
  const fetcher = useFetcher();
  const isSubmitting = fetcher.state == "submitting";

  const exciseItemExists =
    data.products?.find((p) => p.sku == "es-excise-tax") || false;
  const salesItemExists =
    data.products?.find((p) => p.sku == "es-sales-tax") || false;
  const freightItemExists =
    data.products?.find((p) => p.sku == "es-freight-item") || false;

  const productAUPExits =
    data.metafields?.products?.find((p) => p.key == "alternate_unit_price") ||
    false;
  const productManufacturerPriceExits = 
    data.metafields?.products?.find((p) => p.key == "manufacturer_price") ||
    false;
  const productUOMExits =
    data.metafields?.products?.find((p) => p.key == "alternate_unit_price") ||
    false;
  const variantAUPExits =
    data.metafields?.variants?.find((p) => p.key == "alternate_unit_price") ||
    false;
  const customerTypeExists =
    data.metafields?.customers?.find((p) => p.key == "customer_type") || false;
  const customerEntityCodeExists =
    data.metafields?.customers?.find((p) => p.key == "customer_entity_code") ||
    false;

  const cartTransformFunctionId = data.functions?.find(
    (f) => f.title == "update-excise-item",
  )?.id;

  const cartTransformExists =
    data.cartTransforms?.find((c) => c.functionId == cartTransformFunctionId) ||
    false;

  const handleAction = (_action, data) => {
    fetcher.submit(
      { _action, ...data },
      { method: "POST", encType: "application/json" },
    );
  };

  return (
    <Page fullWidth>
      <BlockStack gap="300">
        <Card>
          <BlockStack gap="200">
            <Text variant="headingMd">Products</Text>
            <InlineStack gap="400">
              <Button
                disabled={exciseItemExists || isSubmitting}
                onClick={() =>
                  handleAction("PRODUCT_CREATE", {
                    title: "Excise Tax",
                    handle: "es-excise-tax",
                    price: 0.01,
                  })
                }
              >
                Create Excise Tax
              </Button>
              <Button
                disabled={salesItemExists || isSubmitting}
                onClick={() =>
                  handleAction("PRODUCT_CREATE", {
                    title: "Sales Tax",
                    handle: "es-sales-tax",
                    price: 0.01,
                  })
                }
              >
                Create Sales Tax
              </Button>
              <Button
                disabled={freightItemExists || isSubmitting}
                onClick={() =>
                  handleAction("PRODUCT_CREATE", {
                    title: "Freight Item",
                    handle: "es-freight-item",
                    price: 0.01,
                  })
                }
              >
                Create Freight Item
              </Button>
            </InlineStack>
          </BlockStack>
        </Card>
        <Card>
          <BlockStack gap="200">
            <Text variant="headingMd">Meta Fields</Text>
            <InlineStack gap="400">
              <Button
                disabled={productAUPExits || isSubmitting}
                onClick={() =>
                  handleAction("METAFIELD_DEFINITION_CREATE", {
                    definition: {
                      key: "alternate_unit_price",
                      name: "Alternate Unit Price",
                      namespace: "$app:avatax_excise",
                      ownerType: "PRODUCT",
                      type: "number_decimal",
                      validations: [
                        {
                          name: "min",
                          value: "0.0",
                        },
                      ],
                      ...commonMetafieldCreateData,
                    },
                  })
                }
              >
                Create -- Alternate Unit Price (Product)
              </Button>
              <Button
                disabled={productManufacturerPriceExits || isSubmitting}
                onClick={() =>
                  handleAction("METAFIELD_DEFINITION_CREATE", {
                    definition: {
                      key: "manufacturer_price",
                      name: "Manufacturer Price",
                      namespace: "$app:avatax_excise",
                      ownerType: "PRODUCT",
                      type: "number_decimal",
                      validations: [
                        {
                          name: "min",
                          value: "0.0",
                        },
                      ],
                      ...commonMetafieldCreateData,
                    },
                  })
                }
              >
                Create -- Manufacturer Price (Product)
              </Button>
              <Button
                disabled={productUOMExits || isSubmitting}
                onClick={() =>
                  handleAction("METAFIELD_DEFINITION_CREATE", {
                    definition: {
                      key: "unit_of_measure",
                      name: "Unit Of Measure",
                      namespace: "$app:avatax_excise",
                      ownerType: "PRODUCT",
                      type: "single_line_text_field",
                      validations: [
                        {
                          name: "choices",
                          value: '["PAK", "ML", "GRM", "OZ"]',
                        },
                      ],
                      ...commonMetafieldCreateData,
                    },
                  })
                }
              >
                Create -- Unit Of Measure (Product)
              </Button>
              <Button
                disabled={variantAUPExits || isSubmitting}
                onClick={() =>
                  handleAction("METAFIELD_DEFINITION_CREATE", {
                    definition: {
                      key: "alternate_unit_price",
                      name: "Alternate Unit Price",
                      namespace: "$app:avatax_excise",
                      ownerType: "PRODUCTVARIANT",
                      type: "number_decimal",
                      validations: [
                        {
                          name: "min",
                          value: "0.0",
                        },
                      ],
                      ...commonMetafieldCreateData,
                    },
                  })
                }
              >
                Create -- Alternate Unit Price (Variant)
              </Button>
              <Button
                disabled={customerTypeExists || isSubmitting}
                onClick={() =>
                  handleAction("METAFIELD_DEFINITION_CREATE", {
                    definition: {
                      key: "customer_type",
                      name: "Customer Type",
                      namespace: "$app:avatax_excise",
                      ownerType: "CUSTOMER",
                      type: "single_line_text_field",
                      validations: [
                        {
                          name: "choices",
                          value: '["DIRECT", "WHOLESALE", "RETAIL"]',
                        },
                      ],
                      ...commonMetafieldCreateData,
                    },
                  })
                }
              >
                Create -- Customer Type (Customer)
              </Button>
              <Button
                disabled={customerEntityCodeExists || isSubmitting}
                onClick={() =>
                  handleAction("METAFIELD_DEFINITION_CREATE", {
                    definition: {
                      key: "customer_entity_code",
                      name: "Customer Entity Code",
                      namespace: "$app:avatax_excise",
                      ownerType: "CUSTOMER",
                      type: "single_line_text_field",
                      validations: [
                        {
                          name: "choices",
                          value:
                            '["Federal Government", "State Government", "Tribal Government", "Foreign Diplomat", "Charitable/Exempt", "Religious Organization", "Resale", "Agriculture", "Industrial Prod/Manufacturers", "Direct Pay", "Direct Mail", "Educational Org", "Local Government", "Commercial Aquaculture", "Commercial Fishery", "Non-Resident"]',
                        },
                      ],
                      ...commonMetafieldCreateData,
                    },
                  })
                }
              >
                Create -- Entity Code (Customer)
              </Button>
            </InlineStack>
          </BlockStack>
        </Card>
        <Card>
          <BlockStack gap="200">
            <Text variant="headingMd">Cart Transform Function</Text>
            <InlineStack gap="400">
              <Button
                disabled={cartTransformExists || isSubmitting}
                onClick={() =>
                  handleAction("CART_TRANSFORM_CREATE", {
                    functionId: cartTransformFunctionId,
                  })
                }
              >
                Create Cart Transform
              </Button>
            </InlineStack>
          </BlockStack>
        </Card>
      </BlockStack>
    </Page>
  );
};

export default InternalDevConfig;
