import { handleDelivery } from "../rider-deliveries/index.ts";
Deno.serve((request) => handleDelivery(request, true));
