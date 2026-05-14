import {
  DescriptionList,
  Layout,
  Card,
  BlockStack,
  List,
  Text,
  Page,
  InlineStack,
  Button,
} from "@shopify/polaris";
import Expandable from "../components/Expandable";
import Plus from "../components/SvgComponents/Plus";
import Minus from "../components/SvgComponents/Minus";

const faqs = [
  {
    question:
      "How can I set the transaction type or customer type from the app settings?",
    answers: {
      connector:
        "To set the transaction type or customer type, follow these steps:",
      bullets: [
        "Open the App and navigate to the Customers Page.",
        "You'll see a list of customers along with a dropdown to select their customer type (Direct or Wholesale).",
        "To change the customer type or transaction type, choose the appropriate customer type from the dropdown.",
        "Click the update button to apply the changes.",
      ],
    },
  },
  {
    question:
      "What's the process to test the connection between Shopify and my Avalara account?",
    answers: {
      connector:
        "To test the connection between Shopify and your Avalara account, follow these steps:",
      bullets: [
        "Open the App and go to Settings.",
        "Find the 'Avalara API Account Integration' section.",
        "Enter your API username, API password, and Company ID for both your sandbox and production Avalara accounts.",
        "To test the production account, choose 'Production' and click 'Test Production API'.",
        "If the credentials are correct, you'll receive a 'Ping Successful' notification; otherwise, it will show 'Ping Failed.'",
      ],
    },
  },
  {
    question:
      "What default values can I set on the settings page for use in orders?",
    answers: {
      connector:
        "On the settings page, you can set the following default values for orders:",
      bullets: [
        "Title Transfer Code",
        "Default Transaction Type",
        "Unit Of Measure",
        "Buyer ID",
        "Seller ID",
      ],
    },
  },
  {
    question:
      "How can I set values in 'AvaTax Custom Information' on the settings page, and how are they used in the API? ",
    answers: {
      connector: "To set values in 'AvaTax Custom Information':",
      bullets: [
        "Specify the property type (String or Numeric)",
        "Enter the property name and its corresponding value",
        "These settings are meant for future integration and aren't required at the moment.",
      ],
    },
  },
  {
    question: "How is the transaction type determined for guest customers? ",
    answers: {
      bullets: [
        "If a customer doesn't exist or hasn't been assigned a customer type, the system will use the value set in the settings page when processing an order from a guest customer",
      ],
    },
  },
  {
    question:
      "What is the default Buyer ID on the settings page, and when does the system use it?",
    answers: {
      bullets: [
        "The default Buyer ID on the settings page is used when a guest customer attempts to place an order. Since guest customers lack a specific customer ID, the system uses the default Buyer ID from the settings.",
      ],
    },
  },
  {
    question: "What is the unit of measure, and where can I set these values?",
    answers: {
      connector:
        "The unit of measure can be set at both the default order level from the settings page and for individual products on the Shopify product page",
      bullets: [
        "If not set for a specific product, the system will use the default value from the settings.",
      ],
    },
  },
  {
    question:
      "What is the Alternate Unit Price, and where can I set these values?",
    answers: {
      connector:
        "The Alternate Unit Price can be set on the products page and variants page in Shopify. This value helps calculate excise tax if available",
      bullets: [
        "If not provided, the system falls back to using the product/variant price.",
      ],
    },
  },
  {
    question:
      "How can I check errors for orders that failed to add excise tax during the transaction?",
    answers: {
      connector: "To check errors for such orders",
      bullets: [
        "Navigate to the App's Home section.",
        "You'll see a list of recent orders with an errors column.",
        "Hover over the error icon to read the full error description for that order.",
        "Additionally, check the 'Address integrity' column to identify errors due to address changes during cart and checkout.",
        "You can filter orders based on errors and warnings and export them as CSV or Excel files.",
      ],
    },
  },
  {
    question: "Where can I find information about the app or get support?",
    answers: {
      connector: "For app information and support:",
      bullets: [
        "Go to the App's About Us page to access documentation.",
        "If you need assistance or want to report a bug, find the chat icon in the bottom right corner of the screen.",
      ],
    },
  },
];

const AboutUs = () => {
  return (
    <Page fullWidth>
      <Layout>
        <Layout.Section variant="oneHalf">
          <Card>
            <div className="contact_us--header">
              <h3>WhatsApp</h3>
              <img
                width={30}
                height={30}
                src="https://cdn-icons-png.flaticon.com/512/174/174879.png"
                alt="WhatsApp Logo"
              />
            </div>
            <p className="text-gray">
              Need help? Don't worry. Chat with us on Whatsapp for any queries.
            </p>
            <InlineStack align="end">
              <Button>Start Chat</Button>
            </InlineStack>
          </Card>
        </Layout.Section>
        <Layout.Section oneHalf>
          <Card>
            <div className="contact_us--header">
              <h3>Email</h3>
              <img
                width={30}
                height={30}
                src="https://cdn-icons-png.flaticon.com/512/5968/5968534.png"
                alt="Gmail Logo"
              />
            </div>
            <p className="text-gray">
              Drop an email to us if you have any questions.
            </p>
            <InlineStack align="end">
              <Button>Email Us</Button>
            </InlineStack>
          </Card>
        </Layout.Section>
      </Layout>
      <br />
      <BlockStack gap="500">
        <Layout sectioned>
          <Card>
            <Text fontWeight="bold" variant="headingMd">
              ❓ FAQs
            </Text>
            <br />
            <BlockStack gap="300">
              {faqs.map((f, i) => {
                return (
                  <Expandable
                    key={`faq-${i}`}
                    id="basic-collapsible"
                    iconClosed={<Plus width="26" height="26" fill="#007958" />}
                    iconExpanded={
                      <Minus width="26" height="26" fill="#007958" />
                    }
                    title={f.question}
                  >
                    {f.answers.connector && <Text>{f.answers.connector}</Text>}
                    <List>
                      {f.answers.bullets.map((b, b_index) => (
                        <List.Item key={`faq-${i}-bullet-${b_index}`}>
                          {b}
                        </List.Item>
                      ))}
                    </List>
                  </Expandable>
                );
              })}
              <Expandable
                id="basic-collapsible"
                iconClosed={<Plus width="26" height="26" fill="#007958" />}
                iconExpanded={<Minus width="26" height="26" fill="#007958" />}
                title="How can I view the breakdown of excise tax in an order when multiple products are purchased?"
              >
                <BlockStack>
                  <Text>
                    To see the breakdown of excise tax for multiple products in
                    an order, you have two options
                  </Text>
                  <p style={{ textDecoration: "underline" }}>
                    Via Shopify Order Page:
                  </p>
                  <List>
                    <List.Item>
                      Access the Shopify order page directly and open the
                      relevant order.
                    </List.Item>
                    <List.Item>
                      Within the order details, you will find a section
                      displaying the details of each product in the order,
                      including 'Additional tax'.
                    </List.Item>
                    <List.Item>
                      The 'Additional tax' shown for each product represents the
                      excise tax specific to that product within the order.
                    </List.Item>
                  </List>
                  <p style={{ textDecoration: "underline" }}>Using the App:</p>
                  <List>
                    <List.Item>Navigate to the App's Home section.</List.Item>
                    <List.Item>
                      Locate the order you're interested in and click on its
                      order number.
                    </List.Item>
                    <List.Item>
                      In the order view, you will find the 'Additional tax'
                      information associated with each product within the order.
                    </List.Item>
                    <List.Item>
                      The 'Additional tax' shown for each product represents the
                      excise tax specific to that product within the order.
                    </List.Item>
                  </List>
                </BlockStack>
              </Expandable>
            </BlockStack>
          </Card>
        </Layout>

        <Layout sectioned>
          <Expandable
            id="section_prerequisites"
            iconClosed={<Plus width="26" height="26" fill="#007958" />}
            iconExpanded={<Minus width="26" height="26" fill="#007958" />}
            title="🛠️ Prerequisites"
            titleClass="text-bold"
          >
            <BlockStack gap="500" spacing="baseTight">
              <p style={{ textDecoration: "underline" }}>
                We require 2 website URLs as follows:
              </p>
              <List>
                <List.Item>
                  Shopify Sandbox System URL - xxx.myshopify.com (Partner access
                  request will be sent to store admin to approve access.)
                </List.Item>
                <List.Item>
                  Shopify Live System URL - xxx.myshopify.com (Partner access
                  request will be sent to store admin to approve access.)
                </List.Item>
              </List>
              <p style={{ textDecoration: "underline" }}>
                Avalara Excise engine API credentials and username should be in
                the below format:
              </p>
              <List>
                <List.Item>ES_xxxxx_ATE_Live for Live System</List.Item>
                <List.Item>ES_xxxxx_ATE_SandBox for SandBox</List.Item>
                <List.Item>
                  Here, xxxxx could be company/website name.
                </List.Item>
              </List>
              <p style={{ textDecoration: "underline" }}>
                A company ID from Avalara Excise Engine.
              </p>
              <p style={{ textDecoration: "underline" }}>
                Avalara AVATAX - sales tax engine production and sandbox account
              </p>
              <List>
                <List.Item>
                  This is just for testing purposes - to know how sales tax is
                  reflecting in AVATAX account if Avalara Sales Tax app is also
                  enabled.
                </List.Item>
              </List>
            </BlockStack>
          </Expandable>
        </Layout>

        <Layout sectioned>
          <Expandable
            id="section_installation"
            iconClosed={<Plus width="26" height="26" fill="#007958" />}
            iconExpanded={<Minus width="26" height="26" fill="#007958" />}
            titleClass="text-bold"
            title="🔧 Installation"
          >
            <List>
              <List.Item>
                <span>
                  Evoort Team will install a custom app on the
                  sandbox/development store first.
                </span>
                <br />
                <span style={{ lineHeight: 2.25 }}>
                  This will auto create 3 metafields in shopify store -
                </span>
                <List type="number">
                  <List.Item>
                    Alternate Unit Price for Products (Decimal)
                  </List.Item>
                  <List.Item>
                    Alternate Unit Price for Variants (Decimal)
                  </List.Item>
                  <List.Item>
                    Unit Of Measure for Products (Dropdown: PAK/ML/GRM/OZ)
                  </List.Item>
                </List>
              </List.Item>
              <List.Item>
                Evoort team will set up the same theme from production on the
                sandbox store to do custom development changes to match the look
                and feel of a theme.
              </List.Item>
              <List.Item>
                Evoort team will make changes to Order Email, Packing Slip to
                display excise tax properly.
              </List.Item>
              <List.Item>Evoort team will test the system.</List.Item>
              <List.Item>
                Evoort team will get approval from the store owner to implement
                it on a production website.
              </List.Item>
              <List.Item>
                Evoort team will install everything on production website after
                approval.
              </List.Item>
              <List.Item>
                Evoort team will provide a user guide, documentation and ticket
                system for support.
              </List.Item>
            </List>
          </Expandable>
        </Layout>

        <Layout sectioned>
          <Expandable
            id="section_about_app"
            iconClosed={<Plus width="26" height="26" fill="#007958" />}
            iconExpanded={<Minus width="26" height="26" fill="#007958" />}
            titleClass="text-bold"
            title="📘 About App"
          >
            <DescriptionList
              items={[
                {
                  term: <Text variant="headingLg">Orders</Text>,
                  description: (
                    <BlockStack gap="500">
                      <Text>
                        Admin can see the orders with excise tax collected.
                      </Text>
                      <Text>
                        Admin can see the errors/warnings for each order, can
                        see if address is mismatched.
                      </Text>
                      <Text>
                        Admin can filter orders based on warnings or errors.
                      </Text>
                      <img
                        src="../orders_email.png"
                        width="100%"
                        alt="screenshot of the orders page"
                      />
                      <Text>
                        Admin can Export orders with excise tax and error
                        details by multiple options as shown below:
                      </Text>
                      <img
                        src="../orders_export.png"
                        width="100%"
                        alt="screenshot of the orders export functionality"
                      />
                    </BlockStack>
                  ),
                },
                {
                  term: <Text variant="headingLg">AvaTax Settings</Text>,
                  description: (
                    <BlockStack gap="500">
                      <Text>
                        Admin can set Avalara credentials and default
                        configuration needed for Transaction/Order API.
                      </Text>
                      <Text>
                        Admin can test connection using 'Test Development API /
                        Test Production API' Button (As shown in below:
                        screenshot)
                      </Text>
                      <img
                        src="../settings_full.png"
                        width="100%"
                        alt="screenshot of the settings page"
                      />
                      <Text>
                        Admin Can set default values such as Title Transfer
                        Code, Default Customer Type (Transaction Type), Unit of
                        Measure, Default Buyer ID & Seller ID for Transaction
                        API as below:
                      </Text>
                      <img
                        src="../settings_fallback_values.png"
                        width="100%"
                        alt="screenshot of the fallback values of settings page"
                      />
                      <Text>
                        Admin can set Origin & Sales Address for Transaction
                        API:
                      </Text>
                      <img
                        src="../settings_addresses.png"
                        width="100%"
                        alt="screenshot of the addresses of settings page"
                      />
                      <Text>
                        Admin can set Custom information for future
                        implementation in API:
                      </Text>
                      <Text color="warning" fontWeight="semibold">
                        custom information will be used the AvaTax API only if
                        values are not empty.
                      </Text>
                      <img
                        src="../settings_custom_info.png"
                        width="100%"
                        alt="screenshot of the custom information on settings page"
                      />
                    </BlockStack>
                  ),
                },
                {
                  term: <Text variant="headingLg">Customers</Text>,
                  description: (
                    <BlockStack gap="500">
                      <Text>
                        Admin can set DIRECT/WHOLESALE/RETAIL - a customer type
                        (transaction type) for every customer.
                      </Text>
                      <img
                        src="../customers_full.png"
                        width="100%"
                        alt="screenshot of the customers page"
                      />
                    </BlockStack>
                  ),
                },
                {
                  term: <Text variant="headingLg">Products</Text>,
                  description: (
                    <BlockStack gap="500">
                      <Text>
                        Currently not available, So cannot manage from shopify
                        APP. Store owner has to make changes related to
                        alternate product and tobacco product attributes
                        directly into Avalara.
                      </Text>
                      <Text>
                        Admin can set alternate unit price and Unit of Measure
                        at product level by going to the product page in
                        shopify.
                      </Text>
                      <Text fontWeight="semibold" color="warning">
                        Fallback value for alternate unit price is 'Price of
                        that product'.
                      </Text>
                      <Text fontWeight="semibold" color="warning">
                        Fallback value for Unit Of Measure is from Settings page
                        in APP admin.
                      </Text>
                      <Text>
                        Admin can set alternate unit price at Variant level by
                        going to the variant page in shopify.
                      </Text>
                      <img
                        src="../variants_alternate_unit_price.png"
                        width="100%"
                        alt="screenshot of the variant page showing metafields"
                      />
                    </BlockStack>
                  ),
                },
                {
                  term: <Text variant="headingLg">Others</Text>,
                  description: (
                    <BlockStack gap="500">
                      <Text>
                        When Order is created, AvaTax is added as a custom Item,
                        However, when packaging slip or an email confirmation is
                        sent, that Tax Item is moved to the summary as displayed
                        below:
                      </Text>
                      <img
                        src="../orders_email.png"
                        alt="screenshot of an email"
                      />
                      <img
                        src="../orders_slip.png"
                        alt="screenshot of order packaging slip"
                      />
                    </BlockStack>
                  ),
                },
              ]}
            />
          </Expandable>
        </Layout>
      </BlockStack>
    </Page>
  );
};

export default AboutUs;
