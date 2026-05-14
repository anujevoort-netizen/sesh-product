export const getCustomers = (variables) => {
  const { limit, cursor, mode, namespace, key } = variables;

  const afterString = cursor ? `"${cursor}"` : "null";

  const filters =
    mode == "prev"
      ? `last: ${limit}, before: "${cursor}"`
      : `first: ${limit}, after: ${afterString}`;

  return `{
    customers (${filters}, reverse:true) {
      nodes {
        id,
        firstName,
        lastName,
        email,
        metafield (namespace:"${namespace}", key: "${key}") {
          id,
          key,
          value
        }
      }
      pageInfo {
        endCursor
        startCursor
        hasNextPage
        hasPreviousPage
      }
    }
  }`;
};
