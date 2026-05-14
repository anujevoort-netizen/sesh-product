import constants from "../common/constants";
import { DataMapper } from "./dataMapper";

export const AvalaraPayloadBuilder = (function () {
  function init(config, shop) {
    if (!config || !shop) throw new Error("Missing config or shop");

    const todayIso = new Date().toISOString();
    const mapper = DataMapper.init(shop);

    let payload = {
      adjustmentReason: "Other",
      adjustmentDescription: "New quote request",
      newTransaction: {
        SourceSystem: config?.sourceSystem,
        TitleTransferCode: config?.titleTransferCode,
        Seller: config?.sellerId,
        Buyer: config?.buyerId,
        TransactionType: config?.transactionType,
        EffectiveDate: todayIso,
        InvoiceDate: todayIso,
        TransactionLines: [],
        ...(config?.customItems || [])?.reduce((prev, curr) => {
          let finalVal;
          switch (curr.type) {
            case "number": {
              finalVal = curr.propValue ?? undefined;
              break;
            }
            case "string":
            case "default": {
              finalVal = curr.propValue || undefined;
              break;
            }
          }
          prev[curr.propName] = finalVal;
          return prev;
        }, {}),
      },
    };

    const salesAndOriginAddress = {
      OriginCountryCode: config?.originAddress?.countryCode,
      OriginJurisdiction: config?.originAddress?.jurisdiction,
      OriginSpecialJurisdictionInd: config?.originAddress?.jurisdiction,
      OriginCounty: config?.originAddress?.county,
      OriginCity: config?.originAddress?.city,
      OriginPostalCode: config?.originAddress?.zip,
      OriginAddress1: config?.originAddress?.address,
      SaleCountryCode: config?.salesAddress?.countryCode,
      SaleJurisdiction: config?.salesAddress?.jurisdiction,
      SaleCounty: config?.salesAddress?.county,
      SaleCity: config?.salesAddress?.city,
      SalePostalCode: config?.salesAddress?.zip,
      SaleAddress1: config?.salesAddress?.address,
    };

    let destinationAddress = {};

    const setDestinationAddress = (address) => {
      destinationAddress = {
        DestinationCity: address.city,
        DestinationCounty: address.provinceCode,
        DestinationJurisdiction: address.provinceCode,
        DestinationSpecialJurisdictionInd: address.provinceCode,
        DestinationCountryCode: address.countryCode,
        DestinationPostalCode: address.zip,
        DestinationAddress1: address.address1,
      };

      return builder;
    };

    const setAdjustmentType = (type) => {
      payload.newTransaction.AvataxTransactionType = type;
      switch (type) {
        case "SalesOrder": {
          payload.adjustmentReason = "Other";
          payload.adjustmentDescription = "New quote request.";
          break;
        }
        case "SalesInvoice": {
          payload.adjustmentReason = "Other";
          payload.adjustmentDescription = "Order Placed / Updated.";
          break;
        }
        case "ReturnInvoice": {
          payload.adjustmentReason = "Other";
          payload.adjustmentDescription = "New refund request";
          break;
        }
        default:
          break;
      }
      return builder;
    };

    const setTransactionId = (document) => {
      payload.newTransaction.UserTranId = document;
      return builder;
    };

    const setOrderNumber = (document) => {
      payload.newTransaction.InvoiceNumber = document;
      return builder;
    };

    const setEffectiveDate = (date) => {
      payload.newTransaction.EffectiveDate = date;
      return builder;
    };

    const setTransactionType = (customer) => {
      const transactionType = customer?.metafields?.nodes?.find(
        (m) => m.key == constants.Config.Metafield.Keys.CustomerType,
      )?.value;
      if (transactionType) {
        payload.newTransaction.TransactionType = transactionType;
      }
      return builder;
    };

    const setBuyer = (customer) => {
      const isWholesaleCustomer = mapper.isWholesaleCustomer(customer);
      let buyer = "";
      if (config.customerCodeUsage == "ALL") {
        buyer = mapper.getBuyerId(customer);
      }

      if (config?.customerCodeUsage == "WHOLESALE" && isWholesaleCustomer) {
        buyer = mapper.getBuyerId(customer);
      }

      if (buyer) {
        payload.newTransaction.Buyer = buyer;
      }

      return builder;
    };

    const setEntityCode = (customer) => {
      const entityCodeMapping = {
        "Federal Government": "A",
        "State Government": "B",
        "Tribal Government": "C",
        "Foreign Diplomat": "D",
        "Charitable/Exempt": "E",
        "Religious Organization": "F",
        Resale: "G",
        Agriculture: "H",
        "Industrial Prod/Manufacturers": "I",
        "Direct Pay": "J",
        "Direct Mail": "K",
        "Educational Org": "M",
        "Local Government": "N",
        "Commercial Aquaculture": "P",
        "Commercial Fishery": "Q",
        "Non-Resident": "R",
      };

      const customerEntityCode =
        customer?.metafields?.nodes?.find(
          (m) => m.key == "customer_entity_code",
        )?.value || null;

      payload.newTransaction.EntityUseCode =
        entityCodeMapping[customerEntityCode] || undefined;

      return builder;
    };

    const setUserData = (email) => {
      payload.newTransaction.UserData = email;
      return builder;
    };

    const addLine = (item, index) => {
      payload.newTransaction.TransactionLines.push({
        ...salesAndOriginAddress,
        ...destinationAddress,
        InvoiceLine: index + 1,
        UnitOfMeasure: config?.unitOfMeasure,
        NetUnits: item.quantity,
        BilledUnits: item.quantity,
        ProductCode: mapper.getProductCode(item),
        UnitPrice: item.effectivePrice,
        AlternateUnitPrice: mapper.getAlternateUnitPrice(item),
        CustomNumeric1: mapper.getManufacturerPrice(item),
        Currency: "USD",
      });
    };

    const addLines = (lines) => {
      lines.forEach(addLine);
      return builder;
    };

    const addFrightLine = (item) => {
      const ok = mapper.isFreightAllowed();
      if (ok && item?.amount > 0) {
        const len = payload.newTransaction.TransactionLines.length;
        payload.newTransaction.TransactionLines.push({
          ...salesAndOriginAddress,
          ...destinationAddress,
          Currency: "USD",
          UnitOfMeasure: config?.unitOfMeasure,
          NetUnits: item.quantity,
          BilledUnits: item.quantity,
          InvoiceLine: len + 1,
          ProductCode: item.sku,
          UnitPrice: item.amount,
          AlternateUnitPrice: item.amount,
        });
      }
      return builder;
    };

    const builder = {
      setDestinationAddress,
      setAdjustmentType,
      setTransactionId,
      setOrderNumber,
      setEffectiveDate,
      setTransactionType,
      setBuyer,
      setEntityCode,
      addLines,
      addFrightLine,
      setUserData,
      build: () => payload,
    };
    return builder;
  }
  return {
    init,
  };
})();
