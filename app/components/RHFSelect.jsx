import { Select } from "@shopify/polaris";
import { Controller } from "react-hook-form";

const RHFSelect = ({ control, name, customError, onChange, ...props }) => {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Select
          {...field}
          {...props}
          onChange={(selected) => {
            field.onChange(selected);
            if (onChange) onChange(selected);
          }}
          value={field.value}
          error={fieldState.error?.message || customError}
        />
      )}
    />
  );
};

export default RHFSelect;
