# Contract gate - verdict: NO-GO
- BLOCK buf :: proto/third_party/opentelemetry/proto/trace/v1/trace.proto:31 :: FIELD_NO_DELETE
- BLOCK buf :: proto/third_party/opentelemetry/proto/trace/v1/trace.proto:1 :: MESSAGE_NO_DELETE
- BLOCK buf :: proto/acme/billing/v1/invoice.proto:18 :: FIELD_NO_DELETE

buf.json for this run:

    {"path":"proto/third_party/opentelemetry/proto/trace/v1/trace.proto","start_line":31,"start_column":3,"type":"FIELD_NO_DELETE","message":"Previously present field \"1000\" with name \"instrumentation_library_spans\" on message \"ResourceSpans\" was deleted."}
    {"path":"proto/third_party/opentelemetry/proto/trace/v1/trace.proto","start_line":1,"start_column":1,"type":"MESSAGE_NO_DELETE","message":"Previously present message \"InstrumentationLibrarySpans\" was deleted from file."}
    {"path":"proto/acme/billing/v1/invoice.proto","start_line":18,"start_column":3,"type":"FIELD_NO_DELETE","message":"Previously present field \"7\" with name \"po_number\" on message \"Invoice\" was deleted."}

can-i-deploy exited 0; oasdiff reported no changes.
