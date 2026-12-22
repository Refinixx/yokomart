export type EmailCategory =
  | "Account & security"
  | "Store & seller"
  | "Orders & payments"
  | "Marketing & support";

export const EMAIL_CATEGORIES: EmailCategory[] = [
  "Account & security",
  "Store & seller",
  "Orders & payments",
  "Marketing & support",
];

export type EmailTemplateId =
  | "customer_welcome"
  | "verify_email"
  | "login_alert"
  | "password_reset"
  | "password_changed"
  | "email_changed"
  | "email_preferences"
  | "unsubscribe"
  | "account_closed"
  | "seller_welcome"
  | "seller_verify_email"
  | "store_application_received"
  | "store_registration_approved"
  | "store_launched"
  | "store_review_approved"
  | "store_review_flagged"
  | "new_sale_alert"
  | "low_stock_alert"
  | "payout_sent"
  | "plan_updated"
  | "order_confirmation"
  | "payment_receipt"
  | "payment_pending"
  | "payment_failed"
  | "order_processing"
  | "order_shipped"
  | "order_out_for_delivery"
  | "order_delivered"
  | "order_cancelled"
  | "order_refunded"
  | "return_requested"
  | "return_approved"
  | "return_declined"
  | "return_received"
  | "abandoned_checkout"
  | "back_in_stock"
  | "stock_watch_confirmation"
  | "newsletter_welcome"
  | "yoka_club_welcome"
  | "contact_confirmation"
  | "support_request_alert"
  | "support_reply";

export interface EmailContent {
  subject: string;
  previewText: string;
  html: string;
  text: string;
}

export interface EmailOrderItem {
  productId?: string;
  name: string;
  meta?: string;
  quantity: number;
  unitPrice: number;
}

export type EmailVars = Record<string, unknown>;
