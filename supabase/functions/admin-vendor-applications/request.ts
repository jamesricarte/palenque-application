type ApplicationStatus = "all" | "submitted" | "approved" | "rejected";

type AdminRequest =
  | { action: "country-codes" }
  | { action: "session" }
  | {
    action: "list";
    status: ApplicationStatus;
    search: string;
    page: number;
    suggestions: boolean;
  }
  | { action: "detail" | "approve"; id: number };

export class AdminRequestError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

const isApplicationStatus = (status: unknown): status is ApplicationStatus =>
  status === "all" || status === "submitted" || status === "approved" ||
  status === "rejected";

export const parseAdminRequest = async (
  request: Request,
): Promise<AdminRequest> => {
  const body: unknown = await request.json().catch(() => null);

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new AdminRequestError(400, "Send a valid application request.");
  }

  const fields = body as Record<string, unknown>;

  switch (fields.action) {
    case "country-codes":
    case "session":
      return { action: fields.action };
    case "list": {
      const {
        status = "all",
        search = "",
        page = 1,
        suggestions = false,
      } = fields;

      if (!isApplicationStatus(status)) {
        throw new AdminRequestError(400, "Choose a valid application status.");
      }

      if (typeof search !== "string" || search.trim().length > 120) {
        throw new AdminRequestError(400, "Search using up to 120 characters.");
      }

      if (
        typeof page !== "number" || !Number.isSafeInteger(page) || page < 1 ||
        page > 1_000_000
      ) {
        throw new AdminRequestError(400, "Choose a valid application page.");
      }

      if (typeof suggestions !== "boolean") {
        throw new AdminRequestError(
          400,
          "Send a valid search suggestions option.",
        );
      }

      return {
        action: fields.action,
        status,
        search: search.trim(),
        page,
        suggestions,
      };
    }
    case "detail":
    case "approve":
      if (
        typeof fields.id !== "number" || !Number.isSafeInteger(fields.id) ||
        fields.id < 1
      ) {
        throw new AdminRequestError(400, "Choose a valid vendor application.");
      }

      return { action: fields.action, id: fields.id };
    default:
      throw new AdminRequestError(400, "Choose a valid application action.");
  }
};
