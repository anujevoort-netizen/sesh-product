import { Button, ExceptionList, Tooltip } from "@shopify/polaris";
import Note from "./SvgComponents/Note";
import Warning from "./SvgComponents/Warning";
import Error from "./SvgComponents/Error";

const LogPopover = ({ errors = [], errorFilter }) => {
  return (
    <Tooltip
      width="wide"
      content={
        <div className="tooltip-wrapper">
          <ExceptionList
            items={errors.filter(errorFilter || (() => true))?.map((e) => ({
              description: e.ErrorMessage,
              icon:
                e.ErrorLevelInd?.toLowerCase() == "warning" ? Warning : Error,
              status: e.ErrorLevelInd?.toLowerCase(),
            }))}
          />
        </div>
      }
    >
      <Button
        size="micro"
        variant="plain"
        icon={<Note width="20" height="20" />}
      />
    </Tooltip>
  );
};

export default LogPopover;
