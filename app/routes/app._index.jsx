import {
  IndexTable,
  IndexFilters,
  useSetIndexFiltersMode,
  useIndexResourceState,
  Text,
  Badge,
  IndexFiltersMode,
  BlockStack,
  Pagination,
  Page,
  Card,
  InlineStack,
  Button,
  Box,
} from "@shopify/polaris";
import { useCallback, useState } from "react";
import { json, useLoaderData, useNavigate } from "@remix-run/react";
import formatRelative from "date-fns/formatRelative";
import { deriveProgressProp, deriveStatusProp } from "../utils";
import { toId } from "../common";
import LogPopover from "../components/LogPopover";
import AREExtractModal from "../components/AREExtractModal";
import { authenticate } from "../shopify.server";
import { getOrders } from "../queries/order";
import { sheetHeaders } from "../data";
import datePickerStyles from "react-datepicker/dist/react-datepicker.css?url";

const itemStrings = ["All", "With AvaTax Warnings", "With AvaTax Errors"];
const displayDateRelative = (dateString, fr) => {
  return formatRelative(new Date(dateString), new Date(), fr);
};

export const links = () => [{ rel: "stylesheet", href: datePickerStyles }];

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor") || "";
  const mode = url.searchParams.get("mode") || "next";
  const limit = url.searchParams.get("limit") || 10;
  const { admin, session } = await authenticate.admin(request);

  const query = getOrders({
    limit,
    cursor,
    mode,
    query: "",
  });
  try {
    const tmp = await admin.graphql(query);
    const res = await tmp.json();

    const orders = res.data.orders.nodes;
    const pageInfo = res.data.orders.pageInfo;
    const shopName = session.shop.split(".")[0];
    return { orders, pageInfo, shopName };
  } catch (error) {
    return json({ "ERROR: ": error });
  }
};

const HomePage = () => {
  const navigate = useNavigate();
  const [queryValue, setQueryValue] = useState(undefined);
  const [selected, setSelected] = useState(0);
  const [sortSelected, setSortSelected] = useState(["order desc"]);
  const { mode, setMode } = useSetIndexFiltersMode(IndexFiltersMode.Default);
  const [isATEExportOpen, setIsATEExportOpen] = useState(false);
  const data = useLoaderData();

  const tabs = itemStrings.map((item, index) => ({
    content: item,
    index,
    onAction: () => {},
    id: `${item}-${index}`,
    isLocked: index === 0,
    actions: [],
  }));

  const primaryAction = {
    type: "save",
    onAction: () => {},
    disabled: false,
    loading: false,
  };

  const handleQueryValueChange = useCallback(
    (value) => setQueryValue(value),
    [],
  );

  const applyFilterToOrders = (order) => {
    if (!order) return true;
    const messages = order.metafield?.jsonValue?.avalaraErrors || [];
    switch (selected) {
      case 0:
        return true;
      case 1: {
        return messages.some((l) => l.ErrorLevelInd == "Warning");
      }
      case 2: {
        return messages.some((l) => l.ErrorLevelInd == "Critical");
      }
      default:
        return true;
    }
  };

  const orders =
    data?.orders?.filter(applyFilterToOrders).map((o) => {
      const meta = o.metafield?.jsonValue || {};
      const status = deriveStatusProp(o.displayFinancialStatus);
      const progress = deriveProgressProp(o.displayFinancialStatus);
      return {
        id: o.id,
        order: (
          <a
            target="noreferrer"
            rel="no"
            onClick={(e) => e.stopPropagation()}
            href={`https://admin.shopify.com/store/${data?.shopName}/orders/${toId(o.id)}`}
          >
            <Text variant="bodyMd" fontWeight="bold" as="span">
              {o.name}
            </Text>
          </a>
        ),
        date: displayDateRelative(o.processedAt, "MMMM d, yyyy HH:mm:ss"),
        customer:
          `${o.customer?.firstName || ""} ${
            o.customer?.lastName || ""
          }`.trim() || "-",
        totalTax: "$" + (+meta.totalTax || 0)?.toFixed(2),
        orderTotal: "$" + o.totalPriceSet?.shopMoney?.amount,
        paymentStatus: (
          <Badge progress={progress} status={status} tone={status}>
            {o.displayFinancialStatus}
          </Badge>
        ),
        errors: meta.avalaraErrors,
      };
    }) || [];

  const resourceName = {
    singular: "order",
    plural: "orders",
  };

  const { selectedResources } = useIndexResourceState(orders);

  const displayErrorFilter = (error) => {
    switch (selected) {
      case 0:
        return true;
      case 1: {
        return error.ErrorLevelInd == "Warning";
      }
      case 2: {
        return error.ErrorLevelInd == "Critical";
      }
      default:
        return true;
    }
  };

  const rowMarkup = orders?.map(
    (
      {
        id,
        order,
        date,
        customer,
        userNote,
        totalTax,
        orderTotal,
        paymentStatus,
        errors,
      },
      index,
    ) => (
      <IndexTable.Row
        id={id}
        key={id}
        selected={selectedResources.includes(id)}
        position={index}
      >
        <IndexTable.Cell>{order}</IndexTable.Cell>
        <IndexTable.Cell>{date}</IndexTable.Cell>
        <IndexTable.Cell>{customer}</IndexTable.Cell>
        <IndexTable.Cell>
          <Text alignment="center">{totalTax}</Text>
        </IndexTable.Cell>
        <IndexTable.Cell>
          <Text alignment="center">{orderTotal}</Text>
        </IndexTable.Cell>
        <IndexTable.Cell>{paymentStatus}</IndexTable.Cell>
        <IndexTable.Cell className="cell__avalara-errors">
          {errors?.length > 0 && (
            <LogPopover errors={errors} errorFilter={displayErrorFilter} />
          )}
          {errors
            ?.filter(displayErrorFilter)
            ?.map((e) => e.ErrorMessage)
            .join(", ") || "-"}
        </IndexTable.Cell>
      </IndexTable.Row>
    ),
  );

  const handlePageChange = (cursor, mode, limit) => {
    if (!limit) limit = 10;
    navigate(`?cursor=${cursor}&mode=${mode}&limit=${limit}`);
  };

  return (
    <Page fullWidth>
      <Card roundedAbove="sm" padding="0">
        <Box paddingInline="400" paddingBlock="400">
          <InlineStack align="space-between">
            <Text variant="headingLg">Orders</Text>
            <Button onClick={() => setIsATEExportOpen(true)} variant="plain">
              Extract ARE Report
            </Button>
          </InlineStack>
        </Box>
        <IndexFilters
          sortOptions={[]}
          sortSelected={sortSelected}
          queryValue={queryValue}
          queryPlaceholder="Searching in completed"
          onQueryChange={handleQueryValueChange}
          onQueryClear={() => {}}
          onSort={setSortSelected}
          filters={[]}
          appliedFilters={[]}
          primaryAction={primaryAction}
          cancelAction={{
            onAction: () => {},
            disabled: false,
            loading: false,
          }}
          tabs={tabs}
          selected={selected}
          onSelect={setSelected}
          canCreateNewView={false}
          mode={mode}
          setMode={setMode}
        />
        <IndexTable
          resourceName={resourceName}
          itemCount={orders.length}
          lastColumnSticky
          selectable={false}
          headings={sheetHeaders}
        >
          {rowMarkup}
        </IndexTable>
        <br />
        <BlockStack inlineAlign="center">
          <Pagination
            hasPrevious={!!data?.pageInfo?.hasPreviousPage}
            hasNext={!!data?.pageInfo?.hasNextPage}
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
        <AREExtractModal
          open={isATEExportOpen}
          handleClose={() => {
            setIsATEExportOpen(false);
          }}
          shop={data?.shopName + ".myshopify.com"}
        />
        <br />
      </Card>
    </Page>
  );
};

export default HomePage;
