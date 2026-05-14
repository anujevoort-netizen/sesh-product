import { Card, Collapsible } from "@shopify/polaris";
import { useState } from "react";

const Expandable = ({
  children,
  iconExpanded,
  iconClosed,
  title,
  alwaysOpen = false,
  titleClass = "",
  id,
}) => {
  const [open, setOpen] = useState(false);

  const buttonDetails = alwaysOpen ? "" : open ? iconExpanded : iconClosed;

  return (
    <Card>
      <button
        className="btn-expandable"
        onClick={() => !alwaysOpen && setOpen((prev) => !prev)}
        ariaExpanded={open || alwaysOpen}
      >
        <p className={titleClass}>{title}</p>
        {buttonDetails}
      </button>

      <Collapsible
        open={open || alwaysOpen}
        id={id}
        transition={{
          duration: "250ms",
          timingFunction: "ease-in-out",
        }}
        expandOnPrint
      >
        <div style={{ marginTop: 10 }}>{children}</div>
      </Collapsible>
    </Card>
  );
};

export default Expandable;
