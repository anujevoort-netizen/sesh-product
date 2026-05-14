import { Button, TextField } from "@shopify/polaris";
import { useState } from "react";
import { Controller } from "react-hook-form";

const RHFTextField = ({
  control,
  name,
  customError,
  type = "text",
  toggleType = false,
  ...props
}) => {
  const [show, setShow] = useState(type !== "password");

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          {...props}
          type={toggleType ? (show ? "text" : "password") : type}
          error={fieldState.error?.message || customError}
          onChange={(value) => field.onChange(value)}
          onBlur={field.onBlur}
          value={field.value}
          suffix={
            toggleType ? (
              <Button variant="plain" onClick={() => setShow((prev) => !prev)}>
                {show ? "👁️" : "🙈"}
              </Button>
            ) : null
          }
        />
      )}
    />
  );
};

export default RHFTextField;
