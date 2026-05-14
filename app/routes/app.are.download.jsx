import { PassThrough } from "node:stream";
import ExcelJs from "exceljs";
import { unauthenticated } from "../shopify.server";
import { ateExportColumns } from "../data";
import endOfMonth from "date-fns/endOfMonth";
import isValid from "date-fns/isValid";
import formatISO from "date-fns/formatISO";
import { json } from "@remix-run/node";
import parse from "date-fns/parse";
import { getOrdersForATE } from "../queries/order";
import {
  getCountyForATE,
  getFinalLineAmount,
  getFinalRefundLineAmount,
} from "../utils";
import prisma from "../db.server";
import constants from "../common/constants";

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const month = url.searchParams.get("month") || "";
  const shop = url.searchParams.get("shop") || "";
  const { admin, session } = await unauthenticated.admin(shop);

  const requestedDateStart = parse(month, "MMM-yyyy", new Date());

  if (!isValid(requestedDateStart)) {
    return json({
      success: false,
      message: `Provided time period ${month} is not valid`,
    });
  }

  try {
    let config = null;
    const limit = 250;
    const storeConfigResponse = await prisma.store_settings.findFirst({
      where: {
        shop: session.shop,
      },
    });
    if (storeConfigResponse) config = JSON.parse(storeConfigResponse.setting);

    const requestedDateEnd = endOfMonth(requestedDateStart);
    const query = `created_at:>='${formatISO(
      requestedDateStart,
    )}' AND created_at:<='${formatISO(requestedDateEnd)}'`;

    let cursor;
    let hasNext = true;

    const workbook = new ExcelJs.Workbook();
    const worksheet = workbook.addWorksheet("My Sheet");
    worksheet.columns = ateExportColumns;

    while (hasNext) {
      const result = await admin
        .graphql(
          getOrdersForATE({
            limit,
            mode: "next",
            cursor,
            query,
          }),
        )
        .then((r) => r.json());

      (result.data?.orders.nodes || [])?.forEach((o) => {
        const customerName =
          `${o.customer?.firstName || ""} ${o.customer?.lastName || ""}`.trim();
        const destinationCounty = getCountyForATE(
          shop,
          o.shippingAddress,
          o.taxLines,
        );

        const filteredLines =
          o.lineItems?.nodes?.filter(
            (n) => n.currentQuantity > 0 && n.sku != constants.Item.Excise,
          ) || [];
        const filteredRefunds = o.refunds?.filter((r) => !!r.return?.id) || [];

        for (let j = 0; j < filteredLines.length; j++) {
          const line = filteredLines[j];
          const finalLineAmount = getFinalLineAmount(line);

          worksheet.addRow({
            invoiceDate: o.createdAt,
            invoiceNumber: o.name,
            buyerLegalName: customerName || config?.buyerId || "-",
            buyerAddress1: o.shippingAddress?.address1 || "-",
            buyerCity: o.shippingAddress?.city || "-",
            buyerJurisdiction: o.shippingAddress?.provinceCode || "-",
            buyerPostalCode: o.shippingAddress?.zip || "-",
            destinationDescription: customerName || config?.buyerId || "-",
            destinationAddress1: o.shippingAddress?.address1 || "-",
            destinationCity: o.shippingAddress?.city || "-",
            destinationCounty,
            destinationJurisdiction: o.shippingAddress?.provinceCode || "-",
            destinationPostalCode: o.shippingAddress?.zip || "-",
            productTobaccoCustomId: line.sku || "-",
            netUnits: line.currentQuantity || "-",
            wholesalePrice:
              line.variant?.metafield?.value ||
              line.product?.metafield?.value ||
              "-",
            retailPrice:
              line.discountedUnitPriceAfterAllDiscountsSet?.shopMoney?.amount ||
              "-",
            contactInfo2: o.customer?.phone || "-",
            salesAmount: finalLineAmount,
          });
        }

        for (let j = 0; j < filteredRefunds.length; j++) {
          const currentRefund = filteredRefunds[j];
          const filteredRefundLines =
            (currentRefund.refundLineItems?.nodes || []).filter(
              (n) => n.lineItem?.sku != constants.Item.Excise,
            ) || [];

          for (let k = 0; k < filteredRefundLines.length; k++) {
            const refundLine = filteredRefundLines[k];
            const totalRefundAmount = getFinalRefundLineAmount(refundLine);
            const matchingLine = (o.lineItems?.nodes || []).find(
              (fl) => fl.sku == refundLine.lineItem.sku,
            );

            worksheet.addRow({
              invoiceDate: currentRefund.createdAt,
              invoiceNumber: currentRefund.return.name,
              buyerLegalName: customerName || config?.buyerId || "-",
              buyerAddress1: o.shippingAddress?.address1 || "-",
              buyerCity: o.shippingAddress?.city || "-",
              buyerJurisdiction: o.shippingAddress?.provinceCode || "-",
              buyerPostalCode: o.shippingAddress?.zip || "-",
              destinationDescription: customerName || config?.buyerId || "-",
              destinationAddress1: o.shippingAddress?.address1 || "-",
              destinationCity: o.shippingAddress?.city || "-",
              destinationCounty,
              destinationJurisdiction: o.shippingAddress?.provinceCode || "-",
              destinationPostalCode: o.shippingAddress?.zip || "-",
              productTobaccoCustomId: refundLine.lineItem.sku || "-",
              netUnits: -refundLine.quantity || "-",
              wholesalePrice:
                matchingLine?.variant?.metafield?.value ||
                matchingLine?.product?.metafield?.value ||
                "-",
              retailPrice:
                refundLine.lineItem?.discountedUnitPriceAfterAllDiscountsSet
                  ?.shopMoney?.amount || "-",
              contactInfo2: o.customer?.phone || "-",
              salesAmount: totalRefundAmount,
            });
          }
        }
      });

      cursor = result.data.orders.pageInfo?.endCursor;
      hasNext = result.data.orders.pageInfo?.hasNextPage;
    }

    const stream = new PassThrough();
    workbook.xlsx.write(stream).then(() => stream.end());

    const fileName = `ARE_import_${month}.xlsx`;
    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename=${fileName}`,
      },
    });
  } catch (err) {
    return json(
      { success: false, message: err.message || "Something went wrong" },
      { status: 500 },
    );
  }
};
