import { createError, safeParse } from "../common";
import prisma from "../db.server";

export default {
  getAvalaraConfig: async (shop) => {
    const storeConfigResponse = await prisma.store_settings.findFirst({
      where: { shop },
    });

    if (!storeConfigResponse?.setting) {
      throw createError({
        name: "AvalaraConfigNot",
        message: "Avalara configuration is not defined",
      });
    }

    const config = safeParse(storeConfigResponse.setting);
    if (!config) {
      throw createError({
        name: "InvalidAvalaraConfig",
        message: "Avalara configuration is not a valid json.",
      });
    }

    return config;
  },
};
