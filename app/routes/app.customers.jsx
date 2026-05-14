import {
  IndexFilters,
  IndexTable,
  Pagination,
  Button,
  Text,
  Page,
  BlockStack,
  Card,
} from "@shopify/polaris";
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import RHFSelect from "../components/RHFSelect";
import { toId } from "../common";
import { authenticate } from "../shopify.server";
import { getCustomers } from "../queries/customer";
import constants from "../common/constants";
import { json, useLoaderData, useFetcher, useNavigate } from "@remix-run/react";

const resourceName = {
  singular: "customer",
  plural: "customers",
};

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor") || "";
  const mode = url.searchParams.get("mode") || "next";
  const limit = url.searchParams.get("limit") || 2;
  const { admin, session } = await authenticate.admin(request);

  const query = getCustomers({
    limit,
    cursor,
    mode,
    namespace: constants.Config.Avalara.NAMESPACE,
    key: constants.Config.Metafield.Keys.CustomerType,
  });
  try {
    const res = await admin.graphql(query).then((r) => r.json());
    const customers = res.data.customers.nodes;
    const pageInfo = res.data.customers.pageInfo;
    const cost = res.extensions.cost;
    const shopName = session.shop.split(".")[0];

    return { customers, pageInfo, cost, shopName };
  } catch (error) {
    console.error("================> GraphQL Error:", error);
    return json({ "ERROR: ": error });
  }
};

export const action = async ({ request }) => {
  const { session, admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const customerId = formData.get("customerId");
  const metafieldId = formData.get("metafieldId");
  const value = formData.get("value");

  const result = new admin.rest.resources.Metafield({ session });

  result.customer_id = toId(customerId);

  result.value = value;
  if (metafieldId) {
    result.id = toId(metafieldId);
  } else {
    result.namespace = constants.Config.Avalara.NAMESPACE;
    result.key = constants.Config.Metafield.Keys.CustomerType;
    result.type = "single_line_text_field";
  }
  await result.save({ update: true });
  return json({
    success: true,
    message: metafieldId
      ? constants.Messages.Metafield.UPDATE_SUCCESS
      : constants.Messages.Metafield.CREATE_SUCCESS,
  });
};

const Customers = () => {
  const navigate = useNavigate();
  const data = useLoaderData();
  const fetcher = useFetcher();
  const [loadingIndex, setLoadingIndex] = useState(null);

  const {
    control,
    reset,
    getValues,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: {
      formData: [],
    },
    mode: "all",
  });
  const { fields } = useFieldArray({
    control,
    name: "formData",
  });

  useEffect(() => {
    if (data?.customers?.length > 0) {
      const newData = data?.customers?.map((c) => ({
        customerId: c.id,
        name: `${c.firstName} ${c.lastName}`,
        value: c.metafield?.value || "",
        metafieldId: c.metafield?.id || null,
      }));
      reset({ formData: newData });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.success) {
      shopify.toast.show(fetcher.data.message);
      setLoadingIndex(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetcher.state]);

  const rowMarkup =
    fields?.map((c, index) => {
      return (
        <IndexTable.Row
          id={c.id}
          key={c.id}
          position={index}
          onClick={(e) => e.preventDefault()}
        >
          <IndexTable.Cell>
            <a
              rel="noreferrer"
              href={`https://admin.shopify.com/store/${data?.shopName}/customers/${toId(c.customerId)}`}
              target="_blank"
              onClick={(e) => e.stopPropagation()}
            >
              <Text variant="bodyMd" fontWeight="bold" as="span">
                {c.name}
              </Text>
            </a>
          </IndexTable.Cell>
          <IndexTable.Cell>
            <RHFSelect
              control={control}
              name={`formData.${index}.value`}
              label="Customer Type"
              customError={
                errors?.formData?.[index]?.value
                  ? "Customer Type is required field."
                  : ""
              }
              options={[
                { label: "Select Customer Type", value: "" },
                { label: "DIRECT", value: "DIRECT" },
                { label: "WHOLESALE", value: "WHOLESALE" },
              ]}
            />
          </IndexTable.Cell>
          <IndexTable.Cell>
            <Button
              loading={loadingIndex === index} // Set loading only for the clicked row
              variant="primary"
              tone="success"
              size="large"
              onClick={() => {
                const newVal = getValues(`formData.${index}.value`);
                if (!newVal) {
                  setError(
                    `formData.${index}.value`,
                    "Customer Type is required.",
                  );
                  return;
                }
                const formData = new FormData();
                formData.append("customerId", c.customerId);
                formData.append("metafieldId", c.metafieldId || "");
                formData.append("value", newVal);

                setLoadingIndex(index); // Set loading state for the clicked row
                fetcher.submit(formData, { method: "post" });
              }}
            >
              Update
            </Button>
          </IndexTable.Cell>
        </IndexTable.Row>
      );
    }) || [];

  const handlePageChange = (cursor, mode, limit) => {
    if (!limit) limit = 2;
    navigate(`?cursor=${cursor}&mode=${mode}&limit=${limit}`);
  };

  return (
    <Page fullWidth>
      <Card padding="0">
        <IndexFilters
          sortOptions={[]}
          sortSelected={[]}
          tabs={[
            {
              content: "All",
              index: 0,
              onAction: () => {},
              id: "main",
              isLocked: true,
            },
          ]}
          mode="DEFAULT"
          selected={0}
          setMode={() => {}}
          queryValue={""}
          queryPlaceholder="Searching in customers"
          onQueryChange={() => {}}
          onQueryClear={() => {}}
          onSort={() => {}}
          canCreateNewView={false}
          onClearAll={() => {}}
          filters={[]}
        />
        <IndexTable
          resourceName={resourceName}
          itemCount={fields?.length}
          selectable={false}
          onSelectionChange={() => {}}
          headings={[
            { title: "Customer" },
            { title: "Customer Type" },
            { title: "Action" },
          ]}
        >
          {rowMarkup}
        </IndexTable>
        <br />
        <BlockStack inlineAlign="center">
          <Pagination
            hasPrevious={data?.pageInfo?.hasPreviousPage}
            hasNext={data?.pageInfo?.hasNextPage}
            onNext={() =>
              handlePageChange(
                data.pageInfo.endCursor,
                "next",
                data.pageInfo.limit,
              )
            }
            onPrevious={() =>
              handlePageChange(
                data.pageInfo.startCursor,
                "prev",
                data.pageInfo.limit,
              )
            }
          />
        </BlockStack>
        <br />
      </Card>
    </Page>
  );
};

export default Customers;
