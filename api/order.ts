import { handleOrderRequest } from "../backend/order-endpoint";

export function POST(request: Request) {
  return handleOrderRequest(request);
}
