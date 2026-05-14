import {
  FormLayout,
  Layout,
  Text,
  RadioButton,
  Button,
  Form,
  Page,
  BlockStack,
  InlineStack,
  Card,
  InlineGrid,
} from "@shopify/polaris";
import React, { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import RHFTextField from "../components/RHFTextField";
import RHFSelect from "../components/RHFSelect";
import Plus from "../components/SvgComponents/Plus";
import Minus from "../components/SvgComponents/Minus";
import { json, useFetcher, useLoaderData } from "@remix-run/react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { createError, safeParse } from "../common";
import { getCustomerCodeHelp } from "../utils";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const res = await prisma.store_settings.findFirst({
    where: {
      shop: session.shop,
    },
    select: {
      setting: true,
    },
  });

  let setting = {};
  if (res?.setting) {
    setting = safeParse(res.setting);
  }
  return json({ setting });
};

export const action = async ({ request }) => {
  try {
    const { session } = await authenticate.admin(request);
    const { _action, ...data } = await request.json();

    switch (_action) {
      case "PING": {
        const { environmentMode, companyId, username, password } = data;
        const url =
          environmentMode == "dev"
            ? "https://excisesbx.avalara.com/api/v1"
            : "https://excise.avalara.com/api/v1";
        const stringToEncode = `${username}:${password}`;
        const token = Buffer.from(stringToEncode).toString("base64");
        const res = await fetch(url + "/Utilities/Ping", {
          headers: {
            Authorization: `Basic ${token}`,
            "x-company-id": companyId,
          },
        }).then((r) => r.json());

        return json({
          success: res?.authenticated || false,
          message: res?.authenticated ? "Ping Successful" : "Ping Failed",
        });
      }
      case "SAVE": {
        const now = new Date().toISOString();
        await prisma.store_settings.upsert({
          where: { shop: session.shop || 0 },
          create: {
            shop: session.shop,
            setting: JSON.stringify(data),
            updatedAt: now,
          },
          update: {
            setting: JSON.stringify(data),
            updatedAt: now,
          },
        });
        return json({
          success: true,
          message: "Settings updated successfully!!",
        });
      }

      default:
        throw createError({ message: "Unsupported action", code: 500 });
    }
  } catch (err) {
    console.log(err);
    return json({ status: "error", message: err.message }, { status: 500 });
  }
};

const defaultValues = {
  environmentMode: "dev",
  titleTransferCode: "",
  transactionType: "",
  sourceSystem: "",
  unitOfMeasure: "",
  buyerId: "",
  customerCodeUsage: "",
  sellerId: "",
  _action: null,
  devSettings: {
    username: "",
    password: "",
    companyId: "",
  },
  prodSettings: {
    username: "",
    password: "",
    companyId: "",
  },
  originAddress: {
    address: "",
    city: "",
    zip: "",
    county: "",
    jurisdiction: "",
    countryCode: "",
  },
  salesAddress: {
    address: "",
    city: "",
    zip: "",
    county: "",
    jurisdiction: "",
    countryCode: "",
  },
  customItems: [{ type: "string", propName: "", propValue: "" }],
};

const addressSchema = yup.object().shape({
  address: yup.string().trim().trim().required("Address is required."),
  city: yup.string().trim().required("City is required."),
  zip: yup.string().trim().required("Zip code is required."),
  county: yup.string().trim().required("County is required."),
  jurisdiction: yup.string().trim().required("Jurisdiction is required."),
  countryCode: yup.string().trim().required("Country Code is required."),
});

const envSettingsSchema = yup.object().shape({
  username: yup.string().trim().required("Username is required."),
  password: yup.string().trim().required("Password is required."),
  companyId: yup.string().trim().required("Company ID is required."),
});

const schema = yup.object().shape({
  devSettings: envSettingsSchema.required(),
  prodSettings: envSettingsSchema.required(),
  environmentMode: yup.string().trim().required(),
  sourceSystem: yup.string().trim().required("Source system is required."),
  titleTransferCode: yup
    .string()
    .trim()
    .required("Title transfer code is required."),
  transactionType: yup
    .string()
    .trim()
    .required("Transaction Type is required."),
  unitOfMeasure: yup.string().trim().required("Unit of Measure is required."),
  buyerId: yup.string().trim().required("Buyer Id is required."),
  sellerId: yup.string().trim().required("Seller Id is required."),
  customerCodeUsage: yup.string().trim(),
  originAddress: addressSchema.required(),
  salesAddress: addressSchema.required(),
  _action: yup.string().nullable().notRequired(),
  customItems: yup.array().of(
    yup.object().shape({
      type: yup.string().trim().optional().notRequired(),
      propName: yup.string().trim().optional().nullable().notRequired(),
      propValue: yup.lazy((value) => {
        if (value && (value.type === "string" || value.type === "number")) {
          return yup[value.type]().trim().nullable().notRequired();
        }
        return yup.mixed().nullable().notRequired();
      }),
    }),
  ),
});

const Settings = () => {
  const data = useLoaderData();
  const fetcher = useFetcher();
  const setting = data?.setting;

  const { control, handleSubmit, watch, setValue, trigger } = useForm({
    mode: "all",
    defaultValues: { ...defaultValues, ...setting },
    resolver: yupResolver(schema),
  });

  const {
    fields: customFields,
    append,
    remove,
  } = useFieldArray({
    control,
    name: "customItems",
  });

  const {
    environmentMode,
    customerCodeUsage,
    customItems: customItemsWatch,
    _action,
    ...rest
  } = watch();
  const isPinging = fetcher.state == "submitting" && _action == "PING";
  const isSaving = fetcher.state == "submitting" && _action == "SAVE";

  const handleTestAPI = async () => {
    const targetEnv = `${environmentMode}Settings`;
    const isValid = await trigger(targetEnv, { shouldFocus: true });
    if (!isValid) return;

    setValue("_action", "PING");
    const data = {
      environmentMode,
      ...rest[targetEnv],
      _action: "PING",
    };
    fetcher.submit(data, { method: "POST", encType: "application/json" });
  };

  const onSubmit = (submitData) => {
    setValue("_action", "SAVE");
    fetcher.submit(
      { ...submitData, _action: "SAVE" },
      {
        method: "POST",
        encType: "application/json",
      },
    );
  };

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data) {
      shopify.toast.show(fetcher.data.message, {
        isError: !fetcher.data.success,
      });
    }
  }, [fetcher.state, fetcher.data]);

  return (
    <Page fullWidth>
      <Form preventDefault method="POST" onSubmit={handleSubmit(onSubmit)}>
        <BlockStack vertical gap="500">
          <Layout>
            <Layout.Section>
              <Card>
                <Text as="p" fontWeight="bold" variant="headingMd">
                  🔗 Avalara API Account Integration
                </Text>
                <p style={{ marginTop: "0.5rem" }}>
                  Fill in Avalara account's credentials with company id to
                  connect the app with Avalara system.
                </p>
                <br />
                <FormLayout>
                  <FormLayout.Group>
                    <RHFTextField
                      control={control}
                      name="devSettings.companyId"
                      id="devSettings.companyId"
                      label="Company ID (Development)"
                    />
                    <RHFTextField
                      control={control}
                      name="devSettings.username"
                      id="devSettings.username"
                      label="API Username (Development)"
                    />
                    <RHFTextField
                      control={control}
                      name="devSettings.password"
                      id="devSettings.password"
                      label="API Password (Development)"
                      type="password"
                      toggleType
                    />
                  </FormLayout.Group>

                  <hr
                    style={{
                      margin: "1rem 0 0",
                      borderTop: "2px dashed #ddd",
                    }}
                  />

                  <FormLayout.Group>
                    <RHFTextField
                      control={control}
                      name="prodSettings.companyId"
                      id="prodSettings.companyId"
                      label="Company ID (Production)"
                    />
                    <RHFTextField
                      control={control}
                      name="prodSettings.username"
                      id="prodSettings.username"
                      label="API Username (Production)"
                    />
                    <RHFTextField
                      control={control}
                      name="prodSettings.password"
                      id="prodSettings.password"
                      label="API Password (Production)"
                      type="password"
                      toggleType
                    />
                  </FormLayout.Group>
                  <InlineGrid columns={3} gap={300}>
                    <RHFTextField
                      control={control}
                      name="sourceSystem"
                      id="sourceSystem"
                      label="Source System"
                    />
                  </InlineGrid>
                  <InlineStack gap={300} blockAlign="center">
                    <Text>App Environment Mode: </Text>
                    <RadioButton
                      label="Development"
                      checked={environmentMode == "dev"}
                      value="dev"
                      onChange={() => setValue("environmentMode", "dev")}
                      id="dev"
                      name="environmentMode"
                    />
                    <RadioButton
                      label="Production"
                      id="prod"
                      onChange={() => setValue("environmentMode", "prod")}
                      checked={environmentMode == "prod"}
                      value="prod"
                      name="environmentMode"
                    />
                  </InlineStack>
                  <Button
                    size="medium"
                    onClick={() => handleTestAPI()}
                    loading={isPinging}
                  >
                    Test{" "}
                    {environmentMode == "dev" ? "Development" : "Production"}{" "}
                    API
                  </Button>
                </FormLayout>
              </Card>
            </Layout.Section>
          </Layout>
          <Layout>
            <Layout.Section>
              <Card>
                <Text as="p" fontWeight="bold" variant="headingMd">
                  ⚙️ Fallback / Default values for Tax API
                </Text>
                <p style={{ marginTop: "0.5rem" }}>
                  This values will be used as a fallback for Excise Tax
                  calculation API in case of products are not synced with
                  Avalara.
                </p>
                <br />
                <FormLayout>
                  <FormLayout.Group>
                    <RHFSelect
                      control={control}
                      id="titleTransferCode"
                      name="titleTransferCode"
                      label="Title Transfer Code"
                      options={[
                        { label: "Title Transfer Code", value: "" },
                        { label: "DEST", value: "DEST" },
                        { label: "ORIG", value: "ORIG" },
                      ]}
                    />
                    <RHFSelect
                      control={control}
                      id="transactionType"
                      name="transactionType"
                      label="Transaction Type"
                      options={[
                        { label: "Transaction Type", value: "" },
                        { label: "DIRECT", value: "DIRECT" },
                        { label: "RETAIL", value: "RETAIL" },
                        { label: "WHOLESALE", value: "WHOLESALE" },
                      ]}
                    />
                    <RHFTextField
                      control={control}
                      name="unitOfMeasure"
                      id="unitOfMeasure"
                      label="Unit Of Measure"
                    />
                  </FormLayout.Group>
                  <FormLayout.Group>
                    <InlineGrid gap="300" columns={{ xs: 1, md: 2, lg: 3 }}>
                      <RHFTextField
                        control={control}
                        name="buyerId"
                        id="buyerId"
                        label="Buyer ID"
                      />
                      <RHFSelect
                        control={control}
                        id="customerCodeUsage"
                        name="customerCodeUsage"
                        label="Customer Mapping"
                        helpText={getCustomerCodeHelp(customerCodeUsage)}
                        options={[
                          { label: "None", value: "" },
                          {
                            label: "Wholesale Customers Only",
                            value: "WHOLESALE",
                          },
                          { label: "All Customers", value: "ALL" },
                        ]}
                      />
                      <RHFTextField
                        control={control}
                        name="sellerId"
                        id="sellerId"
                        label="Seller ID"
                      />
                    </InlineGrid>
                  </FormLayout.Group>
                </FormLayout>
              </Card>
            </Layout.Section>
          </Layout>
          <Layout>
            <Layout.Section>
              <Card>
                <Text as="p" fontWeight="bold" variant="headingMd">
                  🌐 Origin Address
                </Text>
                <br />
                <FormLayout>
                  <FormLayout.Group>
                    <RHFTextField
                      control={control}
                      name="originAddress.address"
                      id="originAddress.address"
                      label="Address"
                    />
                    <RHFTextField
                      control={control}
                      name="originAddress.county"
                      id="originAddress.county"
                      label="County"
                    />
                    <RHFTextField
                      control={control}
                      name="originAddress.jurisdiction"
                      id="originAddress.jurisdiction"
                      label="Jurisdiction"
                    />
                  </FormLayout.Group>
                  <FormLayout.Group>
                    <RHFTextField
                      control={control}
                      name="originAddress.city"
                      id="originAddress.city"
                      label="City"
                    />
                    <RHFTextField
                      control={control}
                      name="originAddress.countryCode"
                      id="originAddress.countryCode"
                      label="Country Code"
                    />
                    <RHFTextField
                      control={control}
                      name="originAddress.zip"
                      id="originAddress.zip"
                      label="Zip Code"
                    />
                  </FormLayout.Group>
                </FormLayout>
              </Card>
            </Layout.Section>
          </Layout>
          <Layout>
            <Layout.Section>
              <Card>
                <Text as="p" fontWeight="bold" variant="headingMd">
                  💰 Sales Address
                </Text>
                <br />
                <FormLayout>
                  <FormLayout.Group>
                    <RHFTextField
                      control={control}
                      name="salesAddress.address"
                      id="salesAddress.address"
                      label="Address"
                    />
                    <RHFTextField
                      control={control}
                      name="salesAddress.county"
                      id="salesAddress.county"
                      label="County"
                    />
                    <RHFTextField
                      control={control}
                      name="salesAddress.jurisdiction"
                      id="salesAddress.jurisdiction"
                      label="Jurisdiction"
                    />
                  </FormLayout.Group>
                  <FormLayout.Group>
                    <RHFTextField
                      control={control}
                      name="salesAddress.city"
                      id="salesAddress.city"
                      label="City"
                    />
                    <RHFTextField
                      control={control}
                      name="salesAddress.countryCode"
                      id="salesAddress.countryCode"
                      label="Country Code"
                    />
                    <RHFTextField
                      control={control}
                      name="salesAddress.zip"
                      id="salesAddress.zip"
                      label="Zip Code"
                    />
                  </FormLayout.Group>
                </FormLayout>
              </Card>
            </Layout.Section>
          </Layout>
          <Layout>
            <Layout.Section>
              <Card>
                <Text as="p" fontWeight="bold" variant="headingMd">
                  📁 AvaTax Custom Information
                </Text>
                <p style={{ marginTop: "0.5rem" }}>
                  Note that custom information will be used the AvaTax API only
                  if values are not empty.
                </p>
                <br />
                <FormLayout>
                  {customFields.map((cf, index) => {
                    return (
                      <FormLayout.Group key={cf.id}>
                        <InlineStack
                          align="start"
                          gap="300"
                          blockAlign="center"
                        >
                          <RHFSelect
                            control={control}
                            name={`customItems.${index}.type`}
                            id={`customItems.${index}.type`}
                            onChange={() =>
                              setValue(`customItems.${index}.propValue`, "")
                            }
                            options={[
                              { label: "String", value: "string" },
                              { label: "Numeric", value: "number" },
                            ]}
                          />
                          <RHFTextField
                            control={control}
                            name={`customItems.${index}.propName`}
                            id={`customItems.${index}.propName`}
                            placeholder="Property Name"
                            autoComplete="off"
                          />
                          <RHFTextField
                            control={control}
                            type={
                              !customItemsWatch ||
                              customItemsWatch[index].type == "string"
                                ? "text"
                                : "number"
                            }
                            placeholder="Property Value"
                            name={`customItems.${index}.propValue`}
                            id={`customItems.${index}.propValue`}
                            autoComplete="off"
                          />
                          <Button
                            variant="plain"
                            icon={
                              index === customFields.length - 1 ? (
                                <Plus height="30" width="30" />
                              ) : (
                                <Minus height="30" width="30" />
                              )
                            }
                            onClick={() => {
                              if (index === customFields.length - 1) {
                                append({
                                  type: "string",
                                  propName: "",
                                  propValue: "",
                                });
                              } else {
                                remove(index);
                              }
                            }}
                          />
                        </InlineStack>
                      </FormLayout.Group>
                    );
                  })}
                </FormLayout>
              </Card>
            </Layout.Section>
          </Layout>
          <BlockStack inlineAlign="center">
            <Button
              loading={isSaving}
              submit
              variant="primary"
              size="large"
              tone="success"
            >
              Save
            </Button>
          </BlockStack>
        </BlockStack>
        <br />
      </Form>
    </Page>
  );
};

export default Settings;
