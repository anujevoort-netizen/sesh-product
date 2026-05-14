import { json } from "@remix-run/node";
import { Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import { InlineStack, Text } from "@shopify/polaris";
import generalStyles from "../styles/style.css?url";
import { authenticate } from "../shopify.server";
import { version } from '../../package.json';

export const links = () => [
  { rel: "stylesheet", href: polarisStyles },
  { rel: "stylesheet", href: generalStyles },
];

export const loader = async ({ request }) => {
  await authenticate.admin(request);

  return json({ apiKey: process.env.SHOPIFY_API_KEY || "" });
};

export default function App() {
  const { apiKey } = useLoaderData();

  return (
    <AppProvider isEmbeddedApp apiKey={apiKey}>
      <NavMenu>
        <Link to="/app" rel="home">
          🏠 Home
        </Link>
        <Link to="/app">🏠 Home</Link>
        <Link to="/app/settings">⚙️ AvaTax Settings</Link>
        <Link to="/app/customers">👥 Customers</Link>
        <Link to="/app/about-us">🏢 About Us</Link>
      </NavMenu>
      <div className="layout_wrapper">
        <Outlet />
        <InlineStack align="center" blockAlign="center" gap="200">
          <Text>Powered By</Text>
          <img
            src="https://www.evoortsolutions.com/assets/v3/images/logo.png"
            alt="Evoort Solutions"
            className="footer_img--logo"
            width={100}
            height={40}
          />
          <Text color="subdued">
            &copy; {new Date().getFullYear()} All rights reserved.
          </Text>
          <Text tone="subdued">(Version: v{version})</Text>
        </InlineStack>
      </div>
    </AppProvider>
  );
}

// Shopify needs Remix to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
