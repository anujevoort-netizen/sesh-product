import { Button, Text, Tooltip } from "@shopify/polaris";
import Altered from "../SvgComponents/Altered";
import Verified from "../SvgComponents/Verified";

const getChanges = (checkoutAddress, incomingAddress) => {
  const countryChanged =
    incomingAddress?.countryCode?.toLowerCase() !==
    checkoutAddress?.countryCodeV2?.toLowerCase();

  const zipChanged =
    incomingAddress?.zip?.toLowerCase() !== checkoutAddress?.zip?.toLowerCase();

  const stateChanged =
    incomingAddress?.provinceCode?.toLowerCase() !==
    checkoutAddress?.provinceCode?.toLowerCase();

  const cityChanged =
    incomingAddress?.city?.toLowerCase() !==
    checkoutAddress?.city?.toLowerCase();

  const addressChanged =
    incomingAddress?.address1?.toLowerCase() !==
    checkoutAddress?.address1?.toLowerCase();

  const isChanged =
    countryChanged ||
    zipChanged ||
    stateChanged ||
    cityChanged ||
    addressChanged;

  return {
    isChanged,
    address: {
      original: incomingAddress?.address1,
      modified: addressChanged ? checkoutAddress?.address1 : false,
    },
    city: {
      original: incomingAddress?.city,
      modified: cityChanged ? checkoutAddress?.city : false,
    },
    state: {
      original: incomingAddress?.provinceCode,
      modified: stateChanged ? checkoutAddress?.provinceCode : false,
    },
    country: {
      original: incomingAddress?.countryCode,
      modified: countryChanged ? checkoutAddress?.country : false,
    },
    zip: {
      original: incomingAddress?.zip,
      modified: zipChanged ? checkoutAddress?.zip : false,
    },
  };
};

const AddressChange = ({ incomingAddress, checkoutAddress }) => {
  const info = getChanges(checkoutAddress, incomingAddress);
  return (
    <Tooltip
      width="wide"
      content={
        <div style={{ display: "flex", flexDirection: "column" }}>
          <Text as="p" variant="bodyMd">
            <span
              className={`${
                info.address.modified ? "text-strike text-gray" : ""
              }`}
            >
              {info.address.original}
            </span>{" "}
            {info.address.modified && info.address.modified}
          </Text>
          <Text as="p" variant="bodyMd">
            <span
              className={`${info.city.modified ? "text-strike text-gray" : ""}`}
            >
              {info.city.original}
            </span>{" "}
            {info.city.modified && info.city.modified}
          </Text>
          <Text as="p" variant="bodyMd">
            <span
              className={`${
                info.state.modified ? "text-strike text-gray" : ""
              }`}
            >
              {info.state.original}
            </span>{" "}
            {info.state.modified && info.state.modified}
          </Text>
          <Text as="p" variant="bodyMd">
            <span
              className={`${
                info.country.modified ? "text-strike text-gray" : ""
              }`}
            >
              {info.country.original}
            </span>{" "}
            {info.country.modified && info.country.modified}
          </Text>
          <Text as="p" variant="bodyMd">
            <span
              className={`${info.zip.modified ? "text-strike text-gray" : ""}`}
            >
              {info.zip.original}
            </span>{" "}
            {info.zip.modified && info.zip.modified}
          </Text>
        </div>
      }
    >
      <Button
        size="micro"
        variant="plain"
        icon={
          info.isChanged ? (
            <Altered width={26} height={26} className="svg--altered" />
          ) : (
            <Verified width={26} height={26} className="svg--verified" />
          )
        }
      />
    </Tooltip>
  );
};

export default AddressChange;
