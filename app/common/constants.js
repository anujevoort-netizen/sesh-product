export default {
  Item: {
    Freight: "es-freight-item",
    Excise: "es-excise-tax",
  },
  Config: {
    CORS: {
      origin: ["https://extensions.shopifycdn.com"],
    },
    storesUsingVariantMap: [
      "evoort.myshopify.com",
      "huff-puffers.myshopify.com",
    ],
    storesUsingExciseInfo: [
      "gpendev.myshopify.com",
      "grencoscience.myshopify.com",
    ],
    ateExtractEnabledStores: [
      "vaperistadev.myshopify.com",
      "vaperista.myshopify.com",
      "mi-pod-avalara-testing.myshopify.com",
      "vaping-usa.myshopify.com",
      "smoking-vapor-consumer.myshopify.com",
      "mipodwholesale-avalara.myshopify.com",
      "mi-one-com.myshopify.com",
      "vaping-usa.myshopify.com",
      "new-install-test-store.myshopify.com",
    ],
    frightEnabledStores: [
      {
        shop: "new-install-test-store.myshopify.com",
        states: ["PA"],
        fixedAmount: 25,
      },
      {
        shop: "bad-distro-sandbox.myshopify.com",
        fixedAmount: 25,
        states: ["PA"],
      },
      {
        shop: "bad-distro.myshopify.com",
        fixedAmount: 25,
        states: ["PA"],
      },
    ],
    Avalara: {
      NAMESPACE: "$app:avatax_excise",
      INVOICE_NUMBER: "Test_NIC",
      SOURCE_SYSTEM: "Evoort v1.0.0; a0o5a000007hkRwAAI",
    },
    Titles: {
      PRODUCT: "Product",
      AVALARA_MESSAGES: "Avalara Messages",
      Order: "Order",
      Customer: "Customer",
      PRODUCT_VARIANT: "Product Variants",
      ALTERNATE_UNIT_PRICE: "Alternate Unit Price",
      UNIT_OF_MEASURE: "Unit Of Measure",
      CUSTOMER_TYPE: "Customer Type",
      CUSTOMER_ENTITY_CODE: "Customer Entity Code",
      ADDITIONAL_TAX: "Additional Tax",
      EXCISE_TAX: "Excise Tax",
    },
    Metafield: {
      Keys: {
        CustomerType: "customer_type",
        CustomerEntityCode: "customer_entity_code",
        CustomerNo: "customer_no",
        AlternateUnitPrice: "alternate_unit_price",
        ManufacturerPrice: "manufacturer_price",
        UnitOfMeasure: "unit_of_measure",
        TransactionLogs: "transaction_logs",
      },
    },
    MetafieldDefinitions: {
      OwnerTypes: {
        PRODUCT: "PRODUCT",
        PRODUCT_VARIANT: "PRODUCTVARIANT",
        CUSTOMER: "CUSTOMER",
        ORDER: "ORDER",
      },
    },
  },
  Messages: {
    Metafield: {
      SKIP_REGISTRATION:
        "Skipping Metafield registration as session is not available ...",
      CREATE_SUCCESS: "Metafield created successfully.",
      UPDATE_SUCCESS: "Metafield updated successfully.",
      WEBHOOK_SKIP: "Skipping setting the Metafield ...",
      WEBHOOK_SET: "Metafield set successfully.",
      success: (resource) => {
        return `*** Metafield Created Successfully for ${resource}. ***`;
      },
      exists: (key, resource) => {
        return `*** ${key} already exists for ${resource}. ***`;
      },
    },
  },
};
