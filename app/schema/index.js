import Joi from "joi";

export const taxQuoteSchema = Joi.object({
  email: Joi.string().email().optional(),
  phone: Joi.string().optional(),
  shippingAddress: Joi.object({
    address1: Joi.string().required().allow(""),
    address2: Joi.string().optional().allow(""),
    city: Joi.string().required().allow(""),
    countryCode: Joi.string().required(),
    provinceCode: Joi.string().required(),
    zip: Joi.string().required(),
  }).required(),
  frightItem: Joi.object({
    amount: Joi.number().min(0).required(),
    sku: Joi.string().required(),
    quantity: Joi.number().min(0).required(),
  }).optional(),
  products: Joi.array()
    .items(
      Joi.object({
        quantity: Joi.number().required(),
        id: Joi.string().required(),
        effectivePrice: Joi.number().min(0).required(),
      }),
    )
    .min(1)
    .required(),
  token: Joi.string().required(),
}).options({ abortEarly: false, allowUnknown: true });

export const customerMetafieldSchema = Joi.object({
  customerId: Joi.string().required(),
  metafieldId: Joi.string().allow(null).optional(),
  value: Joi.string().required(),
}).options({ abortEarly: false, allowUnknown: true });

export const testAvalaraAPISchema = Joi.object({
  username: Joi.string().required(),
  password: Joi.string().required(),
  companyId: Joi.string().required(),
  environmentMode: Joi.string().required(),
}).options({ abortEarly: false });

export const validateSchema = async (schema, payload) => {
  try {
    await schema.validateAsync(payload);
  } catch (err) {
    const transformedErr = err.details?.map((d) => ({
      message: d.message,
      key: d.context.key,
    }));
    console.log(transformedErr);
    return transformedErr;
  }
};
