export const searchMetafieldDefinition = (variables) => {
  const { ownerType, namespace, key } = variables;
  return `{
    metafieldDefinitions(ownerType: ${ownerType}, namespace: "${namespace}", key: "${key}", first:1) {
      edges {
        node {
          id,
        }
      }
    }
  }`;
};

export const getMetafieldByCustomerId = (variables) => {
  const { customerId, namespace, key } = variables;
  return `{
    customer (id: "gid://shopify/Customer/${customerId}") {
      metafield (namespace: "${namespace}", key:"${key}") {
        id,
        key,
        value,
      }
    }
  }`;
};

export const createMetafieldDefinition = `mutation metafieldDefinitionCreate($definition: MetafieldDefinitionInput!) {
  metafieldDefinitionCreate(definition: $definition) {
    createdDefinition {
      id,
      name,
    }
    userErrors {
      field
      message
    }
  }
}`;
