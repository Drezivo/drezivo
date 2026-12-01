/**
 * Builds openapi/drezivo.v1.yaml from the registered Zod schemas in `src/`.
 * TRD §4 — "Define OpenAPI before frontend integration." The document is
 * OUTPUT, never hand-edited (see the header this script writes into the
 * generated file, and README.md "Regenerating the OpenAPI document").
 *
 * Run: `npm run openapi:generate`. CI (`.github/workflows/release.yml`)
 * regenerates and diffs this file on every release — a diff means the
 * committed document no longer matches the schemas and the release fails.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { OpenApiGeneratorV31, OpenAPIRegistry, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { stringify as toYaml } from 'yaml';
import { z } from 'zod';

import {
  clothingDetail,
  clothingImageFileIds,
  catalogueResponse,
  catalogueQuery,
  centralPaymentsQuery,
  centralPaymentsResponse,
  customerArchiveRequest,
  customerArchiveResponse,
  customerDetailResponse,
  customerEditRequest,
  customerEditResponse,
  customerFittingHistoryResponse,
  customerHistoryQuery,
  customerListQuery,
  customerListResponse,
  customerParams,
  customerReservationHistoryResponse,
  customerSummaryResponse,
  changeSubscriptionPlanRequest,
  claimMembershipInvitationRequest,
  clerkWebhookInboxRecord,
  clerkWebhookEventType,
  closeTenantRequest,
  contractVersion,
  createMembershipInvitationRequest,
  createClothingRequest,
  batchCreateClothingRequest,
  batchResponse,
  catalogueBackupExportStatus,
  catalogueBackupExportStartResponse,
  catalogueBackupImportPreviewRequest,
  catalogueBackupImportPreview,
  catalogueBackupImportCommitRequest,
  catalogueBackupImportCommitResponse,
  batchUploadAuthorizationRequest,
  batchUploadFinalizeRequest,
  catalogueImportCapabilities,
  clothingPhotoExtractRequest,
  clothingPhotoExtractResponse,
  changeClothingSizingModeRequest,
  changeClothingSizingModeResponse,
  createOwnerOnboardingRequest,
  membershipInvitation,
  membershipInvitationList,
  membershipInvitationParams,
  membershipInvitationStatus,
  memberRemovalResponse,
  memberRosterResponse,
  onboardingActorContext,
  onboardingStatus,
  termsAcceptanceRequest,
  termsAcceptanceResponse,
  publicPlanCatalogResponse,
  operatorActionResponse,
  operationalCalendarQuery,
  operationalCalendarResponse,
  planCode,
  resendMembershipInvitationRequest,
  cancelMembershipInvitationRequest,
  abandonOwnerOnboardingRequest,
  bootstrapTenantRequest,
  clothingAvailabilityTimelineQuery,
  clothingAvailabilityTimelineResponse,
  chooseOnboardingPlanRequest,
  organizationOnboarding,
  errorEnvelope,
  filePurpose,
  fittingActionResponse,
  fittingCancelRequest,
  fittingCompleteRequest,
  fittingConfirmRequest,
  fittingCreateRequest,
  fittingCreateResponse,
  fittingDetail,
  fittingGarmentPlanUpdateRequest,
  fittingGarmentPlanUpdateResponse,
  fittingIntakeQuery,
  fittingIntakeResponse,
  fittingListQuery,
  fittingListResponse,
  fittingNoShowRequest,
  fittingPaymentIntentCreateRequest,
  fittingPaymentIntentCreateResponse,
  fittingPaymentReceiptAttachRequest,
  fittingPaymentReceiptAttachResponse,
  fittingPaymentVerifyRequest,
  fittingPaymentVerifyResponse,
  fittingNoteUpdateRequest,
  fittingNoteUpdateResponse,
  fittingParams,
  fittingRejectRequest,
  fittingRescheduleRequest,
  fittingSettings,
  fittingSettingsUpdateRequest,
  fittingSettingsUpdateResponse,
  fittingState,
  guestReservationView,
  dashboardFittingSummaryResponse,
  dashboardOverviewQuery,
  dashboardOverviewResponse,
  guestReservationRequest,
  guestQuoteRequest,
  guestQuote,
  guestReservationCreated,
  guestReceiptUploadRequest,
  guestReceiptUploadResponse,
  guestReceiptSubmitRequest,
  guestFittingRequest,
  guestFittingCreated,
  publicAvailabilityQuery,
  publicAvailabilityResponse,
  fittingSlotsQuery,
  fittingSlotsResponse,
  storefrontSettings,
  storefrontPreviewLink,
  updateStorefrontRequest,
  updateStorefrontSlugRequest,
  storefrontTransitionRequest,
  publishStorefrontPolicyRequest,
  businessSettings,
  updateBusinessSettingsRequest,
  branchBusinessHours,
  updateBranchBusinessHoursRequest,
  branchClosureListQuery,
  branchClosureListResponse,
  branchClosureCreateRequest,
  branchClosureUpdateRequest,
  branchClosureMutationResponse,
  branchClosureRemoveRequest,
  branchClosureRemoveResponse,
  branchClosureParams,
  notificationSettings,
  updateNotificationSettingsRequest,
  itemDetail,
  paginationRequest,
  paymentMethodSettingsItem,
  paymentMethodSettingsList,
  paymentRenterStepsSetting,
  updatePaymentRenterStepsRequest,
  updatePaymentMethodSettingsRequest,
  publicStorefront,
  refundCreateRequest,
  refundCreateResponse,
  replaceClothingImagesRequest,
  replaceClothingImagesResponse,
  reservationCancelRequest,
  reservationCancelResponse,
  reservationConfirmRequest,
  reservationConfirmResponse,
  reservationEditRequest,
  reservationEditResponse,
  reservationPickupRequest,
  reservationPickupResponse,
  reservationRescheduleRequest,
  reservationRescheduleResponse,
  reservationReturnRequest,
  reservationReturnResponse,
  reservationSubmitRequest,
  reservationSubmitResponse,
  staffReservationAvailabilityCalendarQuery,
  staffReservationAvailabilityCalendarResponse,
  staffReservationAvailabilityCheckQuery,
  staffReservationAvailabilityCheckResponse,
  staffReservationCreateRequest,
  staffReservationCreateResponse,
  staffReservationDraftQuoteResponse,
  staffReservationAtomicCreateRequest,
  staffReservationAtomicCreateResponse,
  staffReservationCompleteRequest,
  staffReservationCompleteResponse,
  subscriptionStatus,
  subscriptionSummary,
  tenantBootstrapResponse,
  actorContext,
  workspaceList,
  workspaceSummary,
  successEnvelope,
  transferOwnershipRequest,
  uploadAuthorizationRequest,
  uploadAuthorizationResponse,
  verifyOnboardingPaymentRequest,
  archivePaymentMethodRequest,
  billingOverview,
  createPaymentMethodRequest,
  startTrialRequest,
  submitSubscriptionPaymentRequest,
  submitSubscriptionPaymentResponse,
} from '../src';

// Must run before any `.openapi()` call. This package's own schemas never
// call `.openapi()` inline (it would couple every domain module to this
// generator) — extending the prototype here is enough for `registry.register`
// and `registerPath` to read component names and generate valid refs.
extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();

// ---- Shared components -----------------------------------------------
registry.register('ErrorEnvelope', errorEnvelope);
registry.register('FittingState', fittingState);
registry.register('FittingDetail', fittingDetail);
registry.register('FittingListResponse', fittingListResponse);
registry.register('FittingSettings', fittingSettings);
registry.register('BranchBusinessHours', branchBusinessHours);
registry.register('BranchClosureListResponse', branchClosureListResponse);
// These are public contract components for Phase 1 onboarding routes. Register
// the boundary now without advertising paths that the API has not implemented.
registry.register('OnboardingStatus', onboardingStatus);
registry.register('PlanCode', planCode);
registry.register('SubscriptionStatus', subscriptionStatus);
registry.register('MembershipInvitationStatus', membershipInvitationStatus);
registry.register('ClerkWebhookEventType', clerkWebhookEventType);
registry.register('OrganizationOnboarding', organizationOnboarding);
registry.register('OnboardingActorContext', onboardingActorContext);
registry.register('TermsAcceptanceRequest', termsAcceptanceRequest);
registry.register('TermsAcceptanceResponse', termsAcceptanceResponse);
registry.register('PublicPlanCatalogResponse', publicPlanCatalogResponse);
registry.register('MembershipInvitation', membershipInvitation);
registry.register('MembershipInvitationList', membershipInvitationList);
registry.register('MemberRosterResponse', memberRosterResponse);
registry.register('SubscriptionSummary', subscriptionSummary);
registry.register('OperatorActionResponse', operatorActionResponse);
registry.register('ClerkWebhookInboxRecord', clerkWebhookInboxRecord);
registry.register('CreateOwnerOnboardingRequest', createOwnerOnboardingRequest);
registry.register('AbandonOwnerOnboardingRequest', abandonOwnerOnboardingRequest);
registry.register('ChooseOnboardingPlanRequest', chooseOnboardingPlanRequest);
registry.register('BootstrapTenantRequest', bootstrapTenantRequest);
registry.register('TenantBootstrapResponse', tenantBootstrapResponse);
registry.register('ActorContext', actorContext);
registry.register('WorkspaceSummary', workspaceSummary);
registry.register('WorkspaceList', workspaceList);
registry.register('CreateMembershipInvitationRequest', createMembershipInvitationRequest);
registry.register('MembershipInvitationParams', membershipInvitationParams);
registry.register('ResendMembershipInvitationRequest', resendMembershipInvitationRequest);
registry.register('CancelMembershipInvitationRequest', cancelMembershipInvitationRequest);
registry.register('ClaimMembershipInvitationRequest', claimMembershipInvitationRequest);
registry.register('ChangeSubscriptionPlanRequest', changeSubscriptionPlanRequest);
registry.register('PaymentMethodSettingsItem', paymentMethodSettingsItem);
registry.register('PaymentMethodSettingsList', paymentMethodSettingsList);
registry.register('PaymentRenterStepsSetting', paymentRenterStepsSetting);
registry.register('UpdatePaymentRenterStepsRequest', updatePaymentRenterStepsRequest);
registry.register('UpdatePaymentMethodSettingsRequest', updatePaymentMethodSettingsRequest);
registry.register('VerifyOnboardingPaymentRequest', verifyOnboardingPaymentRequest);
registry.register('CloseTenantRequest', closeTenantRequest);
registry.register('TransferOwnershipRequest', transferOwnershipRequest);
registry.register('ClothingImageFileIds', clothingImageFileIds);
registry.register('CreateClothingRequest', createClothingRequest);
registry.register('ChangeClothingSizingModeRequest', changeClothingSizingModeRequest);
registry.register('ChangeClothingSizingModeResponse', changeClothingSizingModeResponse);
registry.register('ReplaceClothingImagesRequest', replaceClothingImagesRequest);
registry.register('ReplaceClothingImagesResponse', replaceClothingImagesResponse);
registry.register('ClothingDetail', clothingDetail);
registry.register('CatalogueBackupExportStatus', catalogueBackupExportStatus);
registry.register('CatalogueBackupImportPreview', catalogueBackupImportPreview);
registry.register('CatalogueBackupImportCommitResponse', catalogueBackupImportCommitResponse);

const jsonError = (description: string) => ({
  description,
  content: { 'application/json': { schema: errorEnvelope } },
});

const idempotencyKeyHeader = z.object({
  'Idempotency-Key': z.string().min(8).max(255),
});
const guestAccessCookieHeader = z.object({
  cookie: z.string().min(1).describe('The reservation-scoped HttpOnly cookie set by the hold endpoint.'),
});

// ---- owner onboarding ----------------------------------------------------
registry.registerPath({
  method: 'post',
  path: '/onboarding',
  tags: ['onboarding'],
  summary: 'Create the one pre-tenant owner onboarding journey.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: createOwnerOnboardingRequest } } },
  },
  responses: {
    201: {
      description: 'Clerk organization and local onboarding created.',
      content: { 'application/json': { schema: successEnvelope(organizationOnboarding) } },
    },
    200: {
      description: 'Existing unfinished onboarding resumed.',
      content: { 'application/json': { schema: successEnvelope(organizationOnboarding) } },
    },
    409: jsonError('An owned tenant or unfinished onboarding prevents creation.'),
    429: jsonError('Owner onboarding create rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/onboarding/{onboardingId}/plan',
  tags: ['onboarding'],
  summary: 'Persist the selected plan for an unfinished owner onboarding.',
  request: {
    params: z.object({ onboardingId: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: chooseOnboardingPlanRequest } } },
  },
  responses: {
    200: {
      description: 'Plan selection persisted on the onboarding journey.',
      content: { 'application/json': { schema: successEnvelope(organizationOnboarding) } },
    },
    404: jsonError('The onboarding was not found for this account.'),
    409: jsonError('The onboarding is not eligible for plan selection or the key is in progress.'),
    429: jsonError('Owner onboarding plan-selection rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/onboarding/{onboardingId}/bootstrap',
  tags: ['onboarding'],
  summary: 'Atomically provision the owner tenant from an eligible onboarding.',
  request: {
    params: z.object({ onboardingId: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: bootstrapTenantRequest } } },
  },
  responses: {
    201: {
      description: 'Tenant graph provisioned and trial started.',
      content: { 'application/json': { schema: successEnvelope(tenantBootstrapResponse) } },
    },
    404: jsonError('The onboarding was not found for this account.'),
    409: jsonError(
      'The onboarding is not eligible for bootstrap or a unique storefront URL could not be created.',
    ),
    429: jsonError('Owner tenant bootstrap rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/plans',
  tags: ['billing'],
  summary: 'List the active public subscription plans and their included limits.',
  responses: {
    200: {
      description: 'Current monthly plan catalog and limits.',
      content: { 'application/json': { schema: successEnvelope(publicPlanCatalogResponse) } },
    },
    429: jsonError('Public plan catalog rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/onboarding/current',
  tags: ['onboarding'],
  summary: 'Read the authenticated owner onboarding projection.',
  responses: {
    200: {
      description: 'Safe onboarding and account lifecycle context.',
      content: { 'application/json': { schema: successEnvelope(onboardingActorContext) } },
    },
    429: jsonError('Owner onboarding read rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/account/terms-acceptance',
  tags: ['onboarding'],
  summary: 'Record the authenticated account’s acceptance of the current Terms version.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: termsAcceptanceRequest } } },
  },
  responses: {
    200: {
      description: 'Current Terms acceptance recorded or the same idempotent result replayed.',
      content: { 'application/json': { schema: successEnvelope(termsAcceptanceResponse) } },
    },
    401: jsonError('Sign-in required.'),
    403: jsonError('Email verification is required.'),
    409: jsonError('The acceptance is in progress or the idempotency key was reused.'),
    422: jsonError('The Terms acceptance request or idempotency key is invalid.'),
    429: jsonError('Terms acceptance rate limit exceeded.'),
  },
});

// ---- authenticated workspace context ------------------------------------
registry.registerPath({
  method: 'get',
  path: '/workspaces',
  tags: ['tenancy'],
  summary: 'List provisioned workspaces where the authenticated actor is an active member.',
  request: { query: paginationRequest },
  responses: {
    200: {
      description: 'Safe workspace switcher projections.',
      content: { 'application/json': { schema: successEnvelope(workspaceList) } },
    },
    429: jsonError('Workspace list rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/actor-context',
  tags: ['tenancy'],
  summary: 'Resolve the active Clerk organization to local membership, branch grants, and entitlements.',
  request: {
    headers: z.object({ 'X-Drezivo-Branch-Id': z.string().uuid().optional() }),
  },
  responses: {
    200: {
      description: 'Current actor and workspace context.',
      content: { 'application/json': { schema: successEnvelope(actorContext) } },
    },
    404: jsonError('The active workspace or branch could not be found.'),
    409: jsonError('The workspace access state is incomplete.'),
    429: jsonError('Actor context rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/onboarding/{onboardingId}/abandon',
  tags: ['onboarding'],
  summary: 'Abandon an unfinished owner onboarding while retaining history.',
  request: {
    params: z.object({ onboardingId: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: abandonOwnerOnboardingRequest } } },
  },
  responses: {
    200: {
      description: 'Onboarding abandoned or an identical abandonment replayed.',
      content: { 'application/json': { schema: successEnvelope(organizationOnboarding) } },
    },
    404: jsonError('The onboarding was not found for this account.'),
    409: jsonError('Provisioned onboarding cannot be abandoned, or the key is in progress.'),
    429: jsonError('Owner onboarding abandon rate limit exceeded.'),
  },
});

// ---- Owner Front Desk invitations ---------------------------------------
registry.registerPath({
  method: 'get',
  path: '/members',
  tags: ['membership-invitations'],
  summary: 'List active tenant members and Front Desk seat usage for the Owner.',
  responses: {
    200: {
      description: 'Active Owner and Front Desk members with Clerk identity and reserved seat usage.',
      content: { 'application/json': { schema: successEnvelope(memberRosterResponse) } },
    },
    403: jsonError('Only the active Owner can view tenant members.'),
    503: jsonError('The identity provider is temporarily unavailable.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/members/{membershipId}/remove',
  tags: ['membership-invitations'],
  summary: 'Owner removes one Front Desk member; access ends on their next request.',
  request: {
    params: z.object({ membershipId: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: z.object({}).strict() } } },
  },
  responses: {
    200: {
      description: 'Member removed (or the same request replayed). Leaving the Clerk organization is queued.',
      content: { 'application/json': { schema: successEnvelope(memberRemovalResponse) } },
    },
    403: jsonError('Only the active Owner can remove members.'),
    404: jsonError('No active Front Desk member with this id in the workspace.'),
    409: jsonError('STATE_CONFLICT — the Owner cannot be removed, or the request is already in progress.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/membership-invitations',
  tags: ['membership-invitations'],
  summary: 'Create or safely reuse one Owner-managed Front Desk invitation.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: createMembershipInvitationRequest } } },
  },
  responses: {
    200: {
      description: 'Invitation created or an existing pending invitation safely reused.',
      content: { 'application/json': { schema: successEnvelope(membershipInvitation) } },
    },
    403: jsonError('Only the active Owner can manage invitations.'),
    409: jsonError('The invitation state, seat capacity, or idempotency key is not valid.'),
    429: jsonError('Invitation mutation rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/membership-invitations',
  tags: ['membership-invitations'],
  summary: 'List Front Desk invitations for the active tenant Owner.',
  request: { query: paginationRequest },
  responses: {
    200: {
      description: 'Owner-only invitation details, including each recipient email and no provider data.',
      content: { 'application/json': { schema: successEnvelope(membershipInvitationList) } },
    },
    403: jsonError('Only the active Owner can list invitations.'),
    429: jsonError('Invitation list rate limit exceeded.'),
  },
});

for (const action of ['resend', 'cancel'] as const) {
  registry.registerPath({
    method: 'post',
    path: `/membership-invitations/{invitationId}/${action}`,
    tags: ['membership-invitations'],
    summary: `${action === 'resend' ? 'Resend' : 'Cancel'} one Owner-managed Front Desk invitation.`,
    request: {
      params: membershipInvitationParams,
      headers: idempotencyKeyHeader,
      body: {
        content: {
          'application/json': {
            schema:
              action === 'resend' ? resendMembershipInvitationRequest : cancelMembershipInvitationRequest,
          },
        },
      },
    },
    responses: {
      200: {
        description: 'Invitation state updated or an identical mutation replayed.',
        content: { 'application/json': { schema: successEnvelope(membershipInvitation) } },
      },
      403: jsonError('Only the active Owner can manage invitations.'),
      404: jsonError('Invitation not found for the active tenant.'),
      409: jsonError('The invitation state, seat capacity, or idempotency key is not valid.'),
      429: jsonError('Invitation mutation rate limit exceeded.'),
    },
  });
}

registry.registerPath({
  method: 'post',
  path: '/membership-invitations/{invitationId}/claim',
  tags: ['membership-invitations'],
  summary: 'Claim one accepted Clerk Front Desk invitation.',
  request: {
    params: membershipInvitationParams,
    headers: idempotencyKeyHeader,
    body: {
      content: {
        'application/json': { schema: claimMembershipInvitationRequest },
      },
    },
  },
  responses: {
    200: {
      description: 'Invitation claimed and the authenticated actor context is returned.',
      content: { 'application/json': { schema: successEnvelope(actorContext) } },
    },
    404: jsonError('The invitation is not available.'),
    409: jsonError('The invitation claim or idempotency key is not valid.'),
    429: jsonError('Invitation claim rate limit exceeded.'),
    503: jsonError('The identity provider is temporarily unavailable.'),
  },
});

// ---- subscription lifecycle ---------------------------------------------
registry.registerPath({
  method: 'post',
  path: '/subscription/plan',
  tags: ['subscription'],
  summary: 'Change the owner workspace plan during the trial.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: changeSubscriptionPlanRequest } } },
  },
  responses: {
    200: {
      description: 'Trial plan changed or an identical plan change replayed.',
      content: { 'application/json': { schema: successEnvelope(subscriptionSummary) } },
    },
    403: jsonError('Only the active tenant owner can change the trial plan.'),
    409: jsonError('The trial state, idempotency key, or requested plan is not valid.'),
    429: jsonError('Subscription plan change rate limit exceeded.'),
  },
});

// ---- payment method settings --------------------------------------------
registry.registerPath({
  method: 'get',
  path: '/payment-methods',
  tags: ['payments'],
  summary: 'List tenant-owned payment methods and storefront readiness.',
  responses: {
    200: {
      description: 'Payment methods available to the payment-management settings UI.',
      content: { 'application/json': { schema: successEnvelope(paymentMethodSettingsList) } },
    },
    403: jsonError('Payment management permission is required.'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/payment-methods/renter-steps',
  tags: ['payments'],
  summary: 'Update the tenant-wide renter payment guide.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: updatePaymentRenterStepsRequest } } },
  },
  responses: {
    200: {
      description: 'Shared renter steps updated or replayed.',
      content: { 'application/json': { schema: successEnvelope(paymentRenterStepsSetting) } },
    },
    403: jsonError('Payment management permission is required.'),
    409: jsonError('The renter steps changed or an identical request is in progress.'),
    422: jsonError('The renter steps must be text or an accepted same-tenant image.'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/payment-methods/{paymentMethodId}',
  tags: ['payments'],
  summary: 'Update staff availability and storefront intent for one payment method.',
  request: {
    params: z.object({ paymentMethodId: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: updatePaymentMethodSettingsRequest } } },
  },
  responses: {
    200: {
      description: 'Payment method settings updated or replayed.',
      content: { 'application/json': { schema: successEnvelope(paymentMethodSettingsItem) } },
    },
    403: jsonError('Payment management permission is required.'),
    404: jsonError('The payment method could not be found for this workspace.'),
    409: jsonError('The payment method changed or an identical request is in progress.'),
    422: jsonError('The payment method settings are invalid.'),
  },
});

// ---- storefront ---------------------------------------------------------
registry.registerPath({
  method: 'get',
  path: '/api/media/public/stores/{slug}/files/{fileId}',
  servers: [{ url: '/' }],
  tags: ['storefront'],
  summary: 'Stream a published storefront image through the API host for Cloudflare caching.',
  description:
    'This unversioned media path is a direct-origin fallback for the Cloudflare Worker. Successful images are cacheable at the edge for 45 seconds; access and publication are checked on every origin read.',
  request: {
    params: z.object({
      slug: z.string().min(1).max(80).regex(/^[a-z0-9-]+$/),
      fileId: z.string().uuid(),
    }),
    query: z.object({ w: z.enum(['320', '960', '1600']).optional() }),
  },
  responses: {
    200: {
      description: 'Published image bytes. Cloudflare may cache the response for 45 seconds.',
      headers: {
        'Cache-Control': {
          description: 'public, max-age=0, s-maxage=45',
          schema: { type: 'string' },
        },
      },
      content: {
        'image/jpeg': { schema: z.string() },
        'image/png': { schema: z.string() },
        'image/webp': { schema: z.string() },
      },
    },
    404: jsonError('No published image exists at this store and file id.'),
    429: jsonError('Public media request rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/public/stores/{slug}',
  tags: ['storefront'],
  summary: 'Published storefront projection (TRD §4).',
  request: { params: z.object({ slug: z.string().min(1) }) },
  responses: {
    200: {
      description: 'Published storefront.',
      content: { 'application/json': { schema: successEnvelope(publicStorefront) } },
    },
    404: jsonError('No published storefront at this slug.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/public/stores/{slug}/catalogue',
  tags: ['storefront'],
  summary: 'Search/filter the published catalogue (PRD §4 FR16).',
  request: {
    params: z.object({ slug: z.string().min(1) }),
    query: catalogueQuery,
  },
  responses: {
    200: {
      description: 'A page of catalogue items.',
      content: { 'application/json': { schema: successEnvelope(catalogueResponse) } },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/public/stores/{slug}/products/{productId}',
  tags: ['storefront'],
  summary: 'Style detail with variant options (PRD §4 FR17).',
  request: { params: z.object({ slug: z.string().min(1), productId: z.string().uuid() }) },
  responses: {
    200: {
      description: 'Style and its variants.',
      content: { 'application/json': { schema: successEnvelope(itemDetail) } },
    },
    404: jsonError('No published product at this id.'),
  },
});

// ---- availability ---------------------------------------------------------
registry.registerPath({
  method: 'get',
  path: '/public/stores/{slug}/availability',
  tags: ['availability'],
  summary: 'Non-binding availability preview for one variant/date range (TRD §4).',
  request: {
    params: z.object({ slug: z.string().min(1) }),
    query: publicAvailabilityQuery,
  },
  responses: {
    200: {
      description: 'Day-level availability preview for one size. Never a capacity guarantee (TRD §5).',
      content: { 'application/json': { schema: successEnvelope(publicAvailabilityResponse) } },
    },
  },
});

// ---- reservations ---------------------------------------------------------
registry.registerPath({
  method: 'post',
  path: '/public/stores/{slug}/quote',
  tags: ['reservations'],
  summary: 'Read current guest booking amounts without allocating a garment.',
  request: {
    params: z.object({ slug: z.string().min(1) }),
    body: { content: { 'application/json': { schema: guestQuoteRequest } } },
  },
  responses: {
    200: { description: 'Current advisory quote.', content: { 'application/json': { schema: successEnvelope(guestQuote) } } },
    404: jsonError('The store or selected item is not available.'),
    422: jsonError('Validation failed.'),
    429: jsonError('Too many quote requests.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/public/stores/{slug}/holds',
  tags: ['reservations'],
  summary: 'Create an exclusive, expiring hold before payment instructions are shown (TRD §5).',
  request: {
    params: z.object({ slug: z.string().min(1) }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: guestReservationRequest } } },
  },
  responses: {
    201: {
      description:
        'Hold created. A reservation-scoped HttpOnly cookie is set for API-host access; the capability is not included in JSON.',
      headers: {
        'Set-Cookie': {
          description: 'Host-only HttpOnly cookie scoped to this reservation API path.',
          schema: { type: 'string' },
        },
      },
      content: { 'application/json': { schema: successEnvelope(guestReservationCreated) } },
    },
    403: jsonError('The Turnstile submission check failed.'),
    409: jsonError('The requested asset/interval is unavailable, or the confirmed price has changed.'),
    422: jsonError('Validation failed.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/reservations/availability-calendar',
  tags: ['reservations', 'availability'],
  summary: 'Staff variant-aware calendar availability preview for one bounded date window.',
  request: { query: staffReservationAvailabilityCalendarQuery },
  responses: {
    200: {
      description: 'Advisory branch-local day availability. Never a capacity guarantee.',
      content: {
        'application/json': { schema: successEnvelope(staffReservationAvailabilityCalendarResponse) },
      },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The active clothing variant could not be found.'),
    409: jsonError('The active branch cannot resolve the current reservation quote context.'),
    422: jsonError('The bounded availability calendar query is invalid.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/reservations/availability-check',
  tags: ['reservations', 'availability'],
  summary: 'Staff exact-time availability and rental-price preview before reservation creation.',
  request: { query: staffReservationAvailabilityCheckQuery },
  responses: {
    200: {
      description: 'Exact timestamp preview. Reservation creation still revalidates under asset locks.',
      content: {
        'application/json': { schema: successEnvelope(staffReservationAvailabilityCheckResponse) },
      },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The active clothing variant could not be found.'),
    409: jsonError('The requested fixed-duration rental is shorter than the configured minimum.'),
    422: jsonError('The exact availability interval is invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/staff-quote',
  tags: ['reservations', 'availability'],
  summary: 'Preview the price for a staff booking without reserving inventory.',
  request: { body: { content: { 'application/json': { schema: staffReservationCreateRequest } } } },
  responses: {
    200: { description: 'Advisory quote; the final reservation recomputes price and availability.', content: { 'application/json': { schema: successEnvelope(staffReservationDraftQuoteResponse) } } },
    409: jsonError('Quote cannot be resolved for the requested selections.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/staff-bookings',
  tags: ['reservations'],
  summary: 'Atomically create a staff booking with customer and payment details.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: staffReservationAtomicCreateRequest } } },
  },
  responses: {
    201: { description: 'Staff reservation created without an expiry.', content: { 'application/json': { schema: successEnvelope(staffReservationAtomicCreateResponse) } } },
    409: jsonError('CAPACITY_CONFLICT, changed customer, or conflicting idempotency key.'),
    422: jsonError('Invalid booking or customer details.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/reservations',
  tags: ['reservations'],
  summary: 'Deprecated staff hold endpoint; refresh the app to use atomic booking.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: staffReservationCreateRequest } } },
  },
  responses: { 409: jsonError('The staff client must refresh before creating a reservation.') },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/submit',
  tags: ['reservations'],
  summary: 'Submit a held staff reservation for confirmation after required customer details are complete.',
  request: {
    params: z.object({ id: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: reservationSubmitRequest } } },
  },
  responses: {
    200: {
      description: 'Reservation submitted after validating its customer name, phone, email, and address.',
      content: { 'application/json': { schema: successEnvelope(reservationSubmitResponse) } },
    },
    409: jsonError('STATE_CONFLICT — stale version, expired hold, or customer changed concurrently.'),
    422: jsonError('Customer phone, email, or address is incomplete or invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/complete-booking',
  tags: ['reservations'],
  summary: 'Complete a staff booking from its temporary hold, then confirm or submit for payment review.',
  request: {
    params: z.object({ id: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: staffReservationCompleteRequest } } },
  },
  responses: {
    200: {
      description: 'Booking completed only after both contacts and the address are valid.',
      content: { 'application/json': { schema: successEnvelope(staffReservationCompleteResponse) } },
    },
    409: jsonError('STATE_CONFLICT — stale version, expired hold, or customer changed concurrently.'),
    422: jsonError('Customer phone, email, or address is incomplete or invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/confirm',
  tags: ['reservations'],
  summary: 'Merchant confirmation — atomic with verified-payment posting (TRD §5).',
  request: {
    params: z.object({ id: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: reservationConfirmRequest } } },
  },
  responses: {
    200: {
      description: 'Reservation confirmed.',
      content: { 'application/json': { schema: successEnvelope(reservationConfirmResponse) } },
    },
    409: jsonError('STATE_CONFLICT — stale version, expired hold, or already decided.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/reschedule',
  tags: ['reservations'],
  summary: 'Atomic allocation replacement; failure preserves the original booking (TRD §5).',
  request: {
    params: z.object({ id: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: reservationRescheduleRequest } } },
  },
  responses: {
    200: {
      description: 'Reservation rescheduled.',
      content: { 'application/json': { schema: successEnvelope(reservationRescheduleResponse) } },
    },
    409: jsonError('CAPACITY_CONFLICT on the new interval, or STATE_CONFLICT on stale version.'),
    422: jsonError('Price changed but accept_price_change was not set.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/pickup',
  tags: ['reservations'],
  summary: 'Record physical handover (TRD §4).',
  request: {
    params: z.object({ id: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: reservationPickupRequest } } },
  },
  responses: {
    200: {
      description: 'Pickup recorded.',
      content: { 'application/json': { schema: successEnvelope(reservationPickupResponse) } },
    },
    409: jsonError('STATE_CONFLICT — asset not ready or reservation not confirmed.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/return',
  tags: ['reservations'],
  summary: 'Record actual return; duplicate-safe custody event (TRD §4).',
  request: {
    params: z.object({ id: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: reservationReturnRequest } } },
  },
  responses: {
    200: {
      description: 'Return recorded.',
      content: { 'application/json': { schema: successEnvelope(reservationReturnResponse) } },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/cancel',
  tags: ['reservations'],
  summary: 'Cancel a reservation before handover (Data-Model §6).',
  request: {
    params: z.object({ id: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: reservationCancelRequest } } },
  },
  responses: {
    200: {
      description: 'Reservation cancelled.',
      content: { 'application/json': { schema: successEnvelope(reservationCancelResponse) } },
    },
    409: jsonError('STATE_CONFLICT — already picked up, cannot cancel into available.'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/reservations/{id}',
  tags: ['reservations'],
  summary: 'Correct customer snapshot details on one confirmed reservation only.',
  request: {
    params: z.object({ id: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: reservationEditRequest } } },
  },
  responses: {
    200: {
      description:
        'The confirmed reservation snapshot was updated; linked customer profile and booking facts are unchanged.',
      content: { 'application/json': { schema: successEnvelope(reservationEditResponse) } },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The reservation was not found for the active tenant and branch.'),
    409: jsonError('STALE_VERSION, INVALID_RESERVATION_TRANSITION, or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('Only customer snapshot fields are accepted; customer details are invalid.'),
  },
});

// ---- catalogue sizing -------------------------------------------------
registry.registerPath({
  method: 'post',
  path: '/catalogue/clothing/{productId}/sizing-mode',
  tags: ['catalogue'],
  summary: 'Switch one clothing product between Free size and sized variants.',
  request: {
    params: z.object({ productId: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: changeClothingSizingModeRequest } } },
  },
  responses: {
    200: {
      description: 'Sizing mode changed while preserving archived variant history.',
      content: { 'application/json': { schema: successEnvelope(changeClothingSizingModeResponse) } },
    },
    409: jsonError('A sizing mode transition conflicts with the current product state.'),
    422: jsonError('The sizing mode request is invalid.'),
  },
});

// ---- catalogue batch import ------------------------------------------
registry.registerPath({
  method: 'get',
  path: '/catalogue/import/capabilities',
  tags: ['catalogue'],
  summary: 'What this deployment offers for batch import (photo reading, batch size).',
  responses: {
    200: {
      description: 'Batch import capabilities.',
      content: { 'application/json': { schema: successEnvelope(catalogueImportCapabilities) } },
    },
  },
});

for (const [path, schema, summary] of [
  [
    '/catalogue/import/uploads',
    batchUploadAuthorizationRequest,
    'Authorize up to 25 catalogue photo uploads.',
  ],
  [
    '/catalogue/import/uploads/finalize',
    batchUploadFinalizeRequest,
    'Finalize up to 25 uploaded catalogue photos.',
  ],
  [
    '/catalogue/import/clothing',
    batchCreateClothingRequest,
    'Create up to 25 clothing products, one idempotency key per row.',
  ],
] as const) {
  registry.registerPath({
    method: 'post',
    path,
    tags: ['catalogue'],
    summary,
    request: { body: { content: { 'application/json': { schema } } } },
    responses: {
      200: {
        description:
          'Every row with the status and envelope its single-item command returned. Retrying a row with the same key replays it.',
        content: { 'application/json': { schema: successEnvelope(batchResponse) } },
      },
      422: jsonError('The batch shape is invalid (empty, over 25 rows, or repeated keys).'),
      429: jsonError('Batch rate limit exceeded.'),
    },
  });
}

registry.registerPath({
  method: 'post',
  path: '/catalogue/import/extract',
  tags: ['catalogue'],
  summary: 'Read garment details printed on one accepted catalogue photo (suggestions for review).',
  request: { body: { content: { 'application/json': { schema: clothingPhotoExtractRequest } } } },
  responses: {
    200: {
      description: 'Suggested fields; any field the photo does not show is null.',
      content: { 'application/json': { schema: successEnvelope(clothingPhotoExtractResponse) } },
    },
    404: jsonError('The photo is not an accepted catalogue image of this shop.'),
    429: jsonError('The photo reader is rate limited; retry after Retry-After seconds.'),
    503: jsonError('Photo reading is not set up or the provider is unavailable.'),
  },
});

// ---- branch-scoped inventory backup ---------------------------------
registry.registerPath({
  method: 'post',
  path: '/catalogue/backup/exports',
  tags: ['catalogue'],
  summary: 'Queue an export of the active branch inventory.',
  request: { headers: idempotencyKeyHeader },
  responses: {
    200: { description: 'An existing running or recently completed export.', content: { 'application/json': { schema: successEnvelope(catalogueBackupExportStartResponse) } } },
    409: jsonError('The idempotency key is already processing or was reused for a different request.'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/catalogue/backup/exports/{jobId}',
  tags: ['catalogue'],
  summary: 'Read the status of an active-branch inventory export.',
  request: { params: z.object({ jobId: z.string().uuid() }) },
  responses: {
    200: { description: 'Export status and next eligible export time.', content: { 'application/json': { schema: successEnvelope(z.object({ job: catalogueBackupExportStatus })) } } },
    404: jsonError('The export does not belong to the active branch or is unavailable.'),
  },
});
registry.registerPath({
  method: 'get',
  path: '/catalogue/backup/exports/{jobId}/download',
  tags: ['catalogue'],
  summary: 'Download a private, expiring branch inventory ZIP.',
  request: { params: z.object({ jobId: z.string().uuid() }) },
  responses: {
    200: { description: 'Inventory backup ZIP.', content: { 'application/zip': { schema: { type: 'string', format: 'binary' } } } },
    404: jsonError('The export is not ready, expired, or outside the active branch.'),
  },
});
registry.registerPath({
  method: 'post',
  path: '/catalogue/backup/imports/preview',
  tags: ['catalogue'],
  summary: 'Validate and preview an uploaded branch inventory backup.',
  request: { headers: idempotencyKeyHeader, body: { content: { 'application/json': { schema: catalogueBackupImportPreviewRequest } } } },
  responses: {
    200: { description: 'Restore counts, conflicts, and preview expiry.', content: { 'application/json': { schema: successEnvelope(catalogueBackupImportPreview) } } },
    422: jsonError('The archive is malformed, oversized, or belongs to another branch or business.'),
  },
});
registry.registerPath({
  method: 'post',
  path: '/catalogue/backup/imports/{importId}/commit',
  tags: ['catalogue'],
  summary: 'Restore missing inventory records from a reviewed backup preview.',
  request: {
    params: z.object({ importId: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: catalogueBackupImportCommitRequest } } },
  },
  responses: {
    200: { description: 'Additive restore completed atomically.', content: { 'application/json': { schema: successEnvelope(catalogueBackupImportCommitResponse) } } },
    409: jsonError('The preview expired or inventory changed after preview.'),
    422: jsonError('The restore archive is invalid or conflicts with existing records.'),
  },
});

// ---- customers -------------------------------------------------------
registry.registerPath({
  method: 'get',
  path: '/customers',
  tags: ['customers'],
  summary: 'List live customer profiles for the active tenant with branch-scoped activity aggregates.',
  request: { query: customerListQuery },
  responses: {
    200: {
      description: 'Bounded customer directory page for authorized staff.',
      content: { 'application/json': { schema: successEnvelope(customerListResponse) } },
    },
    403: jsonError('Reservation management permission is required.'),
    422: jsonError('The customer list query or cursor is invalid.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/customers/summary',
  tags: ['customers'],
  summary: 'Read branch-aware operational customer summary counts.',
  responses: {
    200: {
      description: 'Customer summary counts calculated from active profiles and authoritative activity.',
      content: { 'application/json': { schema: successEnvelope(customerSummaryResponse) } },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The active branch could not be found.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/customers/{customerId}',
  tags: ['customers'],
  summary: 'Read one live customer profile with active-branch activity aggregates.',
  request: { params: customerParams },
  responses: {
    200: {
      description: 'Authorized live customer profile without payment evidence or provider data.',
      content: { 'application/json': { schema: successEnvelope(customerDetailResponse) } },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The customer was not found for the active tenant.'),
    422: jsonError('The customer id is invalid.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/customers/{customerId}/reservations',
  tags: ['customers'],
  summary: 'List bounded reservation history for one customer in the active branch.',
  request: { params: customerParams, query: customerHistoryQuery },
  responses: {
    200: {
      description: 'Cursor-paginated reservation history using immutable reservation snapshots.',
      content: { 'application/json': { schema: successEnvelope(customerReservationHistoryResponse) } },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The customer was not found for the active tenant.'),
    422: jsonError('The customer history query or cursor is invalid.'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/customers/{customerId}',
  tags: ['customers'],
  summary: 'Update the live customer profile without rewriting historical snapshots.',
  request: {
    params: customerParams,
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: customerEditRequest } } },
  },
  responses: {
    200: {
      description: 'Updated customer profile with branch-scoped activity aggregates.',
      content: { 'application/json': { schema: successEnvelope(customerEditResponse) } },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The customer was not found for the active tenant.'),
    409: jsonError('STALE_VERSION, STATE_CONFLICT, or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The customer edit request is invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/customers/{customerId}/archive',
  tags: ['customers'],
  summary: 'Archive a customer profile without deleting historical operational records.',
  request: {
    params: customerParams,
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: customerArchiveRequest } } },
  },
  responses: {
    200: {
      description: 'Archived customer projection.',
      content: { 'application/json': { schema: successEnvelope(customerArchiveResponse) } },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The customer was not found for the active tenant.'),
    409: jsonError('STALE_VERSION, STATE_CONFLICT, or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The customer archive request is invalid.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/customers/{customerId}/fittings',
  tags: ['customers'],
  summary: 'List bounded fitting history for one customer in the active branch.',
  request: { params: customerParams, query: customerHistoryQuery },
  responses: {
    200: {
      description: 'Cursor-paginated fitting history with safe garment and fee/payment summaries.',
      content: { 'application/json': { schema: successEnvelope(customerFittingHistoryResponse) } },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The customer was not found for the active tenant.'),
    422: jsonError('The customer history query or cursor is invalid.'),
  },
});

// ---- operations ------------------------------------------------------
registry.registerPath({
  method: 'get',
  path: '/calendar',
  tags: ['operations'],
  summary: 'Read one bounded operational calendar projection from authoritative reservations and fittings.',
  request: { query: operationalCalendarQuery },
  responses: {
    200: {
      description:
        'Reservation pickup/return and fitting events for the active branch, with tenant category facets and category IDs for associated event items. At most 2,000 events are returned; truncated is true when the bounded range contains more.',
      content: { 'application/json': { schema: successEnvelope(operationalCalendarResponse) } },
    },
    403: jsonError('Operational schedule access is required.'),
    422: jsonError('The calendar query is invalid or exceeds the bounded window.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/calendar/availability',
  tags: ['operations', 'availability'],
  summary: 'Read a bounded asset-level clothing availability timeline for the active branch.',
  request: { query: clothingAvailabilityTimelineQuery },
  responses: {
    200: {
      description:
        'Safe asset lanes with reserved/rented/unavailable ranges. Pickup and return are boundary labels on reservation ranges.',
      content: {
        'application/json': { schema: successEnvelope(clothingAvailabilityTimelineResponse) },
      },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The active branch could not be found.'),
    409: jsonError('The tenant lifecycle does not permit this operational read.'),
    422: jsonError('The clothing availability query is invalid or exceeds the bounded window.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/dashboard/overview',
  tags: ['dashboard'],
  summary:
    'Read the active branch dashboard overview from authoritative reservations, fittings, payment evidence, and customers.',
  request: { query: dashboardOverviewQuery },
  responses: {
    200: {
      description:
        'Branch-local operational counts and bounded dashboard lists. Expected Total Sales supports optional inclusive pickup-month bounds; without bounds it defaults to the current branch-local month, and all_time=true selects all months.',
      content: { 'application/json': { schema: successEnvelope(dashboardOverviewResponse) } },
    },
    403: jsonError('Reservation management permission is required.'),
    404: jsonError('The active branch could not be found.'),
    409: jsonError('The tenant lifecycle does not permit this operational read.'),
    422: jsonError('The dashboard overview month filter is invalid.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/dashboard/fittings-summary',
  tags: ['operations'],
  summary: 'Read branch-local fitting operational counts for today and the next seven days.',
  responses: {
    200: {
      description: 'Authoritative fitting counts only; no utilization or revenue analytics.',
      content: { 'application/json': { schema: successEnvelope(dashboardFittingSummaryResponse) } },
    },
    403: jsonError('Operational schedule access is required.'),
    404: jsonError('The active branch could not be found.'),
  },
});

// ---- fittings --------------------------------------------------------
registry.registerPath({
  method: 'get',
  path: '/fittings',
  tags: ['fittings'],
  summary: 'List staff fittings for the active branch with bounded operational filters.',
  request: { query: fittingListQuery },
  responses: {
    200: {
      description: 'Paginated fitting appointments for the active branch.',
      content: { 'application/json': { schema: successEnvelope(fittingListResponse) } },
    },
    403: jsonError('Fitting read permission is required.'),
    422: jsonError('The fitting list query is invalid.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/fittings/{id}',
  tags: ['fittings'],
  summary: 'Read one authoritative staff fitting projection.',
  request: { params: fittingParams },
  responses: {
    200: {
      description: 'Fitting detail with customer, garments, fee/payment summary and allowed actions.',
      content: { 'application/json': { schema: successEnvelope(fittingDetail) } },
    },
    403: jsonError('Fitting read permission is required.'),
    404: jsonError('The fitting was not found for the active tenant/branch.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/fittings/intake-options',
  tags: ['fittings'],
  summary: 'Search bounded existing-customer options for staff fitting intake.',
  request: { query: fittingIntakeQuery },
  responses: {
    200: {
      description:
        'Safe existing-customer options for deliberate staff selection; matches are advisory only.',
      content: { 'application/json': { schema: successEnvelope(fittingIntakeResponse) } },
    },
    403: jsonError('Fitting create permission is required.'),
    422: jsonError('The fitting intake query is invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/fittings',
  tags: ['fittings'],
  summary: 'Create one pending staff fitting and atomically claim capacity/guaranteed garments.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: fittingCreateRequest } } },
  },
  responses: {
    201: {
      description: 'Pending fitting created with authoritative fee and guarantee results.',
      content: { 'application/json': { schema: successEnvelope(fittingCreateResponse) } },
    },
    403: jsonError('Fitting create permission is required.'),
    409: jsonError(
      'STATE_CONFLICT, SCHEDULE_CONFLICT, CAPACITY_CONFLICT, ASSET_UNAVAILABLE, or IDEMPOTENCY_KEY_REUSED.',
    ),
    422: jsonError('The fitting create request is invalid.'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/fittings/{id}/note',
  tags: ['fittings'],
  summary: 'Update the bounded internal staff note without changing scheduling or lifecycle state.',
  request: {
    params: fittingParams,
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: fittingNoteUpdateRequest } } },
  },
  responses: {
    200: {
      description: 'Internal note updated.',
      content: { 'application/json': { schema: successEnvelope(fittingNoteUpdateResponse) } },
    },
    403: jsonError('Fitting update permission is required.'),
    404: jsonError('The fitting was not found for the active tenant/branch.'),
    409: jsonError('STATE_CONFLICT or IDEMPOTENCY_KEY_REUSED.'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/fittings/{id}/garments',
  tags: ['fittings'],
  summary: 'Atomically replace the future fitting garment preference/guarantee plan.',
  request: {
    params: fittingParams,
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: fittingGarmentPlanUpdateRequest } } },
  },
  responses: {
    200: {
      description: 'Garment plan replaced without exposing asset-selection authority to the client.',
      content: { 'application/json': { schema: successEnvelope(fittingGarmentPlanUpdateResponse) } },
    },
    403: jsonError('Fitting update permission is required.'),
    404: jsonError('The fitting was not found for the active tenant/branch.'),
    409: jsonError('STATE_CONFLICT, ASSET_UNAVAILABLE, or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The garment plan is invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/fittings/{id}/reschedule',
  tags: ['fittings'],
  summary: 'Atomically claim a replacement fitting period before releasing the current one.',
  request: {
    params: fittingParams,
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: fittingRescheduleRequest } } },
  },
  responses: {
    200: {
      description: 'Fitting rescheduled; the original remains unchanged if this command cannot win.',
      content: { 'application/json': { schema: successEnvelope(fittingActionResponse) } },
    },
    403: jsonError('Fitting reschedule permission is required.'),
    404: jsonError('The fitting was not found for the active tenant/branch.'),
    409: jsonError(
      'STATE_CONFLICT, SCHEDULE_CONFLICT, CAPACITY_CONFLICT, ASSET_UNAVAILABLE, or IDEMPOTENCY_KEY_REUSED.',
    ),
    422: jsonError('The replacement start time is invalid.'),
  },
});

for (const action of ['confirm', 'reject', 'cancel', 'complete', 'no-show'] as const) {
  const requestSchema =
    action === 'confirm'
      ? fittingConfirmRequest
      : action === 'reject'
        ? fittingRejectRequest
        : action === 'cancel'
          ? fittingCancelRequest
          : action === 'complete'
            ? fittingCompleteRequest
            : fittingNoShowRequest;
  registry.registerPath({
    method: 'post',
    path: `/fittings/{id}/${action}`,
    tags: ['fittings'],
    summary:
      action === 'no-show'
        ? 'Mark a confirmed fitting no-show after scheduled start.'
        : `${action.charAt(0).toUpperCase() + action.slice(1)} one fitting through its guarded lifecycle command.`,
    request: {
      params: fittingParams,
      headers: idempotencyKeyHeader,
      body: { content: { 'application/json': { schema: requestSchema } } },
    },
    responses: {
      200: {
        description: 'Fitting lifecycle state updated.',
        content: { 'application/json': { schema: successEnvelope(fittingActionResponse) } },
      },
      403: jsonError('The authenticated staff actor cannot perform this fitting action.'),
      404: jsonError('The fitting was not found for the active tenant/branch.'),
      409: jsonError('STATE_CONFLICT, STALE_VERSION, or IDEMPOTENCY_KEY_REUSED.'),
      422: jsonError('The fitting action request is invalid.'),
    },
  });
}

registry.registerPath({
  method: 'post',
  path: '/fittings/{id}/payment',
  tags: ['fittings', 'payments'],
  summary: 'Create the canonical pending payment intent for a positive fitting-fee obligation.',
  request: {
    params: fittingParams,
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: fittingPaymentIntentCreateRequest } } },
  },
  responses: {
    201: {
      description: 'Pending fitting-fee payment intent created; no money is implied collected.',
      content: { 'application/json': { schema: successEnvelope(fittingPaymentIntentCreateResponse) } },
    },
    403: jsonError('Fitting operation permission is required.'),
    404: jsonError('The fitting or payment method was not found for the active tenant/branch.'),
    409: jsonError('STATE_CONFLICT or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The fitting payment request is invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/fittings/{id}/payment-receipt',
  tags: ['fittings', 'payments'],
  summary: 'Attach immutable payment evidence to the fitting payment without marking funds verified.',
  request: {
    params: fittingParams,
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: fittingPaymentReceiptAttachRequest } } },
  },
  responses: {
    200: {
      description: 'Evidence attached; payment collection state remains independent.',
      content: { 'application/json': { schema: successEnvelope(fittingPaymentReceiptAttachResponse) } },
    },
    403: jsonError('Fitting operation permission is required.'),
    404: jsonError('The fitting was not found for the active tenant/branch.'),
    409: jsonError('STATE_CONFLICT, PAYMENT_PREREQUISITE_FAILED, or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The fitting payment receipt request is invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/fittings/{id}/verify-payment',
  tags: ['fittings', 'payments'],
  summary: 'Explicitly verify actual fitting-fee collection without changing fitting lifecycle state.',
  request: {
    params: fittingParams,
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: fittingPaymentVerifyRequest } } },
  },
  responses: {
    200: {
      description: 'Payment verified and allocated to the immutable fitting-fee charge.',
      content: { 'application/json': { schema: successEnvelope(fittingPaymentVerifyResponse) } },
    },
    403: jsonError(
      'payments.manage and evidence.verify are required in addition to fitting operation access.',
    ),
    404: jsonError('The fitting was not found for the active tenant/branch.'),
    409: jsonError('STATE_CONFLICT, PAYMENT_PREREQUISITE_FAILED, or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The fitting payment verification request is invalid.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/fittings/settings',
  tags: ['fittings'],
  summary: 'Read branch fitting enabled state, simultaneous capacity, strict duration and fee.',
  responses: {
    200: {
      description: 'Current branch fitting settings without hidden capacity-slot identities.',
      content: { 'application/json': { schema: successEnvelope(fittingSettings) } },
    },
    403: jsonError('Fitting settings read permission is required.'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/fittings/settings',
  tags: ['fittings'],
  summary: 'Owner-only update of branch fitting enabled state, capacity, strict duration and fixed fee.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: fittingSettingsUpdateRequest } } },
  },
  responses: {
    200: {
      description: 'Scalar fitting settings updated.',
      content: { 'application/json': { schema: successEnvelope(fittingSettingsUpdateResponse) } },
    },
    403: jsonError('Only Owner may mutate fitting configuration.'),
    409: jsonError('STATE_CONFLICT, SCHEDULE_CONFLICT, STALE_VERSION, or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The fitting settings request is invalid.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/guest/reservations/{id}',
  tags: ['guest'],
  summary: "Guest's own booking summary; `no-store` (TRD §4).",
  request: { params: z.object({ id: z.string().uuid() }), headers: guestAccessCookieHeader },
  responses: {
    200: {
      description:
        'Reservation view authorized by the reservation-scoped HttpOnly cookie. The capability is never placed in a URL or response body.',
      content: { 'application/json': { schema: successEnvelope(guestReservationView) } },
    },
    404: jsonError('Concealed: invalid, expired, or revoked capability token.'),
  },
});

// ---- finance ---------------------------------------------------------
registry.registerPath({
  method: 'get',
  path: '/payments',
  tags: ['finance'],
  summary: 'List a bounded central payment projection across reservation and fitting sources.',
  request: { query: centralPaymentsQuery },
  responses: {
    200: {
      description: 'Payments for the active branch with source identity and safe evidence/refund status.',
      content: { 'application/json': { schema: successEnvelope(centralPaymentsResponse) } },
    },
    403: jsonError('payments.view permission is required.'),
    422: jsonError('The payments query is invalid or exceeds the bounded window.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/guest/reservations/{id}/receipts',
  tags: ['finance'],
  summary: 'Attach payment evidence to a reservation (TRD §4).',
  request: {
    params: z.object({ id: z.string().uuid() }),
    headers: idempotencyKeyHeader.extend(guestAccessCookieHeader.shape),
    body: { content: { 'application/json': { schema: guestReceiptSubmitRequest } } },
  },
  responses: {
    200: {
      description: 'Receipt attached; the request moves to owner review.',
      content: { 'application/json': { schema: successEnvelope(guestReservationView) } },
    },
    409: jsonError('STATE_CONFLICT — hold already expired.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/refunds',
  tags: ['finance'],
  summary: 'Refund instruction; locked residual amount (TRD §4, §6).',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: refundCreateRequest } } },
  },
  responses: {
    201: {
      description: 'Refund instruction recorded.',
      content: { 'application/json': { schema: successEnvelope(refundCreateResponse) } },
    },
    409: jsonError('CAPACITY_CONFLICT — requested amount exceeds the remaining refundable balance.'),
  },
});

// ---- files ---------------------------------------------------------
registry.registerPath({
  method: 'post',
  path: '/uploads',
  tags: ['files'],
  summary: 'Authorize a direct-to-storage upload (TRD §4, §7).',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: uploadAuthorizationRequest } } },
  },
  responses: {
    201: {
      description: 'Upload authorized.',
      content: { 'application/json': { schema: successEnvelope(uploadAuthorizationResponse) } },
    },
    422: jsonError(`Validation failed — see ${filePurpose.options.join(', ')} for allowed purposes.`),
  },
});

// Customer components are published before the routes land in Phase 2. Keeping these late in
// registration order avoids renumbering YAML anchors for unrelated existing components.
registry.register('CustomerListQuery', customerListQuery);
registry.register('CustomerListResponse', customerListResponse);
registry.register('CustomerSummaryResponse', customerSummaryResponse);
registry.register('CustomerDetailResponse', customerDetailResponse);
registry.register('CustomerHistoryQuery', customerHistoryQuery);
registry.register('CustomerReservationHistoryResponse', customerReservationHistoryResponse);
registry.register('CustomerFittingHistoryResponse', customerFittingHistoryResponse);
registry.register('CustomerEditRequest', customerEditRequest);
registry.register('CustomerEditResponse', customerEditResponse);
registry.register('CustomerArchiveRequest', customerArchiveRequest);
registry.register('CustomerArchiveResponse', customerArchiveResponse);

// ---- storefront CMS, settings, and guest booking ---------------------------
const slugParams = z.object({ slug: z.string().min(1) });
const guestIdParams = z.object({ id: z.string().uuid() });
const jsonBody = (schema: z.ZodTypeAny) => ({ content: { 'application/json': { schema } } });

registry.registerPath({
  method: 'get',
  path: '/settings/business-hours',
  tags: ['settings'],
  summary: 'Read authoritative Business Hours for the active branch.',
  request: {},
  responses: {
    200: {
      description: 'Active-branch Business Hours.',
      content: { 'application/json': { schema: successEnvelope(branchBusinessHours) } },
    },
    403: jsonError('Business Hours read permission is required.'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/settings/business-hours',
  tags: ['settings'],
  summary: 'Owner-only replacement of active-branch Business Hours.',
  request: {
    headers: idempotencyKeyHeader,
    body: jsonBody(updateBranchBusinessHoursRequest),
  },
  responses: {
    200: {
      description: 'Business Hours updated.',
      content: { 'application/json': { schema: successEnvelope(branchBusinessHours) } },
    },
    403: jsonError('Only an authorized owner may mutate Business Hours.'),
    409: jsonError('SCHEDULE_CONFLICT, STALE_VERSION, or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The Business Hours request is invalid.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/settings/business-hours/closures',
  tags: ['settings'],
  summary: 'List special whole-day closures for the active branch.',
  request: { query: branchClosureListQuery },
  responses: {
    200: {
      description: 'Paginated active-branch closed dates.',
      content: { 'application/json': { schema: successEnvelope(branchClosureListResponse) } },
    },
    403: jsonError('Business Hours read permission is required.'),
    422: jsonError('The closed-date list window is invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/settings/business-hours/closures',
  tags: ['settings'],
  summary: 'Owner-only creation of a special whole-day branch closure.',
  request: {
    headers: idempotencyKeyHeader,
    body: jsonBody(branchClosureCreateRequest),
  },
  responses: {
    201: {
      description: 'Branch closed date created.',
      content: { 'application/json': { schema: successEnvelope(branchClosureMutationResponse) } },
    },
    403: jsonError('Only an authorized owner may mutate Business Hours.'),
    409: jsonError('SCHEDULE_CONFLICT or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The closed-date request is invalid.'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/settings/business-hours/closures/{closureId}',
  tags: ['settings'],
  summary: 'Owner-only update of one special branch closed date.',
  request: {
    params: branchClosureParams,
    headers: idempotencyKeyHeader,
    body: jsonBody(branchClosureUpdateRequest),
  },
  responses: {
    200: {
      description: 'Branch closed date updated.',
      content: { 'application/json': { schema: successEnvelope(branchClosureMutationResponse) } },
    },
    403: jsonError('Only an authorized owner may mutate Business Hours.'),
    404: jsonError('The closed date was not found for the active branch.'),
    409: jsonError('SCHEDULE_CONFLICT, STALE_VERSION, or IDEMPOTENCY_KEY_REUSED.'),
    422: jsonError('The closed-date request is invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/settings/business-hours/closures/{closureId}/remove',
  tags: ['settings'],
  summary: 'Owner-only removal of one special branch closed date.',
  request: {
    params: branchClosureParams,
    headers: idempotencyKeyHeader,
    body: jsonBody(branchClosureRemoveRequest),
  },
  responses: {
    200: {
      description: 'Branch closed date removed.',
      content: { 'application/json': { schema: successEnvelope(branchClosureRemoveResponse) } },
    },
    403: jsonError('Only an authorized owner may mutate Business Hours.'),
    404: jsonError('The closed date was not found for the active branch.'),
    409: jsonError('STALE_VERSION or IDEMPOTENCY_KEY_REUSED.'),
  },
});

const extraPaths: Array<{
  method: 'get' | 'post' | 'patch';
  path: string;
  tag: string;
  summary: string;
  request: Record<string, unknown>;
  schema: z.ZodTypeAny;
  successStatus?: 200 | 201;
  turnstileProtected?: boolean;
}> = [
  {
    method: 'get',
    path: '/storefront',
    tag: 'storefront-cms',
    summary: 'Storefront document, status, policy, and publish readiness.',
    request: {},
    schema: storefrontSettings,
  },
  {
    method: 'get',
    path: '/storefront/preview',
    tag: 'storefront-cms',
    summary: 'Short-lived owner preview credential for the storefront, published or not.',
    request: {},
    schema: storefrontPreviewLink,
  },
  {
    method: 'patch',
    path: '/storefront',
    tag: 'storefront-cms',
    summary: 'Replace the storefront document (version checked).',
    request: { headers: idempotencyKeyHeader, body: jsonBody(updateStorefrontRequest) },
    schema: storefrontSettings,
  },
  {
    method: 'post',
    path: '/storefront/slug',
    tag: 'storefront-cms',
    summary: 'Change the public storefront address.',
    request: { headers: idempotencyKeyHeader, body: jsonBody(updateStorefrontSlugRequest) },
    schema: storefrontSettings,
  },
  {
    method: 'post',
    path: '/storefront/publish',
    tag: 'storefront-cms',
    summary: 'Publish once readiness checks pass.',
    request: { headers: idempotencyKeyHeader, body: jsonBody(storefrontTransitionRequest) },
    schema: storefrontSettings,
  },
  {
    method: 'post',
    path: '/storefront/unpublish',
    tag: 'storefront-cms',
    summary: 'Take the storefront offline.',
    request: { headers: idempotencyKeyHeader, body: jsonBody(storefrontTransitionRequest) },
    schema: storefrontSettings,
  },
  {
    method: 'post',
    path: '/storefront/policies',
    tag: 'storefront-cms',
    summary: 'Publish a new immutable rental policy version.',
    request: { headers: idempotencyKeyHeader, body: jsonBody(publishStorefrontPolicyRequest) },
    schema: storefrontSettings,
  },
  {
    method: 'get',
    path: '/settings/business',
    tag: 'settings',
    summary: 'Business information and fixed regional settings.',
    request: {},
    schema: businessSettings,
  },
  {
    method: 'patch',
    path: '/settings/business',
    tag: 'settings',
    summary: 'Update business information (version checked).',
    request: { headers: idempotencyKeyHeader, body: jsonBody(updateBusinessSettingsRequest) },
    schema: businessSettings,
  },
  {
    method: 'get',
    path: '/settings/notifications',
    tag: 'settings',
    summary: 'Email notification preferences.',
    request: {},
    schema: notificationSettings,
  },
  {
    method: 'patch',
    path: '/settings/notifications',
    tag: 'settings',
    summary: 'Update email notification preferences (version checked).',
    request: { headers: idempotencyKeyHeader, body: jsonBody(updateNotificationSettingsRequest) },
    schema: notificationSettings,
  },
  {
    method: 'get',
    path: '/public/stores/{slug}/fitting-slots',
    tag: 'guest',
    summary: 'Open fitting start times for one date.',
    request: { params: slugParams, query: fittingSlotsQuery },
    schema: fittingSlotsResponse,
  },
  {
    method: 'post',
    path: '/public/stores/{slug}/fittings',
    tag: 'guest',
    summary:
      'Guest requests a fitting without email verification; Turnstile protects submission and it starts pending for staff review.',
    request: { params: slugParams, headers: idempotencyKeyHeader, body: jsonBody(guestFittingRequest) },
    schema: guestFittingCreated,
    successStatus: 201,
    turnstileProtected: true,
  },
  {
    method: 'post',
    path: '/guest/reservations/{id}/uploads',
    tag: 'guest',
    summary: 'Authorize one receipt upload using the reservation-scoped HttpOnly cookie.',
    request: {
      params: guestIdParams,
      headers: guestAccessCookieHeader,
      body: jsonBody(guestReceiptUploadRequest),
    },
    schema: guestReceiptUploadResponse,
  },
];
for (const entry of extraPaths) {
  registry.registerPath({
    method: entry.method,
    path: entry.path,
    tags: [entry.tag],
    summary: entry.summary,
    request: entry.request,
    responses: {
      [entry.successStatus ?? 200]: {
        description: 'Success.',
        content: { 'application/json': { schema: successEnvelope(entry.schema) } },
      },
      ...(entry.turnstileProtected ? { 403: jsonError('The Turnstile submission check failed.') } : {}),
      409: jsonError('A newer version exists or an identical request is in progress.'),
      422: jsonError('Validation failed.'),
    },
  });
}
// ---- pilot billing, start trial, payment methods, and held-reservation resume ----------------
registry.registerPath({
  method: 'post',
  path: '/onboarding/{onboardingId}/start-trial',
  tags: ['onboarding'],
  summary: 'Choose the Standard plan and provision the workspace with a 14-day trial in one command.',
  request: {
    params: z.object({ onboardingId: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: startTrialRequest } } },
  },
  responses: {
    201: {
      description: 'Tenant graph provisioned and trial started (replays return the same body).',
      content: { 'application/json': { schema: successEnvelope(tenantBootstrapResponse) } },
    },
    404: jsonError('The onboarding was not found for this account.'),
    409: jsonError('TRIAL_CONSUMED, or the onboarding is not eligible, or the key is in progress.'),
    429: jsonError('Start-trial rate limit exceeded.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/billing',
  tags: ['billing'],
  summary: "The workspace's plan, access state, Drezivo payment methods, and payment history.",
  responses: {
    200: {
      description: 'Billing overview. Works while the workspace is read-only or locked.',
      content: { 'application/json': { schema: successEnvelope(billingOverview) } },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/billing/payment-methods/{paymentMethodId}/qr',
  tags: ['billing'],
  summary: "QR image of one of Drezivo's active payment methods (raw bytes, private, max-age=300).",
  request: { params: z.object({ paymentMethodId: z.string().uuid() }) },
  responses: {
    200: {
      description: 'The QR image.',
      content: {
        'image/png': { schema: z.string() },
        'image/jpeg': { schema: z.string() },
        'image/webp': { schema: z.string() },
      },
    },
    404: jsonError('No active method with a QR image.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/billing/payments',
  tags: ['billing'],
  summary: 'Owner submits proof of a subscription payment for operator review.',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: submitSubscriptionPaymentRequest } } },
  },
  responses: {
    201: {
      description: 'Payment recorded as pending review (replays return the same body).',
      content: { 'application/json': { schema: successEnvelope(submitSubscriptionPaymentResponse) } },
    },
    403: jsonError('Only the owner can pay.'),
    409: jsonError('PAYMENT_ALREADY_PENDING, or an identical request is in progress.'),
    422: jsonError('Unknown payment method or proof file.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/payment-methods',
  tags: ['payments'],
  summary: 'Add an online payment method (at most 5 active online methods).',
  request: {
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: createPaymentMethodRequest } } },
  },
  responses: {
    201: {
      description: 'Payment method created (replays return the same body).',
      content: { 'application/json': { schema: successEnvelope(paymentMethodSettingsItem) } },
    },
    403: jsonError('Payment management permission is required.'),
    409: jsonError('PAYMENT_METHOD_LIMIT, or an identical request is in progress.'),
    422: jsonError('The payment method is invalid.'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/payment-methods/{paymentMethodId}/archive',
  tags: ['payments'],
  summary: 'Remove an online payment method (archived; past reservations keep it).',
  request: {
    params: z.object({ paymentMethodId: z.string().uuid() }),
    headers: idempotencyKeyHeader,
    body: { content: { 'application/json': { schema: archivePaymentMethodRequest } } },
  },
  responses: {
    200: {
      description: 'Payment method archived (active and storefront_enabled false).',
      content: { 'application/json': { schema: successEnvelope(paymentMethodSettingsItem) } },
    },
    404: jsonError('The payment method could not be found for this workspace.'),
    409: jsonError('STATE_CONFLICT for a stale version; cash cannot be archived.'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/reservations/{reservationId}/hold',
  tags: ['reservations'],
  summary: 'Resume a held staff reservation: the create response shape while it is still held.',
  request: { params: z.object({ reservationId: z.string().uuid() }) },
  responses: {
    200: {
      description: 'The held reservation and its payment instructions.',
      content: { 'application/json': { schema: successEnvelope(staffReservationCreateResponse) } },
    },
    404: jsonError('The reservation was not found in the active branch.'),
    409: jsonError('The reservation is no longer held.'),
  },
});

const generator = new OpenApiGeneratorV31(registry.definitions);
const document = generator.generateDocument({
  openapi: '3.1.0',
  info: {
    title: 'Drezivo API',
    version: contractVersion,
    description:
      'Generated from @drezivo/contracts Zod schemas. Do not hand-edit — run `npm run openapi:generate`.',
  },
  servers: [{ url: '/api/v1' }],
});

const header = [
  '# GENERATED FILE — do not hand-edit.',
  '# Source of truth: src/**/*.ts (Zod schemas), built by openapi/generate.ts.',
  '# Regenerate with `npm run openapi:generate`; CI fails the release if this file drifts',
  '# from the schemas (.github/workflows/release.yml).',
  '',
].join('\n');

writeFileSync(resolve(process.cwd(), 'openapi/drezivo.v1.yaml'), header + toYaml(document));
