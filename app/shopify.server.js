import "@shopify/shopify-app-remix/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  shopifyApp,
} from "@shopify/shopify-app-remix/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import { restResources } from "@shopify/shopify-api/rest/admin/2024-07";
import prisma from "./db.server";
import constants from "./common/constants";
import {
  addConfigProductsAndPublish,
  checkAndRegisterMetafield,
} from "./utils";

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: "2024-10",
  scopes: process.env.SCOPES?.split(","),
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  sessionStorage: new PrismaSessionStorage(prisma),
  distribution: AppDistribution.AppStore,
  restResources,
  future: {
    unstable_newEmbeddedAuthStrategy: true,
  },
  hooks: {
    afterAuth: async ({ session, admin }) => {
      console.log("After Auth called");
      if (!session) {
        console.log(constants.Messages.Metafield.SKIP_REGISTRATION);
        return;
      }

      const metafieldsToRegister = [
        {
          ownerType:
            constants.Config.MetafieldDefinitions.OwnerTypes.PRODUCT_VARIANT,
          namespace: constants.Config.Avalara.NAMESPACE,
          key: constants.Config.Metafield.Keys.AlternateUnitPrice,
          name: constants.Config.Titles.ALTERNATE_UNIT_PRICE,
          type: "number_decimal",
          validations: [
            {
              name: "min",
              value: "0.0",
            },
          ],
        },
        {
          ownerType: constants.Config.MetafieldDefinitions.OwnerTypes.PRODUCT,
          namespace: constants.Config.Avalara.NAMESPACE,
          key: constants.Config.Metafield.Keys.AlternateUnitPrice,
          name: constants.Config.Titles.ALTERNATE_UNIT_PRICE,
          type: "number_decimal",
          validations: [
            {
              name: "min",
              value: "0.0",
            },
          ],
        },
        {
          ownerType: constants.Config.MetafieldDefinitions.OwnerTypes.PRODUCT,
          namespace: constants.Config.Avalara.NAMESPACE,
          key: constants.Config.Metafield.Keys.UnitOfMeasure,
          name: constants.Config.Titles.UNIT_OF_MEASURE,
          type: "single_line_text_field",
          validations: [
            {
              name: "choices",
              value: '["PAK", "ML", "GRM", "OZ"]',
            },
          ],
        },
        {
          ownerType: constants.Config.MetafieldDefinitions.OwnerTypes.CUSTOMER,
          namespace: constants.Config.Avalara.NAMESPACE,
          key: constants.Config.Metafield.Keys.CustomerType,
          name: constants.Config.Titles.CUSTOMER_TYPE,
          type: "single_line_text_field",
          validations: [
            {
              name: "choices",
              value: '["DIRECT", "WHOLESALE", "RETAIL"]',
            },
          ],
        },
        {
          ownerType: constants.Config.MetafieldDefinitions.OwnerTypes.CUSTOMER,
          namespace: constants.Config.Avalara.NAMESPACE,
          key: constants.Config.Metafield.Keys.CustomerEntityCode,
          name: constants.Config.Titles.CUSTOMER_ENTITY_CODE,
          type: "single_line_text_field",
          validations: [
            {
              name: "choices",
              value:
                '["Federal Government", "State Government", "Tribal Government", "Foreign Diplomat", "Charitable/Exempt", "Religious Organization", "Resale", "Agriculture", "Industrial Prod/Manufacturers", "Direct Pay", "Direct Mail", "Educational Org", "Local Government", "Commercial Aquaculture", "Commercial Fishery", "Non-Resident"]',
            },
          ],
        },
      ];

      const metafieldPromises = metafieldsToRegister.map((m) => {
        return checkAndRegisterMetafield(admin, m);
      });

      await Promise.allSettled(metafieldPromises);
      await addConfigProductsAndPublish(admin);
    },
  },
  ...(process.env.SHOP_CUSTOM_DOMAIN
    ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
    : {}),
});

export default shopify;
export const apiVersion = ApiVersion.July24;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;
