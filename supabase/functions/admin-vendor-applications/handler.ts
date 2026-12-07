import { AdminRequestError, parseAdminRequest } from "./request.ts";
import { hasAuthenticatedRole } from "../_shared/sessionClaims.ts";

type AuthUser = {
  id: string;
  phone?: string;
};

type DatabaseResult = {
  data: unknown;
  error: { code: string } | null;
};

type AdminClient = {
  auth: {
    getUser(token: string): Promise<{
      data: { user: AuthUser | null };
      error: { status?: number } | null;
    }>;
  };
  rpc(
    name: string,
    parameters: Record<string, string | number | boolean>,
  ): PromiseLike<DatabaseResult>;
  from(table: "country_calling_codes"): {
    select(columns: string): {
      order(column: string): PromiseLike<DatabaseResult>;
    };
  };
};

const responseHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
  "Content-Type": "application/json",
};

const messages = {
  signIn: "Sign in to review vendor applications.",
  forbidden: "Admin access is required to review vendor applications.",
  notFound: "This vendor application could not be found.",
  conflict:
    "This application can no longer be approved. Refresh to see its current status.",
  unavailable:
    "The application request could not be completed. Please try again.",
};

const respond = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: responseHeaders });

const requireDatabaseResult = ({ data, error }: DatabaseResult) => {
  if (!error) return data;

  switch (error.code) {
    case "42501":
      throw new AdminRequestError(403, messages.forbidden);
    case "P0002":
      throw new AdminRequestError(404, messages.notFound);
    case "23514":
      throw new AdminRequestError(409, messages.conflict);
    default:
      console.error(
        "Admin vendor applications database request failed",
        error.code,
      );
      throw new AdminRequestError(503, messages.unavailable);
  }
};

const requireAdmin = async (request: Request, admin: AdminClient) => {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)
    ?.[1];

  if (!token) throw new AdminRequestError(401, messages.signIn);

  const result = await admin.auth.getUser(token);

  if (result.error && (result.error.status ?? 500) >= 500) {
    throw new AdminRequestError(503, messages.unavailable);
  }

  if (result.error || !result.data.user || !hasAuthenticatedRole(token)) {
    throw new AdminRequestError(401, messages.signIn);
  }

  const authorized = requireDatabaseResult(
    await admin.rpc("admin_vendor_session", { p_actor: result.data.user.id }),
  );

  if (authorized !== true) {
    throw new AdminRequestError(403, messages.forbidden);
  }

  return result.data.user;
};

export const createAdminVendorApplicationsHandler =
  (admin: AdminClient) => async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: responseHeaders });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ message: "Method not allowed." }), {
        status: 405,
        headers: { ...responseHeaders, Allow: "POST, OPTIONS" },
      });
    }

    try {
      const input = await parseAdminRequest(request);

      if (input.action === "country-codes") {
        const countries = requireDatabaseResult(
          await admin
            .from("country_calling_codes")
            .select("id, country_code, calling_code, flag_path")
            .order("country_code"),
        );

        return respond({ countries });
      }

      const user = await requireAdmin(request, admin);

      if (input.action === "session") {
        return respond({ admin: { id: user.id, phone: user.phone || null } });
      }

      if (input.action === "list") {
        const applications = requireDatabaseResult(
          await admin.rpc("admin_vendor_applications", {
            p_actor: user.id,
            p_status: input.status,
            p_search: input.search,
            p_page: input.page,
            p_suggestions: input.suggestions,
          }),
        );

        return respond(applications);
      }

      const rpc = input.action === "approve"
        ? "approve_vendor_application"
        : "admin_vendor_application";
      const application = requireDatabaseResult(
        await admin.rpc(rpc, { p_actor: user.id, p_application_id: input.id }),
      );

      if (!application) throw new AdminRequestError(404, messages.notFound);

      return respond(application);
    } catch (error) {
      if (error instanceof AdminRequestError) {
        return respond({ message: error.message }, error.status);
      }

      console.error("Unexpected admin vendor applications request failure");
      return respond({ message: messages.unavailable }, 503);
    }
  };
