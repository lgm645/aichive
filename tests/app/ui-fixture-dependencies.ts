import { RevealLink } from "../../src/ui/reveal-link";
// These fixtures inspect server/native markup only; interactive behavior is tested separately.
import * as authValidation from "../../src/auth/validation";
import { PasswordInput } from "../../src/ui/password-field";
import * as jsx from "react/jsx-runtime";
export function uiFixtureDependency(name: string): unknown {
  if(name.endsWith("/ui/form-feedback"))return require("../../src/ui/form-feedback");
  if(name.endsWith("/ui/navigation-context"))return require("../../src/ui/navigation-context");
  if(name.endsWith("/ui/list-context"))return require("../../src/ui/list-context");
  if(name.endsWith("/ui/queue-list"))return require("../../src/ui/queue-list");
  if(name.endsWith("/ui/queue-filter"))return require("../../src/ui/queue-filter");
  if(name.endsWith("/ui/read-failure"))return require("../../src/ui/read-failure");
  if(name.endsWith("/list-page"))return require("../../src/app/list-page");
  if (name.endsWith("/ui/reveal-link")) return { RevealLink };
  if (name.endsWith("/auth/public")) return require("../../src/auth/public");
  if (name.endsWith("/notices/subscriptions")) return { myCatalog: async () => ({ sources: [], has_more: false, page: 1 }) };
  if (name.endsWith("/auth/validation")) return authValidation;
  if (name.endsWith("/ui/password-field")) return { PasswordInput };
  if (name.endsWith("/ui/resilient-form")) return { ResilientForm: ({ children, confirmation, successMessage, refreshOnSuccess, pendingMessage, errorTitle, ...props }: any) => jsx.jsx("form", { ...props, children }) };
  return undefined;
}

