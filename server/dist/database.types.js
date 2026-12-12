"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Constants = void 0;
exports.Constants = {
    graphql_public: {
        Enums: {},
    },
    public: {
        Enums: {
            application_status_enum: ["submitted", "approved", "rejected"],
            market_status_enum: ["open", "closed"],
            orders_status_enum: ["pending_payment", "paid", "cancelled", "completed"],
            owner_type_enum: ["user", "vendor"],
            payment_method_enum: ["cash_on_delivery", "e_payment", "cash_on_pickup"],
            payment_status_enum: ["pending", "paid", "failed", "refunded"],
            product_status_enum: ["active", "disabled", "suspended", "deleted"],
            status_enum: ["active", "suspended", "deleted"],
            vendor_orders_status_enum: [
                "pending",
                "preparing",
                "ready",
                "completed",
                "cancelled",
                "confirmed",
            ],
            vendor_status_enum: ["pending", "approved", "rejected", "suspended"],
        },
    },
};
//# sourceMappingURL=database.types.js.map