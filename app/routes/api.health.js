import { cors } from "remix-utils/cors";
import { json } from "@remix-run/node";

export const loader = async ({ request }) => {
  return cors(
    request,
    json({
      success: true,
    }),
  );
};
