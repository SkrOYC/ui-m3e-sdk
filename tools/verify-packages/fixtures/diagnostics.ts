import { reportDiagnostic } from "@ui-m3e-sdk/core/diagnostics";

document.documentElement.dataset.report =
  reportDiagnostic("symbol.load-failure")?.message ?? "";
