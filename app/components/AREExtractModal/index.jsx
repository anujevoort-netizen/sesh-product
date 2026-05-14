import { Modal, Text, BlockStack } from "@shopify/polaris";
import { useState } from "react";
import DatePicker from "react-datepicker";
import format from "date-fns/format";

const AREExtractModal = ({ open, handleClose, shop }) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Extract ARE Report"
      primaryAction={{
        content: "Extract ARE Report",
        target: "_blank",
        url: `/app/are/download?month=${format(selectedDate, "MMM-yyyy")}&shop=${shop}`,
        onAction: handleClose,
      }}
      secondaryActions={[
        {
          content: "Cancel",
          onAction: handleClose,
        },
      ]}
    >
      <Modal.Section>
        <BlockStack inlineAlign="center" gap="300">
          <DatePicker
            calendarClassName="shopify-rdp__main"
            selected={selectedDate}
            onChange={setSelectedDate}
            minDate={new Date(2023, 11)}
            maxDate={new Date()}
            inline
            showMonthYearPicker
          />
          <Text variant="bodySm" as="p">
            This will download the ARE0 report for{" "}
            <strong>{format(selectedDate, "MMM-yyyy")}</strong>
          </Text>
        </BlockStack>
      </Modal.Section>
    </Modal>
  );
};

export default AREExtractModal;
