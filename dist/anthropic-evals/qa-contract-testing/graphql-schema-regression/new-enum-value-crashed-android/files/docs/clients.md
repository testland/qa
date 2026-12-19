# Schema clients

| client  | versions in use        | how it reads the schema |
|---------|------------------------|-------------------------|
| web     | always latest          | TypeScript codegen; unknown enum values render as "Other". |
| iOS     | 7.x (forced updates)   | Apollo iOS; unknown enum values map to `.unknown`, unknown union members are skipped. |
| Android | 4.12-4.21, ~6 months tail | Hand-written mapping: `enumValueOf<OrderStatus>(raw)` for enums and `when (event.__typename)` with `else -> error("unknown timeline event")` for unions. 4.19+ tolerate unknown enum values; unknown union members still throw in every version. |
