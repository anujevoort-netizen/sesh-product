export const mut_configProductCreate = `mutation createProductAsynchronous($productSet: ProductSetInput!, $synchronous: Boolean!) {
  productSet(synchronous: $synchronous, input: $productSet) {
    product {
      id
      handle
      variants (first: 1) {
        nodes {
          id
        }
      }
    }
    userErrors {
      code
      field
      message
    }
  }
}`;

export const mut_updateVariant = `#graphql
mutation productVariantsBulkUpdate($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
  productVariantsBulkUpdate(productId: $productId, variants: $variants) {
    product {
      id
    }
    productVariants {
      id
    }
    userErrors {
      field
      message
    }
  }
}`;

export const mut_publish = `#graphql
    mutation publishablePublish($id: ID!, $input: [PublicationInput!]!) {
      publishablePublish(id: $id, input: $input) {
        userErrors {
          field
          message
        }
      }
    }`;

export const mut_cartTransform = `#graphql
  mutation cartTransformCreate($blockOnFailure: Boolean, $functionId: String!, $metafields: [MetafieldInput!]) {
    cartTransformCreate(blockOnFailure: $blockOnFailure, functionId: $functionId, metafields: $metafields) {
      cartTransform {
        id
        functionId
        blockOnFailure
      }
      userErrors {
        field
        message
      }
    }
  }`;

export const query_ConfigProducts = `{
  products(first: 2, query: "tag:ES_AVALARA_APP") {
    nodes {
      variants(first: 1) {
        nodes {
          id
          sku
          price
        }
      }
    }
  }
}`;

export const query_getPublications = `{
  publications (first: 20) {
    nodes {
      id
    }
  }
}`;
