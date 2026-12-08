import type { ComponentType } from "react";
import { template as tableReservationTemplate } from "./table-reservation";
import { template as couponIssuedTemplate } from "./coupon-issued";
import { template as couponRedeemedTemplate } from "./coupon-redeemed";
import { template as couponReviewReminderTemplate } from "./coupon-review-reminder";
import { template as visibilityRequestReceivedTemplate } from "./visibility-request-received";
import { template as visibilityActivatedTemplate } from "./visibility-activated";
import { template as visibilityRejectedTemplate } from "./visibility-rejected";
import { template as visibilityExpiringTemplate } from "./visibility-expiring";
import { template as businessMonthlyReportTemplate } from "./business-monthly-report";
import { template as visibilityExpiredTemplate } from "./visibility-expired";
import { template as tripT14Template } from "./trip-t14";
import { template as tripT3Template } from "./trip-t3";
import { template as tripWelcomeTemplate } from "./trip-welcome";
import { template as tripPostTemplate } from "./trip-post";
import { template as tripConfirmedTemplate } from "./trip-confirmed";
import { template as conciergeProposalSentTemplate } from "./concierge-proposal-sent";
import { template as bookingPaidAdminTemplate } from "./booking-paid-admin";
import { template as travelerSignupAdminTemplate } from "./traveler-signup-admin";
import { template as travelerProfileNudgeTemplate } from "./traveler-profile-nudge";
import { template as businessRequestAdminTemplate } from "./business-request-admin";
import { template as taxiRideStatusTemplate } from "./taxi-ride-status";
import { template as proposalPaymentReminderTemplate } from "./proposal-payment-reminder";
import { template as proposalPaymentStalledTeamTemplate } from "./proposal-payment-stalled-team";
import {
  bookingCreatedTemplate,
  bookingPaidTemplate,
  bookingCancelledTemplate,
  bookingRefundedTemplate,
} from "./booking-traveler";

export interface TemplateEntry {
  component: ComponentType<any>;
  subject: string | ((data: Record<string, any>) => string);
  displayName?: string;
  previewData?: Record<string, any>;
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string;
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  "table-reservation": tableReservationTemplate,
  "traveler-profile-nudge": travelerProfileNudgeTemplate,
  "coupon-issued": couponIssuedTemplate,
  "coupon-redeemed": couponRedeemedTemplate,
  "coupon-review-reminder": couponReviewReminderTemplate,
  "visibility-request-received": visibilityRequestReceivedTemplate,
  "visibility-activated": visibilityActivatedTemplate,
  "visibility-rejected": visibilityRejectedTemplate,
  "visibility-expiring": visibilityExpiringTemplate,
  "visibility-expired": visibilityExpiredTemplate,
  "business-monthly-report": businessMonthlyReportTemplate,
  "trip-t14": tripT14Template,
  "trip-t3": tripT3Template,
  "trip-welcome": tripWelcomeTemplate,
  "trip-post": tripPostTemplate,
  "trip-confirmed": tripConfirmedTemplate,
  "concierge-proposal-sent": conciergeProposalSentTemplate,
  "booking-paid-admin": bookingPaidAdminTemplate,
  "traveler-signup-admin": travelerSignupAdminTemplate,
  "business-request-admin": businessRequestAdminTemplate,
  "taxi-ride-status": taxiRideStatusTemplate,
  "proposal-payment-reminder": proposalPaymentReminderTemplate,
  "proposal-payment-stalled-team": proposalPaymentStalledTeamTemplate,
  "booking-created": bookingCreatedTemplate,
  "booking-paid": bookingPaidTemplate,
  "booking-cancelled": bookingCancelledTemplate,
  "booking-refunded": bookingRefundedTemplate,
};
