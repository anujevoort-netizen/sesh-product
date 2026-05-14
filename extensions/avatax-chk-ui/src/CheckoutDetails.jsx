import {
  Icon,
  InlineStack,
  Spinner,
  Text,
  Pressable,
  Popover,
  View,
  TextBlock,
  Grid,
  ScrollView,
  BlockStack,
} from "@shopify/ui-extensions-react/checkout";
import { Fragment } from "react";

const CheckoutDetails = ({ loading, taxes }) => {
  let title = "";
  if (loading) {
    title = "Getting Additional Taxes ...";
  } else if (taxes.total > 0) {
    title = "Tax breakdown";
  }

  return (
    <InlineStack
      blockAlignment="center"
      inlineAlignment={"end"}
      spacing={"tight"}
    >
      {taxes.total > 0 && !loading && <Icon source="success" />}
      {loading && <Spinner />}
      {title && (
        <TextBlock
          inlineAlignment="end"
          emphasis="italic"
          appearance="decorative"
        >
          {title}
        </TextBlock>
      )}
      {!loading && taxes.total > 0 && taxes.linesSummary?.length > 0 && (
        <Pressable
          spacing="tight"
          accessibilityRole="button"
          accessibilityLabel="Show detailed excise tax breakdown"
          overlay={
            <Popover alignment="end">
              <ScrollView maxBlockSize={200}>
                <Grid
                  columns={["30%", "45%", "fill"]}
                  rows="auto"
                  minInlineSize={580}
                  spacing="none"
                  padding="base"
                >
                  <View border="base" padding="extraTight">
                    <Text size="small" emphasis="bold">
                      Item
                    </Text>
                  </View>
                  <View border="base" padding="extraTight">
                    <Text size="small" emphasis="bold">
                      Description
                    </Text>
                  </View>
                  <View border="base" padding="extraTight">
                    <Text size="small" emphasis="bold">
                      Amount (Rate)
                    </Text>
                  </View>
                  {taxes.linesSummary?.map((line) => {
                    return (
                      <Fragment key={line.name}>
                        <View border="base" padding="extraTight">
                          <Text size="small">{line.name}</Text>
                        </View>
                        <View border="base" padding="extraTight">
                          <BlockStack spacing="extraTight">
                            {line.appliedTaxes?.map((a, index) => (
                              <Text key={index} size="small">
                                {a.description}
                              </Text>
                            ))}
                          </BlockStack>
                        </View>
                        <View border="base" padding="extraTight">
                          <BlockStack spacing="extraTight">
                            {line.appliedTaxes?.map((a, index) => (
                              <Text
                                size="small"
                                key={index}
                                emphasis="bold"
                                appearance="subdued"
                              >
                                &nbsp;+${a.amount} ({a.rate})
                              </Text>
                            ))}
                          </BlockStack>
                        </View>
                      </Fragment>
                    );
                  })}
                </Grid>
              </ScrollView>
            </Popover>
          }
        >
          <Icon size="base" source="info" />
        </Pressable>
      )}
    </InlineStack>
  );
};

export default CheckoutDetails;
