"use client";

import {
  abandonOwnerOnboardingRequest,
  actorContext,
  apiEnvelope,
  bootstrapTenantRequest,
  catalogueCategory,
  catalogueCategoryList,
  catalogueBackupExportStartResponse,
  catalogueBackupImportCommitRequest,
  catalogueBackupImportCommitResponse,
  catalogueBackupImportPreview,
  catalogueBackupImportPreviewRequest,
  createCatalogueCategoryRequest,
  createClothingVariantRequest,
  createClothingVariantResponse,
  changeClothingSizingModeRequest,
  changeClothingSizingModeResponse,
  clothingDetail,
  clothingListQuery,
  clothingListResponse,
  archiveClothingRequest,
  archiveClothingResponse,
  createClothingRequest,
  publishClothingRequest,
  publishClothingResponse,
  removeClothingVariantRequest,
  restoreClothingRequest,
  restoreClothingResponse,
  updateClothingVariantLifecycleRequest,
  reservationCancelRequest,
  reservationCancelResponse,
  reservationEditRequest,
  reservationEditResponse,
  reservationCompleteRequest,
  reservationCompleteResponse,
  reservationConfirmRequest,
  reservationConfirmResponse,
  reservationPaymentReceiptAttachRequest,
  reservationPaymentReceiptAttachResponse,
  reservationPaymentVerifyRequest,
  reservationPaymentVerifyResponse,
  reservationDetail,
  reservationPaymentReceiptsResponse,
  reservationInspectionRequest,
  reservationInspectionResponse,
  reservationListQuery,
  reservationListResponse,
  reservationPickupRequest,
  reservationPickupResponse,
  reservationUndoPickupRequest,
  reservationUndoPickupResponse,
  reservationRejectRequest,
  reservationRejectResponse,
  reservationReturnRequest,
  reservationReturnResponse,
  staffReservationAvailabilityCalendarQuery,
  staffReservationAvailabilityCalendarResponse,
  staffReservationAvailabilityCheckQuery,
  staffReservationAvailabilityCheckResponse,
  staffReservationCompleteRequest,
  staffReservationCompleteResponse,
  staffReservationCreateRequest,
  staffReservationCreateResponse,
  staffReservationDraftQuoteResponse,
  staffReservationAtomicCreateRequest,
  staffReservationAtomicCreateResponse,
  staffReservationIntakeQuery,
  staffReservationIntakeResponse,
  updateClothingVariantLifecycleResponse,
  createClothingResponse,
  removeCatalogueCategoryResponse,
  measurementGuide,
  measurementGuideDefaultResponse,
  replaceClothingImagesRequest,
  replaceClothingImagesResponse,
  saveMeasurementGuideRequest,
  uploadAuthorizationRequest,
  uploadAuthorizationResponse,
  uploadFinalizeResponse,
  chooseOnboardingPlanRequest,
  changeSubscriptionPlanRequest,
  createOwnerOnboardingRequest,
  onboardingActorContext,
  termsAcceptanceRequest,
  termsAcceptanceResponse,
  organizationOnboarding,
  createMembershipInvitationRequest,
  claimMembershipInvitationRequest,
  membershipInvitation,
  membershipInvitationList,
  memberRosterResponse,
  paginationRequest,
  publicPlanCatalogResponse,
  resendMembershipInvitationRequest,
  cancelMembershipInvitationRequest,
  memberRemovalResponse,
  type MemberRemovalResponse,
  paymentMethodSettingsItem,
  branchBusinessHours,
  branchClosureCreateRequest,
  branchClosureListQuery,
  branchClosureListResponse,
  branchClosureMutationResponse,
  branchClosureRemoveRequest,
  branchClosureRemoveResponse,
  branchClosureUpdateRequest,
  businessSettings,
  notificationSettings,
  publishStorefrontPolicyRequest,
  storefrontPreviewLink,
  billingOverview,
  submitSubscriptionPaymentRequest,
  submitSubscriptionPaymentResponse,
  startTrialRequest,
  createPaymentMethodRequest,
  archivePaymentMethodRequest,
  storefrontSettings,
  storefrontTransitionRequest,
  updateBranchBusinessHoursRequest,
  updateBusinessSettingsRequest,
  updateNotificationSettingsRequest,
  updateStorefrontRequest,
  updateStorefrontSlugRequest,
  paymentMethodSettingsList,
  paymentRenterStepsSetting,
  updatePaymentRenterStepsRequest,
  tenantBootstrapResponse,
  updatePaymentMethodSettingsRequest,
  updateCatalogueCategoryRequest,
  updateCatalogueCategoryStatusRequest,
  updateClothingProductRequest,
  updateClothingProductResponse,
  updateClothingVariantRequest,
  updateClothingVariantResponse,
  updatePhysicalAssetStateRequest,
  updatePhysicalAssetStateResponse,
  workspaceList,
  clothingAvailabilityTimelineQuery,
  clothingAvailabilityTimelineResponse,
  dashboardFittingSummaryResponse,
  dashboardOverviewQuery,
  dashboardOverviewResponse,
  operationalCalendarQuery,
  operationalCalendarResponse,
  fittingActionResponse,
  fittingCancelRequest,
  fittingCompleteRequest,
  fittingConfirmRequest,
  fittingCreateRequest,
  fittingCreateResponse,
  fittingDetail,
  fittingIntakeQuery,
  fittingIntakeResponse,
  fittingListQuery,
  fittingListResponse,
  fittingNoShowRequest,
  fittingRejectRequest,
  fittingRescheduleRequest,
  fittingSettings,
  fittingSettingsUpdateRequest,
  fittingSettingsUpdateResponse,
  customerListQuery,
  customerListResponse,
  customerArchiveRequest,
  customerArchiveResponse,
  customerDetailResponse,
  customerEditRequest,
  customerEditResponse,
  customerHistoryQuery,
  customerFittingHistoryResponse,
  customerReservationHistoryResponse,
  customerSummaryResponse,
  type AbandonOwnerOnboardingRequest,
  type ActorContext,
  type BootstrapTenantRequest,
  type ChooseOnboardingPlanRequest,
  type CatalogueCategory,
  type CatalogueCategoryList,
  type CreateCatalogueCategoryRequest,
  type CreateClothingVariantRequest,
  type CreateClothingVariantResponse,
  type ChangeClothingSizingModeRequest,
  type ChangeClothingSizingModeResponse,
  type ClothingDetail,
  type ClothingListQuery,
  type ClothingListResponse,
  type ArchiveClothingRequest,
  type ArchiveClothingResponse,
  type CreateClothingRequest,
  type PublishClothingRequest,
  type PublishClothingResponse,
  type RemoveClothingVariantRequest,
  type RestoreClothingRequest,
  type RestoreClothingResponse,
  type UpdateClothingVariantLifecycleRequest,
  type ReservationCancelRequest,
  type ReservationCancelResponse,
  type ReservationEditRequestInput,
  type ReservationEditResponse,
  type ReservationCompleteRequest,
  type ReservationCompleteResponse,
  type ReservationConfirmRequest,
  type ReservationConfirmResponse,
  type ReservationPaymentReceiptAttachRequest,
  type ReservationPaymentReceiptAttachResponse,
  type ReservationPaymentVerifyRequest,
  type ReservationPaymentVerifyResponse,
  type ReservationDetail,
  type ReservationPaymentReceiptsResponse,
  type ReservationInspectionRequest,
  type ReservationInspectionResponse,
  type ReservationListQuery,
  type ReservationListResponse,
  type ReservationPickupRequest,
  type ReservationPickupResponse,
  type ReservationUndoPickupResponse,
  type ReservationRejectRequest,
  type ReservationRejectResponse,
  type ReservationReturnRequest,
  type ReservationReturnResponse,
  type StaffReservationAvailabilityCalendarQuery,
  type StaffReservationAvailabilityCalendarResponse,
  type StaffReservationAvailabilityCheckQuery,
  type StaffReservationAvailabilityCheckResponse,
  type StaffReservationCompleteRequest,
  type StaffReservationCompleteResponse,
  type StaffReservationCreateRequest,
  type StaffReservationCreateResponse,
  type StaffReservationDraftQuoteResponse,
  type StaffReservationAtomicCreateRequest,
  type StaffReservationAtomicCreateResponse,
  type StaffReservationIntakeQuery,
  type StaffReservationIntakeResponse,
  type UpdateClothingVariantLifecycleResponse,
  type CreateClothingResponse,
  type RemoveCatalogueCategoryResponse,
  type MeasurementGuide,
  type MeasurementGuideDefaultResponse,
  type ReplaceClothingImagesRequest,
  type ReplaceClothingImagesResponse,
  type SaveMeasurementGuideRequest,
  type UploadAuthorizationRequest,
  type UploadAuthorizationResponse,
  type UploadFinalizeResponse,
  type CatalogueBackupExportStatus,
  type CatalogueBackupImportCommitResponse,
  type CatalogueBackupImportPreview,
  type CreateOwnerOnboardingRequest,
  type OnboardingActorContext,
  type TermsAcceptanceRequest,
  type TermsAcceptanceResponse,
  type OrganizationOnboarding,
  type CreateMembershipInvitationRequest,
  type MembershipInvitation,
  type MembershipInvitationList,
  type MemberRosterResponse,
  type PaginationRequest,
  type PaymentMethodSettingsItem,
  type PaymentRenterStepsSetting,
  type BranchBusinessHours,
  type BranchClosureCreateRequest,
  type BranchClosureListQuery,
  type BranchClosureListResponse,
  type BranchClosureMutationResponse,
  type BranchClosureRemoveRequest,
  type BranchClosureRemoveResponse,
  type BranchClosureUpdateRequest,
  type BusinessSettings,
  type NotificationSettings,
  type PublishStorefrontPolicyRequest,
  type StorefrontPreviewLink,
  type BillingOverview,
  type SubmitSubscriptionPaymentRequest,
  type SubmitSubscriptionPaymentResponse,
  type CreatePaymentMethodRequest,
  type ArchivePaymentMethodRequest,
  type StorefrontSettings,
  type UpdateBranchBusinessHoursRequest,
  type UpdateBusinessSettingsRequest,
  type UpdateNotificationSettingsRequest,
  type UpdateStorefrontRequest,
  type UpdateStorefrontSlugRequest,
  type PaymentMethodSettingsList,
  type TenantBootstrapResponse,
  type UpdatePaymentMethodSettingsRequest,
  type UpdatePaymentRenterStepsRequest,
  type UpdateCatalogueCategoryRequest,
  type UpdateCatalogueCategoryStatusRequest,
  type UpdateClothingProductRequest,
  type UpdateClothingProductResponse,
  type UpdateClothingVariantRequest,
  type UpdateClothingVariantResponse,
  type UpdatePhysicalAssetStateRequest,
  type UpdatePhysicalAssetStateResponse,
  type WorkspaceList,
  type ClothingAvailabilityTimelineQuery,
  type ClothingAvailabilityTimelineResponse,
  type DashboardFittingSummaryResponse,
  type DashboardOverviewQuery,
  type DashboardOverviewResponse,
  type OperationalCalendarQuery,
  type OperationalCalendarResponse,
  type FittingActionResponse,
  type FittingCancelRequest,
  type FittingCompleteRequest,
  type FittingConfirmRequest,
  type FittingCreateRequest,
  type FittingCreateResponse,
  type FittingDetail,
  type FittingIntakeQuery,
  type FittingIntakeResponse,
  type FittingListQuery,
  type FittingListResponse,
  type FittingNoShowRequest,
  type FittingRejectRequest,
  type FittingRescheduleRequest,
  type FittingSettings,
  type FittingSettingsUpdateRequest,
  type FittingSettingsUpdateResponse,
  type CustomerListQuery,
  type CustomerListResponse,
  type CustomerArchiveRequest,
  type CustomerArchiveResponse,
  type CustomerDetailResponse,
  type CustomerEditRequest,
  type CustomerEditResponse,
  type CustomerHistoryQuery,
  type CustomerFittingHistoryResponse,
  type CustomerReservationHistoryResponse,
  type CustomerSummaryResponse,
  batchResponse,
  catalogueImportCapabilities,
  clothingPhotoExtractResponse,
  type BatchCreateClothingRequest,
  type BatchResponse,
  type BatchUploadAuthorizationRequest,
  type BatchUploadFinalizeRequest,
  type CatalogueImportCapabilities,
  type ClothingPhotoExtractResponse,
  type PublicPlanCatalogResponse,
  type ChangeSubscriptionPlanRequest,
  subscriptionSummary,
  type SubscriptionSummary,
} from "@drezivo/contracts";

type TokenGetter = () => Promise<string | null>;

type ApiResult<T> = {
  data: T;
  requestId: string;
};

export class DrezivoApiError extends Error {
  readonly code: string;
  readonly requestId: string | null;
  readonly status: number;
  readonly validationIssues: readonly { code: string; path: string }[] | null;

  constructor(
    message: string,
    options: {
      code?: string;
      requestId?: string | null;
      status: number;
      validationIssues?: readonly { code: string; path: string }[];
    }
  ) {
    super(message);
    this.name = "DrezivoApiError";
    this.code = options.code ?? "INTERNAL_ERROR";
    this.requestId = options.requestId ?? null;
    this.status = options.status;
    this.validationIssues = options.validationIssues ?? null;
  }
}

export function createDrezivoApiClient(getToken: TokenGetter) {
  return {
    getPublicPlanCatalog: () =>
      request<PublicPlanCatalogResponse>({
        getToken,
        method: "GET",
        path: "/api/v1/plans",
        responseSchema: apiEnvelope(publicPlanCatalogResponse),
      }),
    getCurrentOnboarding: () =>
      request<OnboardingActorContext>({
        getToken,
        method: "GET",
        path: "/api/v1/onboarding/current",
        responseSchema: apiEnvelope(onboardingActorContext),
      }),
    acceptAccountTerms: (input: TermsAcceptanceRequest, idempotencyKey: string) =>
      request<TermsAcceptanceResponse>({
        getToken,
        body: termsAcceptanceRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/account/terms-acceptance",
        responseSchema: apiEnvelope(termsAcceptanceResponse),
      }),
    createOnboarding: (input: CreateOwnerOnboardingRequest, idempotencyKey: string) =>
      request<OrganizationOnboarding>({
        getToken,
        body: createOwnerOnboardingRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/onboarding",
        responseSchema: apiEnvelope(organizationOnboarding),
      }),
    selectOnboardingPlan: (
      onboardingId: string,
      input: ChooseOnboardingPlanRequest,
      idempotencyKey: string
    ) =>
      request<OrganizationOnboarding>({
        getToken,
        body: chooseOnboardingPlanRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/onboarding/${encodeURIComponent(onboardingId)}/plan`,
        responseSchema: apiEnvelope(organizationOnboarding),
      }),
    abandonOnboarding: (
      onboardingId: string,
      input: AbandonOwnerOnboardingRequest,
      idempotencyKey: string
    ) =>
      request<OrganizationOnboarding>({
        getToken,
        body: abandonOwnerOnboardingRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/onboarding/${encodeURIComponent(onboardingId)}/abandon`,
        responseSchema: apiEnvelope(organizationOnboarding),
      }),
    /** Uses the already-persisted plan choice; legacy clients default to Standard on the API. */
    startOnboardingTrial: (onboardingId: string, idempotencyKey: string) =>
      request<TenantBootstrapResponse>({
        getToken,
        body: startTrialRequest.parse({}),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/onboarding/${encodeURIComponent(onboardingId)}/start-trial`,
        responseSchema: apiEnvelope(tenantBootstrapResponse),
      }),
    bootstrapOnboarding: (
      onboardingId: string,
      input: BootstrapTenantRequest,
      idempotencyKey: string
    ) =>
      request<TenantBootstrapResponse>({
        getToken,
        body: bootstrapTenantRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/onboarding/${encodeURIComponent(onboardingId)}/bootstrap`,
        responseSchema: apiEnvelope(tenantBootstrapResponse),
      }),
    getWorkspaces: (input: PaginationRequest = { limit: 20 }) => {
      const query = paginationRequest.parse(input);
      const searchParams = new URLSearchParams({ limit: String(query.limit) });
      if (query.cursor) searchParams.set("cursor", query.cursor);
      return request<WorkspaceList>({
        getToken,
        method: "GET",
        path: `/api/v1/workspaces?${searchParams.toString()}`,
        responseSchema: apiEnvelope(workspaceList),
      });
    },
    claimMembershipInvitation: (invitationId: string, idempotencyKey: string) =>
      request<ActorContext>({
        getToken,
        body: claimMembershipInvitationRequest.parse({}),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/membership-invitations/${encodeURIComponent(invitationId)}/claim`,
        responseSchema: apiEnvelope(actorContext),
      }),
    getActorContext: () =>
      request<ActorContext>({
        getToken,
        method: "GET",
        path: "/api/v1/actor-context",
        responseSchema: apiEnvelope(actorContext),
      }),
    getMemberRoster: () =>
      request<MemberRosterResponse>({
        getToken,
        method: "GET",
        path: "/api/v1/members",
        responseSchema: apiEnvelope(memberRosterResponse),
      }),
    removeMember: (membershipId: string, idempotencyKey: string) =>
      request<MemberRemovalResponse>({
        getToken,
        body: {},
        idempotencyKey,
        method: "POST",
        path: `/api/v1/members/${encodeURIComponent(membershipId)}/remove`,
        responseSchema: apiEnvelope(memberRemovalResponse),
      }),
    getMembershipInvitations: (input: PaginationRequest) => {
      const query = paginationRequest.parse(input);
      const searchParams = new URLSearchParams({ limit: String(query.limit) });
      if (query.cursor) searchParams.set("cursor", query.cursor);
      return request<MembershipInvitationList>({
        getToken,
        method: "GET",
        path: `/api/v1/membership-invitations?${searchParams.toString()}`,
        responseSchema: apiEnvelope(membershipInvitationList),
      });
    },
    createMembershipInvitation: (
      input: CreateMembershipInvitationRequest,
      idempotencyKey: string
    ) =>
      request<MembershipInvitation>({
        getToken,
        body: createMembershipInvitationRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/membership-invitations",
        responseSchema: apiEnvelope(membershipInvitation),
      }),
    resendMembershipInvitation: (invitationId: string, idempotencyKey: string) =>
      request<MembershipInvitation>({
        getToken,
        body: resendMembershipInvitationRequest.parse({}),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/membership-invitations/${encodeURIComponent(invitationId)}/resend`,
        responseSchema: apiEnvelope(membershipInvitation),
      }),
    cancelMembershipInvitation: (invitationId: string, idempotencyKey: string) =>
      request<MembershipInvitation>({
        getToken,
        body: cancelMembershipInvitationRequest.parse({}),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/membership-invitations/${encodeURIComponent(invitationId)}/cancel`,
        responseSchema: apiEnvelope(membershipInvitation),
      }),
    getOperationalCalendar: (input: OperationalCalendarQuery) => {
      const query = operationalCalendarQuery.parse(input);
      const searchParams = new URLSearchParams({ start: query.start, end: query.end });

      return request<OperationalCalendarResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/calendar?${searchParams.toString()}`,
        responseSchema: apiEnvelope(operationalCalendarResponse),
      });
    },
    getDashboardOverview: (input?: DashboardOverviewQuery) => {
      const query = dashboardOverviewQuery.parse(input ?? {});
      const searchParams = new URLSearchParams();
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) searchParams.set(key, value);
      }
      const queryString = searchParams.toString();

      return request<DashboardOverviewResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/dashboard/overview${queryString ? `?${queryString}` : ""}`,
        responseSchema: apiEnvelope(dashboardOverviewResponse),
      });
    },
    getCustomers: (input: CustomerListQuery) => {
      const query = customerListQuery.parse(input);
      const searchParams = new URLSearchParams({
        limit: String(query.limit),
        status: query.status,
      });
      if (query.cursor) searchParams.set("cursor", query.cursor);
      if (query.search) searchParams.set("search", query.search);

      return request<CustomerListResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/customers?${searchParams.toString()}`,
        responseSchema: apiEnvelope(customerListResponse),
      });
    },
    getCustomerSummary: () =>
      request<CustomerSummaryResponse>({
        getToken,
        method: "GET",
        path: "/api/v1/customers/summary",
        responseSchema: apiEnvelope(customerSummaryResponse),
      }),
    getCustomerDetail: (customerId: string) =>
      request<CustomerDetailResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/customers/${encodeURIComponent(customerId)}`,
        responseSchema: apiEnvelope(customerDetailResponse),
      }),
    getCustomerReservations: (customerId: string, input: CustomerHistoryQuery) => {
      const query = customerHistoryQuery.parse(input);
      const searchParams = new URLSearchParams({ limit: String(query.limit) });
      if (query.cursor) searchParams.set("cursor", query.cursor);
      return request<CustomerReservationHistoryResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/customers/${encodeURIComponent(customerId)}/reservations?${searchParams.toString()}`,
        responseSchema: apiEnvelope(customerReservationHistoryResponse),
      });
    },
    getCustomerFittings: (customerId: string, input: CustomerHistoryQuery) => {
      const query = customerHistoryQuery.parse(input);
      const searchParams = new URLSearchParams({ limit: String(query.limit) });
      if (query.cursor) searchParams.set("cursor", query.cursor);
      return request<CustomerFittingHistoryResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/customers/${encodeURIComponent(customerId)}/fittings?${searchParams.toString()}`,
        responseSchema: apiEnvelope(customerFittingHistoryResponse),
      });
    },
    updateCustomer: (customerId: string, input: CustomerEditRequest, idempotencyKey: string) =>
      request<CustomerEditResponse>({
        getToken,
        body: customerEditRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/customers/${encodeURIComponent(customerId)}`,
        responseSchema: apiEnvelope(customerEditResponse),
      }),
    archiveCustomer: (customerId: string, input: CustomerArchiveRequest, idempotencyKey: string) =>
      request<CustomerArchiveResponse>({
        getToken,
        body: customerArchiveRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/customers/${encodeURIComponent(customerId)}/archive`,
        responseSchema: apiEnvelope(customerArchiveResponse),
      }),
    getPaymentMethodSettings: () =>
      request<PaymentMethodSettingsList>({
        getToken,
        method: "GET",
        path: "/api/v1/payment-methods",
        responseSchema: apiEnvelope(paymentMethodSettingsList),
      }),
    updatePaymentRenterSteps: (input: UpdatePaymentRenterStepsRequest, idempotencyKey: string) =>
      request<PaymentRenterStepsSetting>({
        getToken,
        body: updatePaymentRenterStepsRequest.parse(input),
        idempotencyKey,
        method: "PUT",
        path: "/api/v1/payment-methods/renter-steps",
        responseSchema: apiEnvelope(paymentRenterStepsSetting),
      }),
    createPaymentMethod: (input: CreatePaymentMethodRequest, idempotencyKey: string) =>
      request<PaymentMethodSettingsItem>({
        getToken,
        body: createPaymentMethodRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/payment-methods",
        responseSchema: apiEnvelope(paymentMethodSettingsItem),
      }),
    archivePaymentMethod: (
      paymentMethodId: string,
      input: ArchivePaymentMethodRequest,
      idempotencyKey: string
    ) =>
      request<PaymentMethodSettingsItem>({
        getToken,
        body: archivePaymentMethodRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/payment-methods/${encodeURIComponent(paymentMethodId)}/archive`,
        responseSchema: apiEnvelope(paymentMethodSettingsItem),
      }),
    getBilling: () =>
      request<BillingOverview>({
        getToken,
        method: "GET",
        path: "/api/v1/billing",
        responseSchema: apiEnvelope(billingOverview),
      }),
    /** Owner only. On Free, starts the eligible 14-day trial of the chosen paid plan. */
    changeSubscriptionPlan: (input: ChangeSubscriptionPlanRequest, idempotencyKey: string) =>
      request<SubscriptionSummary>({
        getToken,
        body: changeSubscriptionPlanRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/subscription/plan",
        responseSchema: apiEnvelope(subscriptionSummary),
      }),
    submitSubscriptionPayment: (input: SubmitSubscriptionPaymentRequest, idempotencyKey: string) =>
      request<SubmitSubscriptionPaymentResponse>({
        getToken,
        body: submitSubscriptionPaymentRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/billing/payments",
        responseSchema: apiEnvelope(submitSubscriptionPaymentResponse),
      }),
    /** Drezivo's QR image for one payment method, as an object URL the caller must revoke. */
    getBillingQrObjectUrl: (paymentMethodId: string) =>
      fetchAuthorizedObjectUrl(
        getToken,
        `/api/v1/billing/payment-methods/${encodeURIComponent(paymentMethodId)}/qr`
      ),
    getReservationHold: (reservationId: string) =>
      request<StaffReservationCreateResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/hold`,
        responseSchema: apiEnvelope(staffReservationCreateResponse),
      }),
    updatePaymentMethodSettings: (
      paymentMethodId: string,
      input: UpdatePaymentMethodSettingsRequest,
      idempotencyKey: string
    ) =>
      request<PaymentMethodSettingsItem>({
        getToken,
        body: updatePaymentMethodSettingsRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/payment-methods/${encodeURIComponent(paymentMethodId)}`,
        responseSchema: apiEnvelope(paymentMethodSettingsItem),
      }),
    getFittings: (input: FittingListQuery) => {
      const query = fittingListQuery.parse(input);
      const searchParams = new URLSearchParams();
      if (query.cursor) searchParams.set("cursor", query.cursor);
      searchParams.set("limit", String(query.limit));
      if (query.search) searchParams.set("search", query.search);
      if (query.status) searchParams.set("status", query.status);
      if (query.period_start) searchParams.set("period_start", query.period_start);
      if (query.period_end) searchParams.set("period_end", query.period_end);
      searchParams.set("sort", query.sort);

      return request<FittingListResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/fittings?${searchParams.toString()}`,
        responseSchema: apiEnvelope(fittingListResponse),
      });
    },
    getFittingDetail: (fittingId: string) =>
      request<FittingDetail>({
        getToken,
        method: "GET",
        path: `/api/v1/fittings/${encodeURIComponent(fittingId)}`,
        responseSchema: apiEnvelope(fittingDetail),
      }),
    getFittingIntakeOptions: (input: FittingIntakeQuery) => {
      const query = fittingIntakeQuery.parse(input);
      const searchParams = new URLSearchParams();
      if (query.customer_search) searchParams.set("customer_search", query.customer_search);
      const suffix = searchParams.toString();
      return request<FittingIntakeResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/fittings/intake-options${suffix ? `?${suffix}` : ""}`,
        responseSchema: apiEnvelope(fittingIntakeResponse),
      });
    },
    getFittingSettings: () =>
      request<FittingSettings>({
        getToken,
        method: "GET",
        path: "/api/v1/fittings/settings",
        responseSchema: apiEnvelope(fittingSettings),
      }),
    updateFittingSettings: (input: FittingSettingsUpdateRequest, idempotencyKey: string) =>
      request<FittingSettingsUpdateResponse>({
        getToken,
        body: fittingSettingsUpdateRequest.parse(input),
        idempotencyKey,
        method: "PUT",
        path: "/api/v1/fittings/settings",
        responseSchema: apiEnvelope(fittingSettingsUpdateResponse),
      }),
    getFittingDashboardSummary: () =>
      request<DashboardFittingSummaryResponse>({
        getToken,
        method: "GET",
        path: "/api/v1/dashboard/fittings-summary",
        responseSchema: apiEnvelope(dashboardFittingSummaryResponse),
      }),
    getClothingAvailabilityTimeline: (input: ClothingAvailabilityTimelineQuery) => {
      const query = clothingAvailabilityTimelineQuery.parse(input);
      const searchParams = new URLSearchParams({
        start_date: query.start_date,
        end_date: query.end_date,
        limit: String(query.limit),
      });
      if (query.search) searchParams.set("search", query.search);
      if (query.category_id) searchParams.set("category_id", query.category_id);
      if (query.size_label) searchParams.set("size_label", query.size_label);
      if (query.status) searchParams.set("status", query.status);
      if (query.cursor) searchParams.set("cursor", query.cursor);

      return request<ClothingAvailabilityTimelineResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/calendar/availability?${searchParams.toString()}`,
        responseSchema: apiEnvelope(clothingAvailabilityTimelineResponse),
      });
    },
    createFitting: (input: FittingCreateRequest, idempotencyKey: string) =>
      request<FittingCreateResponse>({
        getToken,
        body: fittingCreateRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/fittings",
        responseSchema: apiEnvelope(fittingCreateResponse),
      }),
    confirmFitting: (fittingId: string, input: FittingConfirmRequest, idempotencyKey: string) =>
      request<FittingActionResponse>({
        getToken,
        body: fittingConfirmRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/fittings/${encodeURIComponent(fittingId)}/confirm`,
        responseSchema: apiEnvelope(fittingActionResponse),
      }),
    rejectFitting: (fittingId: string, input: FittingRejectRequest, idempotencyKey: string) =>
      request<FittingActionResponse>({
        getToken,
        body: fittingRejectRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/fittings/${encodeURIComponent(fittingId)}/reject`,
        responseSchema: apiEnvelope(fittingActionResponse),
      }),
    cancelFitting: (fittingId: string, input: FittingCancelRequest, idempotencyKey: string) =>
      request<FittingActionResponse>({
        getToken,
        body: fittingCancelRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/fittings/${encodeURIComponent(fittingId)}/cancel`,
        responseSchema: apiEnvelope(fittingActionResponse),
      }),
    completeFitting: (fittingId: string, input: FittingCompleteRequest, idempotencyKey: string) =>
      request<FittingActionResponse>({
        getToken,
        body: fittingCompleteRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/fittings/${encodeURIComponent(fittingId)}/complete`,
        responseSchema: apiEnvelope(fittingActionResponse),
      }),
    markFittingNoShow: (fittingId: string, input: FittingNoShowRequest, idempotencyKey: string) =>
      request<FittingActionResponse>({
        getToken,
        body: fittingNoShowRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/fittings/${encodeURIComponent(fittingId)}/no-show`,
        responseSchema: apiEnvelope(fittingActionResponse),
      }),
    rescheduleFitting: (
      fittingId: string,
      input: FittingRescheduleRequest,
      idempotencyKey: string
    ) =>
      request<FittingActionResponse>({
        getToken,
        body: fittingRescheduleRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/fittings/${encodeURIComponent(fittingId)}/reschedule`,
        responseSchema: apiEnvelope(fittingActionResponse),
      }),
    getReservations: (input: ReservationListQuery) => {
      const query = reservationListQuery.parse(input);
      const searchParams = new URLSearchParams();
      if (query.cursor) searchParams.set("cursor", query.cursor);
      searchParams.set("limit", String(query.limit));
      if (query.search) searchParams.set("search", query.search);
      if (query.status) searchParams.set("status", query.status);
      if (query.pickup_start) searchParams.set("pickup_start", query.pickup_start);
      if (query.pickup_end) searchParams.set("pickup_end", query.pickup_end);
      searchParams.set("sort", query.sort);

      return request<ReservationListResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/reservations?${searchParams.toString()}`,
        responseSchema: apiEnvelope(reservationListResponse),
      });
    },
    getReservationDetail: (reservationId: string) =>
      request<ReservationDetail>({
        getToken,
        method: "GET",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}`,
        responseSchema: apiEnvelope(reservationDetail),
      }),
    /** The renter's uploaded receipts, as short-lived links; needs payment-verification permission. */
    getReservationPaymentReceipts: (reservationId: string) =>
      request<ReservationPaymentReceiptsResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/payment-receipts`,
        responseSchema: apiEnvelope(reservationPaymentReceiptsResponse),
      }),
    getStaffReservationIntakeOptions: (input: StaffReservationIntakeQuery) => {
      const query = staffReservationIntakeQuery.parse(input);
      const searchParams = new URLSearchParams();
      if (query.customer_search) searchParams.set("customer_search", query.customer_search);
      const suffix = searchParams.toString();
      return request<StaffReservationIntakeResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/reservations/intake-options${suffix ? `?${suffix}` : ""}`,
        responseSchema: apiEnvelope(staffReservationIntakeResponse),
      });
    },
    getStaffReservationAvailabilityCalendar: (input: StaffReservationAvailabilityCalendarQuery) => {
      const query = staffReservationAvailabilityCalendarQuery.parse(input);
      const searchParams = new URLSearchParams({
        variant_id: query.variant_id,
        start_date: query.start_date,
        end_date: query.end_date,
      });
      return request<StaffReservationAvailabilityCalendarResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/reservations/availability-calendar?${searchParams.toString()}`,
        responseSchema: apiEnvelope(staffReservationAvailabilityCalendarResponse),
      });
    },
    getStaffReservationAvailabilityCheck: (input: StaffReservationAvailabilityCheckQuery) => {
      const query = staffReservationAvailabilityCheckQuery.parse(input);
      const searchParams = new URLSearchParams({
        variant_id: query.variant_id,
        pickup_at: query.pickup_at,
        due_at: query.due_at,
      });
      return request<StaffReservationAvailabilityCheckResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/reservations/availability-check?${searchParams.toString()}`,
        responseSchema: apiEnvelope(staffReservationAvailabilityCheckResponse),
      });
    },
    quoteStaffReservation: (input: StaffReservationCreateRequest) =>
      request<StaffReservationDraftQuoteResponse>({
        getToken,
        body: staffReservationCreateRequest.parse(input),
        method: "POST",
        path: "/api/v1/reservations/staff-quote",
        responseSchema: apiEnvelope(staffReservationDraftQuoteResponse),
      }),
    createAtomicStaffReservation: (input: StaffReservationAtomicCreateRequest, idempotencyKey: string) =>
      request<StaffReservationAtomicCreateResponse>({
        getToken,
        body: staffReservationAtomicCreateRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/reservations/staff-bookings",
        responseSchema: apiEnvelope(staffReservationAtomicCreateResponse),
      }),
    createStaffReservation: (input: StaffReservationCreateRequest, idempotencyKey: string) =>
      request<StaffReservationCreateResponse>({
        getToken,
        body: staffReservationCreateRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/reservations",
        responseSchema: apiEnvelope(staffReservationCreateResponse),
      }),
    completeStaffReservation: (
      reservationId: string,
      input: StaffReservationCompleteRequest,
      idempotencyKey: string
    ) =>
      request<StaffReservationCompleteResponse>({
        getToken,
        body: staffReservationCompleteRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/complete-booking`,
        responseSchema: apiEnvelope(staffReservationCompleteResponse),
      }),
    editReservation: (
      reservationId: string,
      input: ReservationEditRequestInput,
      idempotencyKey: string
    ) =>
      request<ReservationEditResponse>({
        getToken,
        body: reservationEditRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}`,
        responseSchema: apiEnvelope(reservationEditResponse),
      }),
    cancelReservation: (
      reservationId: string,
      input: ReservationCancelRequest,
      idempotencyKey: string
    ) =>
      request<ReservationCancelResponse>({
        getToken,
        body: reservationCancelRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/cancel`,
        responseSchema: apiEnvelope(reservationCancelResponse),
      }),
    pickupReservation: (
      reservationId: string,
      input: ReservationPickupRequest,
      idempotencyKey: string
    ) =>
      request<ReservationPickupResponse>({
        getToken,
        body: reservationPickupRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/pickup`,
        responseSchema: apiEnvelope(reservationPickupResponse),
      }),
    undoPickupReservation: (reservationId: string, version: number, idempotencyKey: string) =>
      request<ReservationUndoPickupResponse>({
        getToken,
        body: reservationUndoPickupRequest.parse({ version }),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/undo-pickup`,
        responseSchema: apiEnvelope(reservationUndoPickupResponse),
      }),
    returnReservation: (
      reservationId: string,
      input: ReservationReturnRequest,
      idempotencyKey: string
    ) =>
      request<ReservationReturnResponse>({
        getToken,
        body: reservationReturnRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/return`,
        responseSchema: apiEnvelope(reservationReturnResponse),
      }),
    inspectReservationReturn: (
      reservationId: string,
      input: ReservationInspectionRequest,
      idempotencyKey: string
    ) =>
      request<ReservationInspectionResponse>({
        getToken,
        body: reservationInspectionRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/inspection`,
        responseSchema: apiEnvelope(reservationInspectionResponse),
      }),
    completeRentalReservation: (
      reservationId: string,
      input: ReservationCompleteRequest,
      idempotencyKey: string
    ) =>
      request<ReservationCompleteResponse>({
        getToken,
        body: reservationCompleteRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/complete-rental`,
        responseSchema: apiEnvelope(reservationCompleteResponse),
      }),
    attachReservationPaymentReceipt: (
      reservationId: string,
      input: ReservationPaymentReceiptAttachRequest,
      idempotencyKey: string
    ) =>
      request<ReservationPaymentReceiptAttachResponse>({
        getToken,
        body: reservationPaymentReceiptAttachRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/payment-receipt`,
        responseSchema: apiEnvelope(reservationPaymentReceiptAttachResponse),
      }),
    verifyReservationPayment: (
      reservationId: string,
      input: ReservationPaymentVerifyRequest,
      idempotencyKey: string
    ) =>
      request<ReservationPaymentVerifyResponse>({
        getToken,
        body: reservationPaymentVerifyRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/verify-payment`,
        responseSchema: apiEnvelope(reservationPaymentVerifyResponse),
      }),
    confirmReservation: (
      reservationId: string,
      input: ReservationConfirmRequest,
      idempotencyKey: string
    ) =>
      request<ReservationConfirmResponse>({
        getToken,
        body: reservationConfirmRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/confirm`,
        responseSchema: apiEnvelope(reservationConfirmResponse),
      }),
    rejectReservation: (
      reservationId: string,
      input: ReservationRejectRequest,
      idempotencyKey: string
    ) =>
      request<ReservationRejectResponse>({
        getToken,
        body: reservationRejectRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/reservations/${encodeURIComponent(reservationId)}/reject`,
        responseSchema: apiEnvelope(reservationRejectResponse),
      }),
    getCatalogueCategories: () =>
      request<CatalogueCategoryList>({
        getToken,
        method: "GET",
        path: "/api/v1/catalogue/categories",
        responseSchema: apiEnvelope(catalogueCategoryList),
      }),
    createCatalogueCategory: (input: CreateCatalogueCategoryRequest, idempotencyKey: string) =>
      request<CatalogueCategory>({
        getToken,
        body: createCatalogueCategoryRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/catalogue/categories",
        responseSchema: apiEnvelope(catalogueCategory),
      }),
    updateCatalogueCategory: (
      categoryId: string,
      input: UpdateCatalogueCategoryRequest,
      idempotencyKey: string
    ) =>
      request<CatalogueCategory>({
        getToken,
        body: updateCatalogueCategoryRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/catalogue/categories/${encodeURIComponent(categoryId)}`,
        responseSchema: apiEnvelope(catalogueCategory),
      }),
    removeCatalogueCategory: (categoryId: string, idempotencyKey: string) =>
      request<RemoveCatalogueCategoryResponse>({
        getToken,
        idempotencyKey,
        method: "DELETE",
        path: `/api/v1/catalogue/categories/${encodeURIComponent(categoryId)}`,
        responseSchema: apiEnvelope(removeCatalogueCategoryResponse),
      }),
    getCatalogueClothingDetail: (productId: string) =>
      request<ClothingDetail>({
        getToken,
        method: "GET",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}`,
        responseSchema: apiEnvelope(clothingDetail),
      }),
    getDefaultMeasurementGuide: () =>
      request<MeasurementGuideDefaultResponse>({
        getToken,
        method: "GET",
        path: "/api/v1/catalogue/measurement-guide/default",
        responseSchema: apiEnvelope(measurementGuideDefaultResponse),
      }),
    saveMeasurementGuide: (input: SaveMeasurementGuideRequest, idempotencyKey: string) =>
      request<MeasurementGuide>({
        getToken,
        body: saveMeasurementGuideRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/catalogue/measurement-guides",
        responseSchema: apiEnvelope(measurementGuide),
      }),
    authorizeUpload: (input: UploadAuthorizationRequest, idempotencyKey: string) =>
      request<UploadAuthorizationResponse>({
        getToken,
        body: uploadAuthorizationRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/uploads",
        responseSchema: apiEnvelope(uploadAuthorizationResponse),
      }),
    finalizeUpload: (fileId: string, idempotencyKey: string) =>
      request<UploadFinalizeResponse>({
        getToken,
        body: {},
        idempotencyKey,
        method: "POST",
        path: `/api/v1/uploads/${encodeURIComponent(fileId)}/finalize`,
        responseSchema: apiEnvelope(uploadFinalizeResponse),
      }),
    startCatalogueBackupExport: (idempotencyKey: string) =>
      request<{ job: CatalogueBackupExportStatus }>({
        getToken,
        body: {},
        idempotencyKey,
        method: "POST",
        path: "/api/v1/catalogue/backup/exports",
        responseSchema: apiEnvelope(catalogueBackupExportStartResponse),
      }),
    getCatalogueBackupExportStatus: (jobId: string) =>
      request<{ job: CatalogueBackupExportStatus }>({
        getToken,
        method: "GET",
        path: `/api/v1/catalogue/backup/exports/${encodeURIComponent(jobId)}`,
        responseSchema: apiEnvelope(catalogueBackupExportStartResponse),
      }),
    downloadCatalogueBackupExport: (jobId: string) =>
      fetchAuthorizedBlob(getToken, `/api/v1/catalogue/backup/exports/${encodeURIComponent(jobId)}/download`),
    previewCatalogueBackupImport: (fileId: string, idempotencyKey: string) =>
      request<CatalogueBackupImportPreview>({
        getToken,
        body: catalogueBackupImportPreviewRequest.parse({ file_id: fileId }),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/catalogue/backup/imports/preview",
        responseSchema: apiEnvelope(catalogueBackupImportPreview),
      }),
    commitCatalogueBackupImport: (importId: string, idempotencyKey: string) =>
      request<CatalogueBackupImportCommitResponse>({
        getToken,
        body: catalogueBackupImportCommitRequest.parse({}),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/catalogue/backup/imports/${encodeURIComponent(importId)}/commit`,
        responseSchema: apiEnvelope(catalogueBackupImportCommitResponse),
      }),
    getCatalogueImportCapabilities: () =>
      request<CatalogueImportCapabilities>({
        getToken,
        method: "GET",
        path: "/api/v1/catalogue/import/capabilities",
        responseSchema: apiEnvelope(catalogueImportCapabilities),
      }),
    // Batch endpoints carry one idempotency key per row in the body, not one per request.
    authorizeImportUploads: (input: BatchUploadAuthorizationRequest) =>
      request<BatchResponse>({
        getToken,
        body: input,
        method: "POST",
        path: "/api/v1/catalogue/import/uploads",
        responseSchema: apiEnvelope(batchResponse),
      }),
    finalizeImportUploads: (input: BatchUploadFinalizeRequest) =>
      request<BatchResponse>({
        getToken,
        body: input,
        method: "POST",
        path: "/api/v1/catalogue/import/uploads/finalize",
        responseSchema: apiEnvelope(batchResponse),
      }),
    createImportClothing: (input: BatchCreateClothingRequest) =>
      request<BatchResponse>({
        getToken,
        body: input,
        method: "POST",
        path: "/api/v1/catalogue/import/clothing",
        responseSchema: apiEnvelope(batchResponse),
      }),
    extractClothingPhoto: (fileId: string) =>
      request<ClothingPhotoExtractResponse>({
        getToken,
        body: { file_id: fileId },
        method: "POST",
        path: "/api/v1/catalogue/import/extract",
        responseSchema: apiEnvelope(clothingPhotoExtractResponse),
      }),
    createClothing: (input: CreateClothingRequest, idempotencyKey: string) =>
      request<CreateClothingResponse>({
        getToken,
        body: createClothingRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/catalogue/clothing",
        responseSchema: apiEnvelope(createClothingResponse),
      }),
    updateClothingProduct: (
      productId: string,
      input: UpdateClothingProductRequest,
      idempotencyKey: string
    ) =>
      request<UpdateClothingProductResponse>({
        getToken,
        body: updateClothingProductRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}`,
        responseSchema: apiEnvelope(updateClothingProductResponse),
      }),
    updateClothingVariant: (
      productId: string,
      variantId: string,
      input: UpdateClothingVariantRequest,
      idempotencyKey: string
    ) =>
      request<UpdateClothingVariantResponse>({
        getToken,
        body: updateClothingVariantRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`,
        responseSchema: apiEnvelope(updateClothingVariantResponse),
      }),
    replaceClothingImages: (
      productId: string,
      input: ReplaceClothingImagesRequest,
      idempotencyKey: string
    ) =>
      request<ReplaceClothingImagesResponse>({
        getToken,
        body: replaceClothingImagesRequest.parse(input),
        idempotencyKey,
        method: "PUT",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}/images`,
        responseSchema: apiEnvelope(replaceClothingImagesResponse),
      }),
    archiveClothing: (productId: string, input: ArchiveClothingRequest, idempotencyKey: string) =>
      request<ArchiveClothingResponse>({
        getToken,
        body: archiveClothingRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}/archive`,
        responseSchema: apiEnvelope(archiveClothingResponse),
      }),
    publishClothing: (productId: string, input: PublishClothingRequest, idempotencyKey: string) =>
      request<PublishClothingResponse>({
        getToken,
        body: publishClothingRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}/publish`,
        responseSchema: apiEnvelope(publishClothingResponse),
      }),
    restoreClothing: (productId: string, input: RestoreClothingRequest, idempotencyKey: string) =>
      request<RestoreClothingResponse>({
        getToken,
        body: restoreClothingRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}/restore`,
        responseSchema: apiEnvelope(restoreClothingResponse),
      }),
    createClothingVariant: (
      productId: string,
      input: CreateClothingVariantRequest,
      idempotencyKey: string
    ) =>
      request<CreateClothingVariantResponse>({
        getToken,
        body: createClothingVariantRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}/variants`,
        responseSchema: apiEnvelope(createClothingVariantResponse),
      }),
    changeClothingSizingMode: (
      productId: string,
      input: ChangeClothingSizingModeRequest,
      idempotencyKey: string
    ) =>
      request<ChangeClothingSizingModeResponse>({
        getToken,
        body: changeClothingSizingModeRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}/sizing-mode`,
        responseSchema: apiEnvelope(changeClothingSizingModeResponse),
      }),
    removeClothingVariant: (
      productId: string,
      variantId: string,
      input: RemoveClothingVariantRequest,
      idempotencyKey: string
    ) =>
      request<UpdateClothingVariantLifecycleResponse>({
        getToken,
        body: removeClothingVariantRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}/remove`,
        responseSchema: apiEnvelope(updateClothingVariantLifecycleResponse),
      }),
    updateClothingVariantLifecycle: (
      productId: string,
      variantId: string,
      input: UpdateClothingVariantLifecycleRequest,
      idempotencyKey: string
    ) =>
      request<UpdateClothingVariantLifecycleResponse>({
        getToken,
        body: updateClothingVariantLifecycleRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/catalogue/clothing/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}/lifecycle`,
        responseSchema: apiEnvelope(updateClothingVariantLifecycleResponse),
      }),
    updatePhysicalAssetState: (
      assetId: string,
      input: UpdatePhysicalAssetStateRequest,
      idempotencyKey: string
    ) =>
      request<UpdatePhysicalAssetStateResponse>({
        getToken,
        body: updatePhysicalAssetStateRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/catalogue/assets/${encodeURIComponent(assetId)}/state`,
        responseSchema: apiEnvelope(updatePhysicalAssetStateResponse),
      }),
    getCatalogueClothing: (input: ClothingListQuery) => {
      const query = clothingListQuery.parse(input);
      const searchParams = new URLSearchParams();
      if (query.cursor) searchParams.set("cursor", query.cursor);
      searchParams.set("limit", String(query.limit));
      if (query.search) searchParams.set("search", query.search);
      if (query.category_id) searchParams.set("category_id", query.category_id);
      if (query.size_label) searchParams.set("size_label", query.size_label);
      if (query.product_status) searchParams.set("product_status", query.product_status);
      if (query.asset_lifecycle) searchParams.set("asset_lifecycle", query.asset_lifecycle);
      if (query.readiness) searchParams.set("readiness", query.readiness);
      if (query.availability_start)
        searchParams.set("availability_start", query.availability_start);
      if (query.availability_end) searchParams.set("availability_end", query.availability_end);
      searchParams.set("sort", query.sort);

      return request<ClothingListResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/catalogue/clothing?${searchParams.toString()}`,
        responseSchema: apiEnvelope(clothingListResponse),
      });
    },
    updateCatalogueCategoryStatus: (
      categoryId: string,
      input: UpdateCatalogueCategoryStatusRequest,
      idempotencyKey: string
    ) =>
      request<CatalogueCategory>({
        getToken,
        body: updateCatalogueCategoryStatusRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/catalogue/categories/${encodeURIComponent(categoryId)}/status`,
        responseSchema: apiEnvelope(catalogueCategory),
      }),
    getStorefront: () =>
      request<StorefrontSettings>({
        getToken,
        method: "GET",
        path: "/api/v1/storefront",
        responseSchema: apiEnvelope(storefrontSettings),
      }),
    getStorefrontPreview: () =>
      request<StorefrontPreviewLink>({
        getToken,
        method: "GET",
        path: "/api/v1/storefront/preview",
        responseSchema: apiEnvelope(storefrontPreviewLink),
      }),
    updateStorefront: (input: UpdateStorefrontRequest, idempotencyKey: string) =>
      request<StorefrontSettings>({
        getToken,
        body: updateStorefrontRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: "/api/v1/storefront",
        responseSchema: apiEnvelope(storefrontSettings),
      }),
    updateStorefrontSlug: (input: UpdateStorefrontSlugRequest, idempotencyKey: string) =>
      request<StorefrontSettings>({
        getToken,
        body: updateStorefrontSlugRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/storefront/slug",
        responseSchema: apiEnvelope(storefrontSettings),
      }),
    setStorefrontPublished: (published: boolean, version: number, idempotencyKey: string) =>
      request<StorefrontSettings>({
        getToken,
        body: storefrontTransitionRequest.parse({ version }),
        idempotencyKey,
        method: "POST",
        path: published ? "/api/v1/storefront/publish" : "/api/v1/storefront/unpublish",
        responseSchema: apiEnvelope(storefrontSettings),
      }),
    publishStorefrontPolicy: (input: PublishStorefrontPolicyRequest, idempotencyKey: string) =>
      request<StorefrontSettings>({
        getToken,
        body: publishStorefrontPolicyRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/storefront/policies",
        responseSchema: apiEnvelope(storefrontSettings),
      }),
    getBusinessSettings: () =>
      request<BusinessSettings>({
        getToken,
        method: "GET",
        path: "/api/v1/settings/business",
        responseSchema: apiEnvelope(businessSettings),
      }),
    updateBusinessSettings: (input: UpdateBusinessSettingsRequest, idempotencyKey: string) =>
      request<BusinessSettings>({
        getToken,
        body: updateBusinessSettingsRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: "/api/v1/settings/business",
        responseSchema: apiEnvelope(businessSettings),
      }),
    getBusinessHours: () =>
      request<BranchBusinessHours>({
        getToken,
        method: "GET",
        path: "/api/v1/settings/business-hours",
        responseSchema: apiEnvelope(branchBusinessHours),
      }),
    updateBusinessHours: (input: UpdateBranchBusinessHoursRequest, idempotencyKey: string) =>
      request<BranchBusinessHours>({
        getToken,
        body: updateBranchBusinessHoursRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: "/api/v1/settings/business-hours",
        responseSchema: apiEnvelope(branchBusinessHours),
      }),
    getBranchClosures: (input: BranchClosureListQuery) => {
      const query = branchClosureListQuery.parse(input);
      const searchParams = new URLSearchParams({
        limit: String(query.limit),
        date_start: query.date_start,
        date_end: query.date_end,
      });
      if (query.cursor) searchParams.set("cursor", query.cursor);
      return request<BranchClosureListResponse>({
        getToken,
        method: "GET",
        path: `/api/v1/settings/business-hours/closures?${searchParams.toString()}`,
        responseSchema: apiEnvelope(branchClosureListResponse),
      });
    },
    createBranchClosure: (input: BranchClosureCreateRequest, idempotencyKey: string) =>
      request<BranchClosureMutationResponse>({
        getToken,
        body: branchClosureCreateRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: "/api/v1/settings/business-hours/closures",
        responseSchema: apiEnvelope(branchClosureMutationResponse),
      }),
    updateBranchClosure: (
      closureId: string,
      input: BranchClosureUpdateRequest,
      idempotencyKey: string
    ) =>
      request<BranchClosureMutationResponse>({
        getToken,
        body: branchClosureUpdateRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: `/api/v1/settings/business-hours/closures/${encodeURIComponent(closureId)}`,
        responseSchema: apiEnvelope(branchClosureMutationResponse),
      }),
    removeBranchClosure: (
      closureId: string,
      input: BranchClosureRemoveRequest,
      idempotencyKey: string
    ) =>
      request<BranchClosureRemoveResponse>({
        getToken,
        body: branchClosureRemoveRequest.parse(input),
        idempotencyKey,
        method: "POST",
        path: `/api/v1/settings/business-hours/closures/${encodeURIComponent(closureId)}/remove`,
        responseSchema: apiEnvelope(branchClosureRemoveResponse),
      }),
    getNotificationSettings: () =>
      request<NotificationSettings>({
        getToken,
        method: "GET",
        path: "/api/v1/settings/notifications",
        responseSchema: apiEnvelope(notificationSettings),
      }),
    updateNotificationSettings: (
      input: UpdateNotificationSettingsRequest,
      idempotencyKey: string
    ) =>
      request<NotificationSettings>({
        getToken,
        body: updateNotificationSettingsRequest.parse(input),
        idempotencyKey,
        method: "PATCH",
        path: "/api/v1/settings/notifications",
        responseSchema: apiEnvelope(notificationSettings),
      }),
  };
}

/** GET of a non-JSON authorized resource (an image), returned as an object URL. */
async function fetchAuthorizedObjectUrl(
  getToken: () => Promise<string | null>,
  path: string
): Promise<string> {
  const token = await getToken();
  if (!token)
    throw new DrezivoApiError("Your session has expired. Please sign in again.", { status: 401 });
  const apiOrigin = process.env["NEXT_PUBLIC_API_ORIGIN"]?.replace(/\/$/, "");
  if (!apiOrigin)
    throw new DrezivoApiError("The Drezivo API is not configured for this environment.", {
      status: 503,
    });
  let response: Response;
  try {
    response = await fetch(`${apiOrigin}${path}`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new DrezivoApiError("We could not reach Drezivo. Check your connection and try again.", {
      status: 503,
    });
  }
  if (!response.ok)
    throw new DrezivoApiError("The QR code could not be loaded.", { status: response.status });
  return URL.createObjectURL(await response.blob());
}

async function fetchAuthorizedBlob(getToken: TokenGetter, path: string): Promise<Blob> {
  const token = await getToken();
  if (!token) throw new DrezivoApiError("Your session has expired. Please sign in again.", { status: 401 });
  const apiOrigin = process.env["NEXT_PUBLIC_API_ORIGIN"]?.replace(/\/$/, "");
  if (!apiOrigin) throw new DrezivoApiError("The Drezivo API is not configured for this environment.", { status: 503 });
  let response: Response;
  try {
    response = await fetch(`${apiOrigin}${path}`, { cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
  } catch {
    throw new DrezivoApiError("We could not reach Drezivo. Check your connection and try again.", { status: 503 });
  }
  if (!response.ok) throw new DrezivoApiError("The inventory backup could not be downloaded.", { status: response.status });
  return response.blob();
}

async function request<T>({
  body,
  getToken,
  idempotencyKey,
  method,
  path,
  responseSchema,
}: {
  body?: unknown;
  getToken: TokenGetter;
  idempotencyKey?: string;
  method: "DELETE" | "GET" | "PATCH" | "POST" | "PUT";
  path: string;
  responseSchema: ReturnType<typeof apiEnvelope>;
}): Promise<ApiResult<T>> {
  const token = await getToken();
  if (!token) {
    throw new DrezivoApiError("Your session has expired. Please sign in again.", { status: 401 });
  }

  const apiOrigin = process.env["NEXT_PUBLIC_API_ORIGIN"]?.replace(/\/$/, "");
  if (!apiOrigin) {
    throw new DrezivoApiError("The Drezivo API is not configured for this environment.", {
      status: 503,
    });
  }

  const headers = new Headers({ Authorization: `Bearer ${token}` });
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);

  let response: Response;
  try {
    const requestInit: RequestInit = { cache: "no-store", headers, method };
    if (body !== undefined) requestInit.body = JSON.stringify(body);
    response = await fetch(`${apiOrigin}${path}`, requestInit);
  } catch {
    throw new DrezivoApiError("We could not reach Drezivo. Check your connection and try again.", {
      status: 503,
    });
  }

  const payload: unknown = await response.json().catch(() => null);
  const parsed = responseSchema.safeParse(payload);
  if (!parsed.success) {
    const requestId =
      typeof payload === "object" &&
      payload !== null &&
      "request_id" in payload &&
      typeof payload.request_id === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.request_id)
        ? payload.request_id
        : null;
    const validationIssues = parsed.error.issues.map(({ code, path }) => ({
      code,
      path: path
        .map((segment) =>
          typeof segment === "number"
            ? `[${segment}]`
            : /^[a-zA-Z0-9_-]{1,64}$/.test(segment)
              ? segment
              : "[field]"
        )
        .join("."),
    }));
    throw new DrezivoApiError("Drezivo returned an invalid response. Please try again.", {
      code: "INVALID_RESPONSE",
      requestId,
      status: response.status,
      validationIssues,
    });
  }

  if (!parsed.data.success) {
    const code = parsed.data.error.code;
    // The dashboard shell listens for this and asks the owner to pay (see components/billing/subscription-status.tsx).
    if (
      (code === "SUBSCRIPTION_READ_ONLY" || code === "SUBSCRIPTION_LOCKED") &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(new CustomEvent("drezivo:subscription-required", { detail: { code } }));
    }
    throw new DrezivoApiError(parsed.data.error.message, {
      code: parsed.data.error.code,
      requestId: parsed.data.request_id,
      status: response.status,
    });
  }

  return {
    data: parsed.data.data as T,
    requestId: parsed.data.request_id,
  };
}
