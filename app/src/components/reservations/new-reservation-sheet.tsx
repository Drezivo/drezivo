"use client";
import { StaffMediaImage } from "@/components/ui/staff-media-image";

import { useAuth } from "@clerk/nextjs";
import * as Dialog from "@radix-ui/react-dialog";
import {
  CalendarDays,
  Check,
  ChevronDown,
  FileText,
  FileUp,
  Plus,
  Search,
  Shirt,
  TimerReset,
  UserRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  reservationCancellationCustomerInput,
  staffReservationCompletionCustomer,
} from "@drezivo/contracts";

import type {
  BranchBusinessHours,
  ClothingDetail,
  ClothingListItem,
  CustomerId,
  CustomerDetailResponse,
  FileObjectId,
  StaffReservationCreateRequest,
  StaffReservationDraftQuoteResponse,
  PaymentInstructions,
  PaymentMethodId,
  PermissionCode,
  ProductId,
  ReservationSummary,
  ProductVariantId,
  ReservationDetail,
  ReservationCancellationCustomerInput,
  StaffReservationAvailabilityCalendarResponse,
  StaffReservationAvailabilityCheckResponse,
  StaffReservationCustomerOption,
  StaffReservationPaymentMethodOption,
  StaffReservationSubmissionCustomerInput,
} from "@drezivo/contracts";

import {
  ReservationAvailabilityCalendar,
  availabilityWindow,
  parseCalendarDate,
  todayInTimeZone,
  type ReservationCalendarAvailabilityItem,
} from "@/components/reservations/reservation-availability-calendar";
import { CustomerSuggestions } from "./customer-suggestions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/ui/date-picker-field";
import { Input } from "@/components/ui/input";
import { TimePickerField } from "@/components/ui/time-picker-field";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { uploadAuthorizedFile } from "@/lib/authorized-file-upload";
import { createDrezivoApiClient, DrezivoApiError } from "@/lib/drezivo-api";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { displaySizeLabel } from "@/lib/catalogue-display";
import { useVerifiedActorContext } from "@/components/shell/dashboard-access-gate";
import {
  claimHoldOwner,
  clearPendingHold,
  readHoldDraft,
  saveHoldDraft,
  savePendingHold,
} from "@/lib/pending-hold";
import { useSubmitGuard } from "@/lib/use-submit-guard";
import { localDateTimeParts, zonedLocalDateTimeToInstant } from "@/lib/zoned-time";

import {
  AdditionalGarments,
  SelectedGarmentCard,
  additionalGarmentsReadiness,
  MAX_GARMENTS_PER_BOOKING,
  type AdditionalGarment,
} from "./additional-garments";
import { cn } from "@/lib/utils";
import { mediaImageSrcSet } from "@/lib/media-image-srcset";
import { recoveryAvailabilityHint } from "./recovery-availability-hint";

const PRODUCT_LIMIT = 5;

type Step = "select" | "details" | "held" | "done";
type CustomerMode = "new" | "existing";

type HeldState = {
  reservation: ReservationSummary;
  paymentInstructions: PaymentInstructions;
};

/** Customer details typed while a hold is live, kept for this tab across a refresh. */
type HoldDraft = {
  customerMode: CustomerMode;
  selectedCustomerId: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  socialMedia: string;
  notes: string;
};

/**
 * A finished reservation (cancelled, expired, rejected) copied into a new booking: same clothing,
 * customer, pickup or delivery and payment method, and the same dates while they are still ahead.
 * Nothing is reserved until staff press Reserve, which re-checks availability as usual.
 */
export type ReservationRebookSource = {
  referenceCode: string;
  lines: Array<{
    sourceLineId: string;
    productId: ProductId;
    variantId: ProductVariantId;
    name: string;
  }>;
  pickupAt: string;
  dueAt: string;
  eventDate: string | null;
  fulfillmentMethod: "pickup" | "delivery";
  paymentMethodId: PaymentMethodId | null;
  customer: {
    customerId: CustomerId | null;
    fullName: string;
    phone: string | null;
    email: string | null;
    address: string | null;
  } | null;
};

export function NewReservationSheet({
  open,
  onOpenChange,
  onReservationChanged,
  onViewReservation,
  permissionCodes,
  timeZone,
  resumeReservationId = null,
  rebookFrom = null,
}: {
  /** Reopen an existing live hold by id (after navigating away or refreshing). */
  resumeReservationId?: string | null;
  /** Start a new booking pre-filled from a finished reservation (Continue). */
  rebookFrom?: ReservationRebookSource | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReservationChanged: (reservationId: string) => void;
  onViewReservation: (reservationId: string) => void;
  permissionCodes: readonly PermissionCode[];
  timeZone: string;
}) {
  const { getToken } = useAuth();
  const reserveGuard = useSubmitGuard();
  const completeGuard = useSubmitGuard();
  const cancelGuard = useSubmitGuard();
  const receiptGuard = useSubmitGuard();

  const [step, setStep] = useState<Step>("select");
  const [draft, setDraft] = useState<{
    booking: StaffReservationCreateRequest;
    quote: StaffReservationDraftQuoteResponse;
    lines: Array<{ key: string; name: string; availability: StaffReservationAvailabilityCheckResponse | null | undefined }>;
  } | null>(null);
  const [draftReceiptId, setDraftReceiptId] = useState<FileObjectId | null>(null);
  const draftSubmitRef = useRef(false);
  const [notice, setNotice] = useState<{
    tone: "info" | "success" | "attention";
    text: string;
  } | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());
  const isProductSearchPending = search.trim() !== debouncedSearch;
  const [pickupDate, setPickupDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(
    () => parseCalendarDate(todayInTimeZone(timeZone)) ?? new Date()
  );
  const [calendarAvailabilityByVariant, setCalendarAvailabilityByVariant] = useState<
    Record<string, StaffReservationAvailabilityCalendarResponse>
  >({});
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarAvailabilityError, setCalendarAvailabilityError] = useState<string | null>(null);
  const [exactAvailability, setExactAvailability] =
    useState<StaffReservationAvailabilityCheckResponse | null>(null);
  const [exactAvailabilityLoading, setExactAvailabilityLoading] = useState(false);
  const [exactAvailabilityError, setExactAvailabilityError] = useState<string | null>(null);
  const [fulfillmentMethod, setFulfillmentMethod] = useState<"pickup" | "delivery">("pickup");
  const [paymentMethods, setPaymentMethods] = useState<StaffReservationPaymentMethodOption[]>([]);
  const [paymentMethodId, setPaymentMethodId] = useState<PaymentMethodId | "">("");
  const [products, setProducts] = useState<ClothingListItem[]>([]);
  const [businessHours, setBusinessHours] = useState<BranchBusinessHours | null>(null);
  const [productsLoading, setProductsLoading] = useState(false);
  const [availabilityReloadVersion, setAvailabilityReloadVersion] = useState(0);
  // Only the product id is needed; a rebook knows the id but not the full list item.
  const [selectedProduct, setSelectedProduct] = useState<Pick<
    ClothingListItem,
    "product_id"
  > | null>(null);
  const [primaryGarment, setPrimaryGarment] = useState<AdditionalGarment | null>(null);
  // The size to select once a pre-filled product's detail loads, and which rebook was applied.
  const pendingVariantIdRef = useRef<ProductVariantId | null>(null);
  const [extraGarments, setExtraGarments] = useState<AdditionalGarment[]>([]);
  const resetReserveIntent = reserveGuard.resetIntent;
  // Stable, so the garment list's loading effects only re-run when the list itself changes.
  const updateExtraGarments = useCallback(
    (update: (current: AdditionalGarment[]) => AdditionalGarment[]) => {
      setExtraGarments(update);
      resetReserveIntent();
    },
    [resetReserveIntent]
  );
  const appliedRebookRef = useRef<string | null>(null);
  const [productDetail, setProductDetail] = useState<ClothingDetail | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<ProductVariantId | "">("");
  const [rebookLines, setRebookLines] = useState<ReservationRebookSource["lines"]>([]);
  const [rebookAvailability, setRebookAvailability] = useState<
    Record<string, StaffReservationAvailabilityCheckResponse>
  >({});
  const [rebookAvailabilityLoading, setRebookAvailabilityLoading] = useState(false);
  const [rebookAvailabilityError, setRebookAvailabilityError] = useState<string | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelDialogError, setCancelDialogError] = useState<string | null>(null);
  const [variantSelectionError, setVariantSelectionError] = useState<string | null>(null);
  const [held, setHeld] = useState<HeldState | null>(null);
  const [heldLines, setHeldLines] = useState<ReservationDetail["lines"] | null>(null);
  const [heldLinesError, setHeldLinesError] = useState<string | null>(null);
  const [cashAmountReceived, setCashAmountReceived] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [receiptAttached, setReceiptAttached] = useState(false);
  const [completionNextAction, setCompletionNextAction] = useState<
    "none" | "merchant_review" | "payment_verification" | null
  >(null);
  const [serverExpired, setServerExpired] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!receiptPreviewUrl) return;
    return () => URL.revokeObjectURL(receiptPreviewUrl);
  }, [receiptPreviewUrl]);

  const stageReceiptFile = (file: File | null) => {
    setDraftReceiptId(null);
    setReceiptFile(file);
    setReceiptPreviewUrl(file?.type.startsWith("image/") ? URL.createObjectURL(file) : null);
    setReceiptAttached(false);
    receiptGuard.resetIntent();
    completeGuard.resetIntent();
  };

  const [customerMode, setCustomerMode] = useState<CustomerMode>("new");
  const [customerSearch, setCustomerSearch] = useState("");
  const debouncedCustomerSearch = useDebouncedValue(customerSearch.trim());
  const isCustomerSearchTooShort = customerSearch.trim().length < 2;
  const isCustomerSearchPending =
    !isCustomerSearchTooShort && customerSearch.trim() !== debouncedCustomerSearch;
  const [customerOptions, setCustomerOptions] = useState<StaffReservationCustomerOption[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<CustomerId | "">("");
  const [selectedCustomerProfile, setSelectedCustomerProfile] = useState<Pick<
    CustomerDetailResponse,
    "id" | "full_name" | "phone" | "email" | "address" | "social_media" | "notes" | "updated_at"
  > | null>(null);
  const [customerProfileLoading, setCustomerProfileLoading] = useState(false);
  const [customerProfileError, setCustomerProfileError] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [socialMedia, setSocialMedia] = useState("");
  const [notes, setNotes] = useState("");

  const canCreate = permissionCodes.includes("reservations.manage");
  const activeVariant =
    productDetail?.variants.find((variant) => variant.id === selectedVariantId) ?? null;
  const primaryVariant =
    primaryGarment?.detail?.variants.find((variant) => variant.id === primaryGarment.variantId) ??
    null;
  const primaryVariantId = primaryGarment?.variantId ?? "";
  const rentalVariant = rebookFrom ? activeVariant : primaryVariant;
  const calendarSelection = useMemo(() => {
    if (rebookFrom) {
      if (!activeVariant || !productDetail) return [];
      return [
        {
          variantId: activeVariant.id,
          label: `${productDetail.name} · ${reservationVariantLabel(
            activeVariant.size_label,
            activeVariant.color_label
          )}`,
        },
      ];
    }
    return [primaryGarment, ...extraGarments]
      .filter((garment): garment is AdditionalGarment => Boolean(garment?.variantId))
      .map((garment) => {
        const variant = garment.detail?.variants.find((item) => item.id === garment.variantId);
        return {
          variantId: garment.variantId as ProductVariantId,
          label: `${garment.name} · ${variant ? reservationVariantLabel(variant.size_label, variant.color_label) : "Selected size"}`,
        };
      });
  }, [activeVariant, extraGarments, primaryGarment, productDetail, rebookFrom]);
  const calendarVariantIds = useMemo(
    () => [...new Set(calendarSelection.map((item) => item.variantId))],
    [calendarSelection]
  );
  const calendarVariantKey = calendarVariantIds.join("|");
  // Keeps a pickup chosen in an earlier month loaded while staff pick the return date.
  const { startDate: calendarWindowStart, endDate: calendarWindowEnd } = availabilityWindow(
    calendarMonth,
    pickupDate
  );
  const calendarAvailabilityItems = useMemo<ReservationCalendarAvailabilityItem[]>(
    () =>
      calendarSelection.flatMap((item) => {
        const response = calendarAvailabilityByVariant[item.variantId];
        return response ? [{ label: item.label, response }] : [];
      }),
    [calendarAvailabilityByVariant, calendarSelection]
  );
  const calendarAvailabilityReady = Boolean(
    calendarVariantIds.length > 0 &&
    !calendarLoading &&
    !calendarAvailabilityError &&
    calendarAvailabilityItems.length === calendarVariantIds.length
  );
  const selectedCustomer =
    customerOptions.find((customer) => customer.id === selectedCustomerId) ?? null;
  const currentCustomerProfile =
    selectedCustomerProfile?.id === selectedCustomerId ? selectedCustomerProfile : null;
  const completionValues = {
    full_name: fullName.trim(),
    phone: phone.trim(),
    email: email.trim(),
    address: address.trim(),
  };
  const completionResult = staffReservationCompletionCustomer.safeParse(completionValues);
  const completionErrors = completionResult.success
    ? {}
    : completionResult.error.issues.reduce<
        Partial<Record<"full_name" | "phone" | "email" | "address", string>>
      >((errors, issue) => {
        const field = issue.path[0];
        if (field !== "full_name" && field !== "phone" && field !== "email" && field !== "address")
          return errors;
        errors[field] =
          field === "full_name"
            ? "Enter the customer’s name."
            : field === "phone"
              ? "Enter a valid 11-digit phone number."
              : field === "email"
                ? "Enter a valid email address."
                : "Enter the customer’s address.";
        return errors;
      }, {});
  const customerReady = Boolean(
    completionResult.success &&
    (customerMode !== "existing" ||
      (selectedCustomerId &&
        currentCustomerProfile &&
        !customerProfileLoading &&
        !customerProfileError))
  );
  // Pickup customers rarely give an exact time, so with Pickup both times are optional: a blank
  // pickup time holds the garment from opening on the pickup date, a blank return time until
  // closing on the return date. Delivery is scheduled, so it still needs both times.
  const timesOptional = fulfillmentMethod === "pickup";
  const opensLocal = businessHours?.opens_local ?? "08:00";
  const closesLocal = businessHours?.closes_local ?? "20:00";
  const effectivePickupTime = pickupTime || (timesOptional ? opensLocal : "");
  const effectiveDueTime = dueTime || (timesOptional ? closesLocal : "");
  const requestedInterval = useMemo(
    () => toRequestedInterval(pickupDate, effectivePickupTime, dueDate, effectiveDueTime, timeZone),
    [dueDate, effectiveDueTime, pickupDate, effectivePickupTime, timeZone]
  );
  const minimumDurationIssue = useMemo(
    () => minimumRentalDurationIssue(rentalVariant, requestedInterval, timeZone),
    [requestedInterval, rentalVariant, timeZone]
  );
  const exactAvailabilityMatchesSelection = Boolean(
    exactAvailability &&
    requestedInterval &&
    exactAvailability.variant_id === primaryVariant?.id &&
    exactAvailability.requested_interval.start === requestedInterval.start &&
    exactAvailability.requested_interval.end === requestedInterval.end
  );
  const extrasReadiness = additionalGarmentsReadiness(
    extraGarments,
    primaryVariantId,
    requestedInterval ? `${requestedInterval.start}|${requestedInterval.end}` : null
  );
  const rebookLineCounts = useMemo(
    () =>
      rebookLines.reduce<Record<string, number>>((counts, line) => {
        counts[line.variantId] = (counts[line.variantId] ?? 0) + 1;
        return counts;
      }, {}),
    [rebookLines]
  );
  const rebookAvailabilityReady = Boolean(
    rebookLines.length > 0 &&
    !rebookAvailabilityLoading &&
    Object.entries(rebookLineCounts).every(([variantId, count]) => {
      const availability = rebookAvailability[variantId];
      return availability?.available_assets !== undefined && availability.available_assets >= count;
    })
  );
  const holdRemainingMs = held?.reservation.hold_expires_at
    ? new Date(held.reservation.hold_expires_at).getTime() - now
    : null;
  const holdExpired = serverExpired || (holdRemainingMs !== null && holdRemainingMs <= 0);
  const pastDueBooking = Boolean((held?.reservation.due_at ?? draft?.booking.requested_interval.end) && Date.parse((held?.reservation.due_at ?? draft!.booking.requested_interval.end)) < now);
  const tenantId = useVerifiedActorContext()?.tenant.id ?? null;
  const heldId = held?.reservation.id ?? null;
  const liveHold = step === "held" && heldId !== null && !holdExpired;

  useEffect(() => {
    if (!heldId || step === "select") {
      setHeldLines(null);
      setHeldLinesError(null);
      return;
    }
    let cancelled = false;
    setHeldLines(null);
    setHeldLinesError(null);
    void createDrezivoApiClient(getToken)
      .getReservationDetail(heldId)
      .then((result) => {
        if (!cancelled) setHeldLines(result.data.lines);
      })
      .catch((error: unknown) => {
        if (!cancelled) setHeldLinesError(toMessage(error));
      });
    return () => {
      cancelled = true;
    };
  }, [getToken, heldId, step]);

  // While the hold is live this sheet owns it, so the dashboard's pending-hold guard stays out of the way.
  // Claim first, then record the pointer, so the guard never sees an unowned live hold and opens a second sheet.
  useEffect(() => {
    if (!liveHold || !heldId) return;
    const release = claimHoldOwner();
    if (tenantId) savePendingHold(tenantId, heldId);
    return release;
  }, [heldId, liveHold, tenantId]);

  // The hold ended (completed, cancelled, or expired): forget it everywhere.
  useEffect(() => {
    if (tenantId && heldId && (step === "done" || holdExpired)) clearPendingHold(tenantId, heldId);
  }, [heldId, holdExpired, step, tenantId]);

  // Reloading or closing the tab with a live hold asks first.
  useEffect(() => {
    if (!liveHold) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [liveHold]);

  // Keep what staff typed for this hold across a refresh (this tab only).
  useEffect(() => {
    if (!liveHold || !heldId) return;
    saveHoldDraft<HoldDraft>(heldId, {
      customerMode,
      selectedCustomerId,
      fullName,
      phone,
      email,
      address,
      socialMedia,
      notes,
    });
  }, [
    address,
    customerMode,
    email,
    fullName,
    heldId,
    liveHold,
    notes,
    phone,
    selectedCustomerId,
    socialMedia,
  ]);

  // Resume a live hold opened by the dashboard's pending-hold guard.
  useEffect(() => {
    if (!open || !resumeReservationId || held) return;
    let cancelled = false;
    createDrezivoApiClient(getToken)
      .getReservationHold(resumeReservationId)
      .then((result) => {
        if (cancelled) return;
        const draft = readHoldDraft<HoldDraft>(resumeReservationId);
        if (draft) {
          if (draft.customerMode) setCustomerMode(draft.customerMode);
          if (draft.selectedCustomerId)
            setSelectedCustomerId(draft.selectedCustomerId as CustomerId);
          setFullName(draft.fullName ?? "");
          setPhone(draft.phone ?? "");
          setEmail(draft.email ?? "");
          setAddress(draft.address ?? "");
          setSocialMedia(draft.socialMedia ?? "");
          setNotes(draft.notes ?? "");
        }
        setHeld({
          reservation: result.data.reservation,
          paymentInstructions: result.data.payment_instructions,
        });
        setCashAmountReceived(
          minorUnitsToMajorInput(result.data.reservation.price_snapshot.due_now_minor)
        );
        setStep("held");
        setNow(Date.now());
        setNotice({
          tone: "attention",
          text: "This garment is still on hold. Complete the reservation or cancel the hold to close this.",
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // Not held any more (completed, cancelled, or expired elsewhere): drop the pointer and close.
        if (error instanceof DrezivoApiError && (error.status === 404 || error.status === 409)) {
          if (tenantId) clearPendingHold(tenantId, resumeReservationId);
          onOpenChange(false);
          return;
        }
        setNotice({
          tone: "attention",
          text: "Could not reload the garment hold. Check your connection; it stays on hold until it expires.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [getToken, held, onOpenChange, open, resumeReservationId, tenantId]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const api = createDrezivoApiClient(getToken);
    void api
      .getBusinessHours()
      .then((result) => {
        if (!cancelled) setBusinessHours(result.data);
      })
      .catch(() => {
        if (!cancelled) setBusinessHours(null);
      });
    void api
      .getStaffReservationIntakeOptions({})
      .then((result) => {
        if (cancelled) return;
        const methods = result.data.payment_methods;
        setPaymentMethods(methods);
        setPaymentMethodId((current) => {
          const preferred = rebookFrom?.paymentMethodId;
          if (preferred && methods.some((method) => method.id === preferred)) return preferred;
          if (current && methods.some((method) => method.id === current)) return current;
          return methods[0]?.id ?? "";
        });
      })
      .catch((error) => {
        if (!cancelled) setNotice({ tone: "attention", text: toMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [getToken, open, rebookFrom]);

  useEffect(() => {
    if (!open || step !== "select") return;
    if (isProductSearchPending) {
      setProductsLoading(true);
      return;
    }
    let cancelled = false;
    setProductsLoading(true);

    const query = {
      limit: PRODUCT_LIMIT,
      sort: debouncedSearch ? ("name_asc" as const) : ("newest" as const),
      product_status: "active" as const,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    };

    void createDrezivoApiClient(getToken)
      .getCatalogueClothing(query)
      .then((result) => {
        if (!cancelled) setProducts(result.data.items);
      })
      .catch((error) => {
        if (!cancelled) setNotice({ tone: "attention", text: toMessage(error) });
      })
      .finally(() => {
        if (!cancelled) setProductsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, getToken, isProductSearchPending, open, step]);

  useEffect(() => {
    if (!selectedProduct) {
      setProductDetail(null);
      setSelectedVariantId("");
      setVariantSelectionError(null);
      return;
    }
    let cancelled = false;
    void createDrezivoApiClient(getToken)
      .getCatalogueClothingDetail(selectedProduct.product_id)
      .then((result) => {
        if (cancelled) return;
        setProductDetail(result.data);
        setVariantSelectionError(null);
        if (result.data.sizing_mode === "free_size") {
          const activeFreeSizeVariants = result.data.variants.filter(
            (variant) => variant.status === "active" && variant.size_label === null
          );
          const [freeSizeVariant] = activeFreeSizeVariants;
          if (activeFreeSizeVariants.length === 1 && freeSizeVariant) {
            setSelectedVariantId(freeSizeVariant.id);
          } else {
            setSelectedVariantId("");
            setVariantSelectionError(
              "This flexible-fit clothing item is not configured correctly."
            );
          }
        } else {
          const pending = pendingVariantIdRef.current;
          const match = pending
            ? result.data.variants.find(
                (variant) => variant.id === pending && variant.status === "active"
              )
            : undefined;
          setSelectedVariantId(match ? match.id : "");
          if (pending && !match)
            setVariantSelectionError(
              "The size from the original reservation is no longer available. Choose a size."
            );
        }
        pendingVariantIdRef.current = null;
      })
      .catch((error) => {
        if (!cancelled) setNotice({ tone: "attention", text: toMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [getToken, selectedProduct]);

  useEffect(() => {
    if (
      !open ||
      step !== "select" ||
      rebookFrom ||
      !selectedProduct ||
      productDetail?.sizing_mode !== "free_size"
    ) {
      return;
    }
    const activeVariants = productDetail.variants.filter(
      (variant) => variant.status === "active" && variant.size_label === null
    );
    const [variant] = activeVariants;
    if (activeVariants.length !== 1 || !variant) {
      setVariantSelectionError("This flexible-fit clothing item is not configured correctly.");
      return;
    }
    if (
      primaryGarment?.productId === selectedProduct.product_id ||
      extraGarments.some((garment) => garment.productId === selectedProduct.product_id)
    ) {
      return;
    }
    if (extraGarments.length + (primaryGarment ? 1 : 0) >= MAX_GARMENTS_PER_BOOKING) {
      setNotice({
        tone: "attention",
        text: `A reservation can include up to ${MAX_GARMENTS_PER_BOOKING} garments.`,
      });
      return;
    }
    const productCard = products.find(
      (product) => product.product_id === selectedProduct.product_id
    );
    const garment: AdditionalGarment = {
      key: `${selectedProduct.product_id}-${primaryGarment ? "selected" : "primary"}-${Date.now()}`,
      productId: selectedProduct.product_id,
      name: productDetail.name,
      imageUrl: productCard?.primary_image_url ?? null,
      detail: productDetail,
      variantId: variant.id,
      availableAssets: null,
      availabilityCheck: null,
      checkedFor: null,
      error: null,
    };
    if (primaryGarment) updateExtraGarments((current) => [...current, garment]);
    else setPrimaryGarment(garment);
    setSelectedVariantId(variant.id);
    setVariantSelectionError(null);
    setNotice(null);
  }, [
    extraGarments,
    open,
    primaryGarment,
    productDetail,
    products,
    rebookFrom,
    selectedProduct,
    step,
    updateExtraGarments,
  ]);

  useEffect(() => {
    const variantIds = calendarVariantKey ? calendarVariantKey.split("|") : [];
    if (!open || step !== "select" || variantIds.length === 0) {
      setCalendarAvailabilityByVariant({});
      setCalendarLoading(false);
      setCalendarAvailabilityError(null);
      return;
    }
    let cancelled = false;
    setCalendarLoading(true);
    setCalendarAvailabilityByVariant({});
    setCalendarAvailabilityError(null);
    const api = createDrezivoApiClient(getToken);
    void Promise.all(
      variantIds.map(async (variantId) => {
        const result = await api.getStaffReservationAvailabilityCalendar({
          variant_id: variantId as ProductVariantId,
          start_date: calendarWindowStart,
          end_date: calendarWindowEnd,
        });
        return [variantId, result.data] as const;
      })
    )
      .then((results) => {
        if (!cancelled) setCalendarAvailabilityByVariant(Object.fromEntries(results));
      })
      .catch((error) => {
        if (!cancelled) {
          setCalendarAvailabilityByVariant({});
          setCalendarAvailabilityError(toMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) setCalendarLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [availabilityReloadVersion, calendarVariantKey, calendarWindowEnd, calendarWindowStart, getToken, open, step]);

  useEffect(() => {
    if (
      !open ||
      step !== "select" ||
      !primaryVariantId ||
      !requestedInterval ||
      minimumDurationIssue
    ) {
      setExactAvailability(null);
      setExactAvailabilityLoading(false);
      setExactAvailabilityError(null);
      return;
    }
    let cancelled = false;
    setExactAvailability(null);
    setExactAvailabilityError(null);
    setExactAvailabilityLoading(true);
    void createDrezivoApiClient(getToken)
      .getStaffReservationAvailabilityCheck({
        variant_id: primaryVariantId,
        pickup_at: requestedInterval.start,
        due_at: requestedInterval.end,
      })
      .then((result) => {
        if (!cancelled) setExactAvailability(result.data);
      })
      .catch((error) => {
        if (!cancelled) {
          setExactAvailability(null);
          setExactAvailabilityError(toMessage(error));
        }
      })
      .finally(() => {
        if (!cancelled) setExactAvailabilityLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    availabilityReloadVersion,
    getToken,
    minimumDurationIssue,
    open,
    requestedInterval,
    primaryVariantId,
    step,
  ]);

  useEffect(() => {
    if (
      !open ||
      step !== "select" ||
      !rebookFrom ||
      !requestedInterval ||
      rebookLines.length === 0
    ) {
      setRebookAvailability({});
      setRebookAvailabilityLoading(false);
      setRebookAvailabilityError(null);
      return;
    }
    let cancelled = false;
    const variantIds = [...new Set(rebookLines.map((line) => line.variantId))];
    setRebookAvailability({});
    setRebookAvailabilityError(null);
    setRebookAvailabilityLoading(true);
    const api = createDrezivoApiClient(getToken);
    void Promise.all(
      variantIds.map(async (variantId) => {
        const result = await api.getStaffReservationAvailabilityCheck({
          variant_id: variantId,
          pickup_at: requestedInterval.start,
          due_at: requestedInterval.end,
        });
        return [variantId, result.data] as const;
      })
    )
      .then((results) => {
        if (!cancelled) setRebookAvailability(Object.fromEntries(results));
      })
      .catch((error) => {
        if (!cancelled) setRebookAvailabilityError(toMessage(error));
      })
      .finally(() => {
        if (!cancelled) setRebookAvailabilityLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [getToken, open, rebookFrom, rebookLines, requestedInterval, step]);

  useEffect(() => {
    if (!eventDate) return;
    if (!pickupDate || !dueDate || eventDate < pickupDate || eventDate > dueDate) {
      setEventDate("");
    }
  }, [dueDate, eventDate, pickupDate]);

  useEffect(() => {
    if (selectedCustomerId) return;
    if (
      !open ||
      (step !== "held" && step !== "details") ||
      customerMode !== "existing" ||
      isCustomerSearchTooShort ||
      isCustomerSearchPending ||
      debouncedCustomerSearch.length < 2
    ) {
      setCustomerOptions([]);
      return;
    }
    let cancelled = false;
    void createDrezivoApiClient(getToken)
      .getStaffReservationIntakeOptions({ customer_search: debouncedCustomerSearch })
      .then((result) => {
        if (!cancelled) setCustomerOptions(result.data.customers);
      })
      .catch((error) => {
        if (!cancelled) setNotice({ tone: "attention", text: toMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [
    customerMode,
    debouncedCustomerSearch,
    getToken,
    isCustomerSearchPending,
    isCustomerSearchTooShort,
    open,
    selectedCustomerId,
    step,
  ]);

  useEffect(() => {
    if (!open || (step !== "held" && step !== "details") || customerMode !== "existing" || !selectedCustomerId) {
      setCustomerProfileLoading(false);
      return;
    }
    let cancelled = false;
    setCustomerProfileLoading(true);
    setCustomerProfileError(null);
    void createDrezivoApiClient(getToken)
      .getCustomerDetail(selectedCustomerId)
      .then((result) => {
        if (cancelled) return;
        const profile = result.data;
        setCustomerOptions([{ id: profile.id, full_name: profile.full_name, phone: profile.phone, email: profile.email, has_address: Boolean(profile.address) }]);
        const rebookCustomer =
          rebookFrom?.customer?.customerId === selectedCustomerId ? rebookFrom.customer : null;
        setSelectedCustomerProfile({
          id: profile.id,
          full_name: profile.full_name,
          phone: profile.phone,
          email: profile.email,
          address: profile.address,
          social_media: profile.social_media,
          notes: profile.notes,
          updated_at: profile.updated_at,
        });
        setFullName(profile.full_name);
        setPhone(profile.phone ?? rebookCustomer?.phone ?? "");
        setEmail(profile.email ?? rebookCustomer?.email ?? "");
        setAddress(profile.address ?? rebookCustomer?.address ?? "");
        setSocialMedia(profile.social_media ?? "");
        setNotes(profile.notes ?? "");
      })
      .catch((error: unknown) => {
        if (!cancelled) setCustomerProfileError(toMessage(error));
      })
      .finally(() => {
        if (!cancelled) setCustomerProfileLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [customerMode, getToken, open, rebookFrom, selectedCustomerId, step]);

  useEffect(() => {
    if (!held?.reservation.hold_expires_at || step !== "held") return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, [held?.reservation.hold_expires_at, step]);

  useEffect(() => {
    if (holdExpired && step === "held") {
      setNotice({
        tone: "attention",
        text: "This garment hold has expired. Start over to check current availability before reserving again.",
      });
    }
  }, [holdExpired, step]);

  useEffect(() => {
    if (
      !open ||
      !rebookFrom ||
      step !== "select" ||
      appliedRebookRef.current === rebookFrom.referenceCode
    )
      return;
    appliedRebookRef.current = rebookFrom.referenceCode;
    const firstLine = rebookFrom.lines[0];
    if (!firstLine) return;
    setRebookLines(rebookFrom.lines);
    pendingVariantIdRef.current = firstLine.variantId;
    setSelectedProduct({ product_id: firstLine.productId });

    const pickupInstant = new Date(rebookFrom.pickupAt);
    const dueInstant = new Date(rebookFrom.dueAt);
    const pickup = localDateTimeParts(pickupInstant, timeZone);
    const due = localDateTimeParts(dueInstant, timeZone);
    const datesAhead =
      pickup.date >= todayInTimeZone(timeZone) &&
      pickupInstant.getTime() > Date.now() &&
      dueInstant.getTime() > pickupInstant.getTime();
    if (datesAhead) {
      setPickupDate(pickup.date);
      setPickupTime(pickup.time);
      setDueDate(due.date);
      setDueTime(due.time);
      setCalendarMonth(parseCalendarDate(pickup.date) ?? new Date());
      if (rebookFrom.eventDate) setEventDate(rebookFrom.eventDate);
    }
    setFulfillmentMethod(rebookFrom.fulfillmentMethod);
    if (
      rebookFrom.paymentMethodId &&
      paymentMethods.some((method) => method.id === rebookFrom.paymentMethodId)
    ) {
      setPaymentMethodId(rebookFrom.paymentMethodId);
    }

    const customer = rebookFrom.customer;
    if (customer?.customerId) {
      // The customer step searches by name; the original customer is pre-selected in the results.
      setCustomerMode("existing");
      setCustomerSearch(customer.fullName);
      setSelectedCustomerId(customer.customerId);
      setCustomerOptions([{ id: customer.customerId, full_name: customer.fullName, phone: customer.phone ?? null, email: customer.email ?? null, has_address: Boolean(customer.address) }]);
      setPhone(customer.phone ?? "");
      setEmail(customer.email ?? "");
      setAddress(customer.address ?? "");
    } else if (customer) {
      setCustomerMode("new");
      setFullName(customer.fullName);
      setPhone(customer.phone ?? "");
      setEmail(customer.email ?? "");
      setAddress(customer.address ?? "");
    }
    setNotice({
      tone: "info",
      text: datesAhead
        ? `Copied from ${rebookFrom.referenceCode}. Check that the dates are still free, then reserve.`
        : `Copied from ${rebookFrom.referenceCode}. Its dates have passed, so choose new dates.`,
    });
  }, [open, paymentMethods, rebookFrom, step, timeZone]);

  const reset = () => {
    appliedRebookRef.current = null;
    pendingVariantIdRef.current = null;
    setExtraGarments([]);
    reserveGuard.resetIntent();
    completeGuard.resetIntent();
    cancelGuard.resetIntent();
    receiptGuard.resetIntent();
    setStep("select");
    setDraft(null);
    setDraftReceiptId(null);
    setNotice(null);
    setSearch("");
    setPickupDate("");
    setDueDate("");
    setPickupTime("");
    setDueTime("");
    setEventDate("");
    setCalendarMonth(parseCalendarDate(todayInTimeZone(timeZone)) ?? new Date());
    setCalendarAvailabilityByVariant({});
    setCalendarLoading(false);
    setCalendarAvailabilityError(null);
    setExactAvailability(null);
    setExactAvailabilityLoading(false);
    setExactAvailabilityError(null);
    setFulfillmentMethod("pickup");
    setSelectedProduct(null);
    setPrimaryGarment(null);
    setProductDetail(null);
    setSelectedVariantId("");
    setRebookLines([]);
    setRebookAvailability({});
    setRebookAvailabilityLoading(false);
    setRebookAvailabilityError(null);
    setCancelDialogOpen(false);
    setCancelDialogError(null);
    setVariantSelectionError(null);
    setHeld(null);
    setHeldLines(null);
    setHeldLinesError(null);
    setCashAmountReceived("");
    setReceiptFile(null);
    setReceiptPreviewUrl(null);
    setReceiptAttached(false);
    setCompletionNextAction(null);
    setServerExpired(false);
    setCustomerMode("new");
    setCustomerSearch("");
    setCustomerOptions([]);
    setSelectedCustomerId("");
    setSelectedCustomerProfile(null);
    setCustomerProfileLoading(false);
    setCustomerProfileError(null);
    setFullName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setSocialMedia("");
    setNotes("");
  };

  const makeSelectedGarment = (
    variantId: ProductVariantId,
    keySuffix: string
  ): AdditionalGarment | null => {
    if (!selectedProduct || !productDetail) return null;
    const productCard = products.find(
      (product) => product.product_id === selectedProduct.product_id
    );
    return {
      key: `${selectedProduct.product_id}-${keySuffix}-${Date.now()}`,
      productId: selectedProduct.product_id,
      name: productDetail.name,
      imageUrl: productCard?.primary_image_url ?? null,
      detail: productDetail,
      variantId,
      availableAssets: null,
      availabilityCheck: null,
      checkedFor: null,
      error: null,
    };
  };

  const removePrimaryGarment = () => {
    if (extraGarments[0]) {
      const [promoted, ...remaining] = extraGarments;
      setPrimaryGarment(promoted);
      updateExtraGarments(() => remaining);
      setSelectedProduct({ product_id: promoted.productId });
      setProductDetail(promoted.detail);
      setSelectedVariantId(promoted.variantId);
    } else {
      setPrimaryGarment(null);
      setSelectedProduct(null);
      setProductDetail(null);
      setSelectedVariantId("");
    }
    setExactAvailability(null);
    setExactAvailabilityError(null);
  };

  const removeAdditionalGarment = (garmentKey: string) => {
    const removedGarment = extraGarments.find((garment) => garment.key === garmentKey);
    if (!removedGarment) return;

    updateExtraGarments((current) => current.filter((garment) => garment.key !== garmentKey));

    const anotherSelectedLineUsesProduct =
      primaryGarment?.productId === removedGarment.productId ||
      extraGarments.some(
        (garment) =>
          garment.key !== removedGarment.key && garment.productId === removedGarment.productId
      );
    if (
      removedGarment.detail?.sizing_mode !== "free_size" ||
      selectedProduct?.product_id !== removedGarment.productId ||
      anotherSelectedLineUsesProduct
    ) {
      return;
    }

    // The free-size auto-selection effect treats a focused product as a fresh add intent.
    // Move the chooser away from a removed item so the effect cannot immediately restore it.
    if (primaryGarment) {
      pendingVariantIdRef.current = primaryGarment.variantId || null;
      setSelectedProduct({ product_id: primaryGarment.productId });
      setProductDetail(primaryGarment.detail);
      setSelectedVariantId(primaryGarment.variantId);
      return;
    }

    pendingVariantIdRef.current = null;
    setSelectedProduct(null);
    setProductDetail(null);
    setSelectedVariantId("");
    setVariantSelectionError(null);
    setExactAvailability(null);
    setExactAvailabilityError(null);
  };

  const toggleManualVariant = (variantId: ProductVariantId) => {
    const primary = primaryGarment;
    if (primary?.variantId === variantId) {
      removePrimaryGarment();
      return;
    }
    const existingExtra = extraGarments.find((garment) => garment.variantId === variantId);
    if (existingExtra) {
      updateExtraGarments((current) =>
        current.filter((garment) => garment.key !== existingExtra.key)
      );
      return;
    }
    if (extraGarments.length + (primary ? 1 : 0) >= MAX_GARMENTS_PER_BOOKING) {
      setNotice({
        tone: "attention",
        text: `A reservation can include up to ${MAX_GARMENTS_PER_BOOKING} garments.`,
      });
      return;
    }
    const garment = makeSelectedGarment(variantId, primary ? "selected" : "primary");
    if (!garment) return;
    if (!primary) setPrimaryGarment(garment);
    else updateExtraGarments((current) => [...current, garment]);
    setSelectedVariantId(variantId);
    setNotice(null);
  };

  const addAnotherSize = (garment: AdditionalGarment) => {
    if (extraGarments.length + (primaryGarment ? 1 : 0) >= MAX_GARMENTS_PER_BOOKING) return;
    updateExtraGarments((current) => [
      ...current,
      {
        ...garment,
        key: `${garment.productId}-selected-${Date.now()}-${current.length}`,
        variantId: "",
        availableAssets: null,
        availabilityCheck: null,
        checkedFor: null,
        error: null,
      },
    ]);
  };

  const addRebookLine = () => {
    if (!activeVariant || !selectedProduct || !productDetail) return;
    if (rebookLines.length >= 20) {
      setNotice({
        tone: "attention",
        text: "A replacement reservation can contain up to 20 copied lines.",
      });
      return;
    }
    if (rebookLines.some((line) => line.variantId === activeVariant.id)) {
      setNotice({ tone: "attention", text: "That variant is already in this replacement." });
      return;
    }
    setRebookLines((current) => [
      ...current,
      {
        sourceLineId: `added-${Date.now()}-${current.length}`,
        productId: selectedProduct.product_id,
        variantId: activeVariant.id,
        name: productDetail.name,
      },
    ]);
    setNotice(null);
  };

  const requestClose = (nextOpen: boolean) => {
    if (!nextOpen && (reserveGuard.isSubmitting || completeGuard.isSubmitting || receiptGuard.isSubmitting || draftSubmitRef.current)) return;
    if (!nextOpen && step === "held" && held && !holdExpired) {
      setNotice({
        tone: "attention",
        text: "This garment is still reserved. Complete the reservation or cancel the hold before closing.",
      });
      return;
    }
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  };

  const reserve = async () => {
    setNotice(null);
    if (!canCreate) {
      setNotice({ tone: "attention", text: "Reservation management permission is required." });
      return;
    }
    if (
      (!rebookFrom && !primaryGarment) ||
      !requestedInterval ||
      !paymentMethodId ||
      (rebookFrom && rebookLines.length === 0)
    ) {
      setNotice({
        tone: "attention",
        text: "Choose clothing, a variant, rental dates, pickup/return times, and a payment method before reserving.",
      });
      return;
    }
    if (!rebookFrom && minimumDurationIssue) {
      setNotice({ tone: "attention", text: minimumDurationIssue });
      return;
    }
    if (!rebookFrom && (!exactAvailability || !exactAvailabilityMatchesSelection)) {
      setNotice({
        tone: "attention",
        text: "Wait for the exact pickup and return time availability check before reserving.",
      });
      return;
    }
    if (!rebookFrom && !exactAvailability?.available) {
      setNotice({
        tone: "attention",
        text: "No single garment in this variant is available for the exact pickup and return times. Choose another period.",
      });
      return;
    }
    if (!rebookFrom && !extrasReadiness.ready) {
      setNotice({
        tone: "attention",
        text: extrasReadiness.problem ?? "Check the other dresses before reserving.",
      });
      return;
    }

    const common = {
      requested_interval: requestedInterval,
      ...(eventDate ? { event_date: eventDate } : {}),
      fulfillment_method: fulfillmentMethod,
      pickup_time_unspecified: timesOptional && !pickupTime,
      return_time_unspecified: timesOptional && !dueTime,
      payment_method_id: paymentMethodId,
    };
    const booking: StaffReservationCreateRequest = rebookFrom
      ? { ...common, variant_id: rebookLines[0]!.variantId, lines: rebookLines.map((line) => ({ variant_id: line.variantId })) }
      : { ...common, variant_id: primaryGarment!.variantId as ProductVariantId,
          ...(extrasReadiness.variantIds.length > 0 ? { additional_variant_ids: extrasReadiness.variantIds } : {}) };
    const result = await reserveGuard.submit(() => createDrezivoApiClient(getToken).quoteStaffReservation(booking));
    if (!result) return;
    const lines = rebookFrom
      ? rebookLines.map((line) => ({ key: line.sourceLineId, name: line.name, availability: rebookAvailability[line.variantId] }))
      : [primaryGarment, ...extraGarments].filter((garment): garment is AdditionalGarment => garment !== null)
          .map((garment, index) => ({ key: garment.key, name: garment.name, availability: index === 0 ? exactAvailability : garment.availabilityCheck }));
    setDraft({ booking, quote: result.data, lines });
    setCashAmountReceived(minorUnitsToMajorInput(result.data.price_snapshot.due_now_minor));
    setReceiptFile(null);
    setDraftReceiptId(null);
    setReceiptPreviewUrl(null);
    setReceiptAttached(false);
    setCompletionNextAction(null);
    setServerExpired(false);
    setStep("details");
    setNow(Date.now());
    setNotice({ tone: "info", text: "The garment is not reserved yet. Availability is checked again when you submit." });

  };

  const uploadPaymentReceipt = async (): Promise<boolean> => {
    if (!held || !receiptFile || receiptAttached || holdExpired) return false;
    setNotice(null);

    const result = await receiptGuard.submit(async (idempotencyKey) => {
      const client = createDrezivoApiClient(getToken);
      if (
        !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(receiptFile.type)
      ) {
        throw new Error("Payment receipt must be JPEG, PNG, WebP, or PDF.");
      }
      if (receiptFile.size > 10 * 1024 * 1024) {
        throw new Error("Payment receipt must be 10 MB or smaller.");
      }

      const authorized = await client.authorizeUpload(
        {
          purpose: "payment_receipt",
          content_type: receiptFile.type as
            "image/jpeg" | "image/png" | "image/webp" | "application/pdf",
          byte_size: receiptFile.size,
          sha256: await fileSha256Base64(receiptFile),
        },
        idempotencyKey
      );
      await uploadAuthorizedFile(
        authorized.data,
        receiptFile,
        "The payment receipt upload did not finish successfully."
      );
      const finalized = await client.finalizeUpload(authorized.data.file_id, idempotencyKey);
      return client.attachReservationPaymentReceipt(
        held.reservation.id,
        { file_id: finalized.data.file.file_id },
        idempotencyKey
      );
    });
    if (!result) return false;

    setReceiptAttached(true);
    setReceiptPreviewUrl(null);
    receiptGuard.resetIntent();
    return true;
  };

  const complete = async () => {
    if (draft && step === "details") {
      if (draftSubmitRef.current || !customerReady) return;
      const customer = buildCustomerInput({
        customerMode, selectedCustomerId, fullName, phone, email, address,
        profile: currentCustomerProfile, socialMedia, notes,
      });
      if (!customer) {
        setNotice({ tone: "attention", text: "Complete the customer details before reserving." });
        return;
      }
      const amount = majorInputToMinorUnits(cashAmountReceived);
      const due = BigInt(draft.quote.price_snapshot.due_now_minor);
      const isCash = draft.quote.payment_instructions.rail === "cash";
      if (due > 0n && isCash && (amount === null || BigInt(amount) < due)) {
        setNotice({ tone: "attention", text: "Cash received must cover the amount due." });
        return;
      }
      draftSubmitRef.current = true;
      try {
        let receiptId = draftReceiptId;
        if (receiptFile && !receiptId) {
          const uploaded = await receiptGuard.submit(async (key) => {
            if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(receiptFile.type)) {
              throw new Error("Payment receipt must be JPEG, PNG, WebP, or PDF.");
            }
            if (receiptFile.size > 10 * 1024 * 1024) throw new Error("Payment receipt must be 10 MB or smaller.");
            const client = createDrezivoApiClient(getToken);
            const authorized = await client.authorizeUpload({
              purpose: "payment_receipt",
              content_type: receiptFile.type as "image/jpeg" | "image/png" | "image/webp" | "application/pdf",
              byte_size: receiptFile.size,
              sha256: await fileSha256Base64(receiptFile),
            }, key);
            await uploadAuthorizedFile(authorized.data, receiptFile, "The payment receipt upload did not finish successfully.");
            const finalized = await client.finalizeUpload(authorized.data.file_id, key);
            return finalized.data.file.file_id;
          });
          if (!uploaded) return;
          receiptId = uploaded;
          setDraftReceiptId(uploaded);
        }
        const result = await completeGuard.submit((key) => createDrezivoApiClient(getToken).createAtomicStaffReservation({
          booking: draft.booking,
          customer,
          terms_accepted: true,
          ...(isCash && due > 0n && amount ? { cash_collection: { amount_tendered_minor: amount } } : {}),
          ...(receiptId ? { receipt_file_id: receiptId } : {}),
        }, key));
        if (!result) return;
        setHeld({ reservation: result.data.reservation, paymentInstructions: draft.quote.payment_instructions });
        setReceiptAttached(Boolean(receiptId));
        setReceiptPreviewUrl(null);
        setCompletionNextAction(result.data.next_action);
        setStep("done");
        onReservationChanged(result.data.reservation.id);
        setNotice({ tone: result.data.completion_state === "pending_confirmation" ? "info" : "success", text:
          result.data.completion_state === "pending_confirmation"
            ? result.data.next_action === "payment_verification" ? "Reservation saved. Payment verification required." : "Reservation saved. Merchant review required."
            : result.data.completion_state === "completed"
              ? result.data.next_action === "payment_verification" ? "Reservation recorded as completed. Payment remains to be verified." : "Reservation recorded as completed."
              : isCash && due > 0n ? `Reservation confirmed. Cash payment of ${formatMinorMoney(result.data.reservation.price_snapshot.due_now_minor, result.data.reservation.price_snapshot.currency)} was recorded.` : "Reservation confirmed."
        });
      } finally {
        draftSubmitRef.current = false;
      }
      return;
    }
    if (!held || holdExpired) return;
    if (!customerReady) {
      setNotice({
        tone: "attention",
        text: "Complete the highlighted customer details before confirming the reservation.",
      });
      return;
    }
    const customer = buildCustomerInput({
      customerMode,
      selectedCustomerId,
      fullName,
      phone,
      email,
      address,
      profile: currentCustomerProfile,
      socialMedia,
      notes,
    });
    if (!customer) {
      setNotice({
        tone: "attention",
        text:
          customerMode === "existing"
            ? "Choose an existing customer and enter a valid name, phone, email, and address."
            : "Enter a customer name, valid phone number, valid email address, and address.",
      });
      return;
    }
    const paymentDue = BigInt(held.reservation.price_snapshot.due_now_minor) > 0n;
    const isCash = held.paymentInstructions.rail === "cash";
    const cashCollectionAuthorized = permissionCodes.includes("payments.manage");
    const cashTenderedMinor = majorInputToMinorUnits(cashAmountReceived);
    const cashCollectionSubmitted =
      paymentDue && isCash && cashTenderedMinor !== null;
    if (paymentDue && isCash) {
      if (
        cashTenderedMinor === null ||
        BigInt(cashTenderedMinor) < BigInt(held.reservation.price_snapshot.due_now_minor)
      ) {
        setNotice({
          tone: "attention",
          text: `Cash received must be at least the amount due (${formatMinorMoney(
            held.reservation.price_snapshot.due_now_minor,
            held.reservation.price_snapshot.currency
          )}).`,
        });
        return;
      }
    }
    setNotice(null);
    if (receiptFile && !receiptAttached) {
      try {
        if (!(await uploadPaymentReceipt())) return;
      } catch (error) {
        handleFailure(error, receiptGuard);
        return;
      }
    }
    const result = await completeGuard.submit((idempotencyKey) =>
      createDrezivoApiClient(getToken).completeStaffReservation(
        held.reservation.id,
        {
          version: held.reservation.version,
          // Staff book in person under the shop's posted rental terms, so confirming records
          // their acceptance (the owner removed the separate tick box, 2026-10-15).
          terms_accepted: true,
          customer,
          ...(cashCollectionSubmitted && cashTenderedMinor
            ? { cash_collection: { amount_tendered_minor: cashTenderedMinor } }
            : {}),
        },
        idempotencyKey
      )
    );
    if (!result) return;

    setHeld((current) =>
      current ? { ...current, reservation: result.data.reservation } : current
    );
    completeGuard.resetIntent();
    onReservationChanged(result.data.reservation.id);
    setCompletionNextAction(result.data.next_action);
    setStep("done");
    setNotice({
      tone: result.data.completion_state === "pending_confirmation" ? "info" : "success",
      text:
        result.data.completion_state === "completed"
          ? result.data.next_action === "payment_verification"
            ? "Reservation recorded as completed. Payment remains to be verified."
            : cashCollectionSubmitted && cashCollectionAuthorized
              ? `Reservation recorded as completed. Cash payment of ${formatMinorMoney(
                  held.reservation.price_snapshot.due_now_minor,
                  held.reservation.price_snapshot.currency
                )} was recorded.`
              : "Reservation recorded as completed."
          : result.data.completion_state === "confirmed"
            ? isCash && paymentDue
              ? `Reservation confirmed. Cash payment of ${formatMinorMoney(
                  held.reservation.price_snapshot.due_now_minor,
                  held.reservation.price_snapshot.currency
                )} was recorded.`
              : "Reservation confirmed."
            : result.data.next_action === "payment_verification"
              ? "Reservation saved. Payment verification required."
              : "Reservation saved. Merchant review required.",
    });
  };

  const cancelHold = async (saveCustomer: boolean) => {
    if (!held || holdExpired) return;
    setNotice(null);
    setCancelDialogError(null);
    const customerInput = saveCustomer
      ? buildCancellationCustomerInput({
          customerMode,
          selectedCustomerId,
          fullName,
          phone,
          email,
          address,
          socialMedia,
          notes,
        })
      : null;
    if (saveCustomer && !customerInput) {
      setCancelDialogError(
        customerMode === "existing"
          ? "Choose an existing customer to link to this cancelled reservation."
          : "Enter the customer's name and at least one contact method. Address and other details are optional."
      );
      return;
    }
    const parsedCustomer = customerInput
      ? reservationCancellationCustomerInput.safeParse(customerInput)
      : null;
    if (parsedCustomer && !parsedCustomer.success) {
      setCancelDialogError(
        parsedCustomer.error.issues[0]?.message ?? "Check the customer details and try again."
      );
      return;
    }
    const customer = parsedCustomer?.success ? parsedCustomer.data : null;
    const result = await cancelGuard.submit((idempotencyKey) =>
      createDrezivoApiClient(getToken).cancelReservation(
        held.reservation.id,
        {
          version: held.reservation.version,
          reason: "Staff abandoned new reservation flow",
          ...(customer ? { customer } : {}),
        },
        idempotencyKey
      )
    );
    if (!result) return;
    setCancelDialogOpen(false);
    cancelGuard.resetIntent();
    onReservationChanged(result.data.reservation.id);
    setHeld((current) =>
      current ? { ...current, reservation: result.data.reservation } : current
    );
    setStep("done");
    setNotice({ tone: "info", text: "Reservation cancelled and the garment hold was released." });
  };

  const handleCancelFailure = (error: unknown) => {
    const apiError = toApiError(error);
    if (apiError.code === "HOLD_EXPIRED") {
      setCancelDialogOpen(false);
      handleFailure(error, cancelGuard);
      return;
    }
    setCancelDialogError(apiError.message);
  };

  const handleFailure = (
    error: unknown,
    guard: ReturnType<typeof useSubmitGuard>,
    options: { refreshAvailability?: boolean } = {}
  ) => {
    const apiError = toApiError(error);
    if (apiError.code === "HOLD_EXPIRED") {
      setServerExpired(true);
      if (held) onReservationChanged(held.reservation.id);
      const reviewDeadlineExpired = apiError.message
        .toLowerCase()
        .includes("merchant review deadline");
      setNotice({
        tone: "attention",
        text: reviewDeadlineExpired
          ? "The reservation review deadline expired. Start over to check current availability before reserving again."
          : "The garment hold expired before completion. Start over to check current availability.",
      });
    } else {
      setNotice({ tone: "attention", text: apiError.message });
    }
    if (
      options.refreshAvailability ||
      apiError.code === "CAPACITY_CONFLICT" ||
      apiError.code === "ASSET_UNAVAILABLE"
    ) {
      setAvailabilityReloadVersion((value) => value + 1);
    }
    if (apiError.status < 500 && apiError.status !== 408 && apiError.status !== 429) guard.resetIntent();
  };

  const display = held ?? (draft ? {
    reservation: {
      id: null,
      reference_code: "Not yet reserved",
      status: "draft",
      due_at: draft.booking.requested_interval.end,
      hold_expires_at: null,
      price_snapshot: draft.quote.price_snapshot,
    },
    paymentInstructions: draft.quote.payment_instructions,
  } : null);
  const cashTenderedMinor = display ? majorInputToMinorUnits(cashAmountReceived) : null;
  const cashChangeDueMinor =
    display && cashTenderedMinor !== null &&
    BigInt(cashTenderedMinor) >= BigInt(display.reservation.price_snapshot.due_now_minor)
      ? (BigInt(cashTenderedMinor) - BigInt(display.reservation.price_snapshot.due_now_minor)).toString()
      : null;

  return (
    <Sheet open={open} onOpenChange={requestClose}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto border-dashboard-border bg-dashboard-surface p-0 sm:max-w-2xl lg:max-w-3xl"
      >
        <header className="border-b border-dashboard-border px-5 py-5 pr-14">
          <SheetTitle className="text-lg">New Reservation</SheetTitle>
          <SheetDescription className="mt-1">
            Check availability, enter customer details, then reserve the garment.
          </SheetDescription>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 text-xs sm:flex sm:gap-2">
            <StepBadge
              active={step === "select"}
              done={step !== "select"}
              number="1"
              label="Check availability"
            />
            <span className="text-center text-dashboard-muted">→</span>
            <StepBadge active={step === "details" || step === "held"} done={step === "done"} number="2" label="Customer details" />
            <span className="text-center text-dashboard-muted">→</span>
            <StepBadge
              active={false}
              done={step === "done"}
              number="3"
              label="Reserve"
            />
          </div>
          {notice ? <Notice tone={notice.tone} text={notice.text} /> : null}
        </header>

        {step === "select" ? (
          <div className="space-y-5 p-5">
            {rebookFrom ? (
              <section className="rounded-lg border border-dashboard-border bg-dashboard-active/30 p-4">
                <SectionTitle icon={Shirt} title="Items in the new reservation" />
                <p className="mt-1 text-xs text-dashboard-muted">
                  Copied from {rebookFrom.referenceCode}. Dates, availability, and prices are
                  checked again before the reservation is submitted.
                </p>
                <div className="mt-3 space-y-2">
                  {rebookLines.map((line) => {
                    const availability = rebookAvailability[line.variantId];
                    const enoughPieces = availability
                      ? availability.available_assets >= (rebookLineCounts[line.variantId] ?? 1)
                      : false;
                    return (
                      <div
                        key={line.sourceLineId}
                        className="flex items-start justify-between gap-3 rounded-md border border-dashboard-border bg-dashboard-surface p-3"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-dashboard-navy">{line.name}</p>
                          {availability ? (
                            <p className="mt-1 text-xs text-dashboard-muted">
                              {enoughPieces
                                ? `${availability.available_assets} available`
                                : "Unavailable for these dates"}
                              {` · Rental ${formatMinorMoney(availability.rental_preview.rental_total_minor, availability.rental_preview.currency)}`}
                              {` · Deposit ${formatMinorMoney(availability.pricing.security_deposit_minor, availability.pricing.currency)}`}
                            </p>
                          ) : rebookAvailabilityLoading ? (
                            <p className="mt-1 text-xs text-dashboard-muted">
                              Checking availability and current price…
                            </p>
                          ) : null}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setRebookLines((current) =>
                              current.filter((item) => item.sourceLineId !== line.sourceLineId)
                            )
                          }
                        >
                          Remove
                        </Button>
                      </div>
                    );
                  })}
                  {rebookLines.length === 0 ? (
                    <p
                      className="rounded-md border border-dashboard-danger/30 bg-dashboard-danger/10 p-3 text-sm text-dashboard-danger"
                      role="alert"
                    >
                      Add at least one active item below before reserving.
                    </p>
                  ) : null}
                </div>
                {rebookAvailabilityError ? (
                  <p className="mt-2 text-sm text-dashboard-danger" role="alert">
                    {rebookAvailabilityError}
                  </p>
                ) : null}
                {rebookLines.some(
                  (line) =>
                    !rebookAvailability[line.variantId] ||
                    rebookAvailability[line.variantId]!.available_assets <
                      (rebookLineCounts[line.variantId] ?? 1)
                ) ? (
                  <p className="mt-2 text-xs text-dashboard-muted">
                    Remove unavailable lines, choose dates with enough pieces, or select another
                    item below.
                  </p>
                ) : null}
              </section>
            ) : null}
            <section>
              <SectionTitle
                icon={Search}
                title={rebookFrom ? "Add or replace a clothing item" : "Choose garments"}
              />
              {!rebookFrom ? (
                <p className="mt-1 text-xs text-dashboard-muted">
                  Select a size for each garment. Selected styles are highlighted; you can add
                  distinct sizes from the same style.
                </p>
              ) : null}
              <Input
                className="mt-3"
                aria-label="Search clothing for reservation"
                placeholder="Search clothing name or code..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <div className="mt-3 grid gap-2">
                {isProductSearchPending || productsLoading ? (
                  <p className="text-sm text-dashboard-muted">
                    {isProductSearchPending
                      ? "Waiting to search clothing…"
                      : "Loading active clothing…"}
                  </p>
                ) : products.length === 0 ? (
                  <p className="text-sm text-dashboard-muted">
                    No active clothing matches this search.
                  </p>
                ) : (
                  products.slice(0, PRODUCT_LIMIT).map((product) =>
                    (() => {
                      const extraCount = extraGarments.filter(
                        (garment) => garment.productId === product.product_id
                      ).length;
                      const isPrimary = primaryGarment?.productId === product.product_id;
                      const selectedCount = extraCount + (isPrimary ? 1 : 0);
                      const isBrowsing = selectedProduct?.product_id === product.product_id;
                      return (
                        <button
                          key={product.product_id}
                          type="button"
                          aria-label={
                            !rebookFrom && product.sizing_mode === "free_size"
                              ? selectedCount > 0
                                ? `Remove ${product.name}`
                                : `Add ${product.name}`
                              : selectedCount > 0 && !isPrimary
                                ? `Deselect ${product.name}`
                                : `Choose ${product.name}`
                          }
                          onClick={() => {
                            if (!rebookFrom && product.sizing_mode === "free_size") {
                              if (selectedCount > 0) {
                                if (isPrimary) {
                                  removePrimaryGarment();
                                } else {
                                  updateExtraGarments((current) =>
                                    current.filter(
                                      (garment) => garment.productId !== product.product_id
                                    )
                                  );
                                  if (isBrowsing) {
                                    if (primaryGarment) {
                                      setSelectedProduct({ product_id: primaryGarment.productId });
                                      setProductDetail(primaryGarment.detail);
                                      setSelectedVariantId(primaryGarment.variantId);
                                    } else {
                                      setSelectedProduct(null);
                                      setProductDetail(null);
                                      setSelectedVariantId("");
                                    }
                                  }
                                }
                                setExactAvailability(null);
                                setExactAvailabilityError(null);
                                return;
                              }
                              if (
                                extraGarments.length + (primaryGarment ? 1 : 0) >=
                                MAX_GARMENTS_PER_BOOKING
                              ) {
                                setNotice({
                                  tone: "attention",
                                  text: `A reservation can include up to ${MAX_GARMENTS_PER_BOOKING} garments.`,
                                });
                                return;
                              }
                              setSelectedProduct(product);
                              setProductDetail(null);
                              setSelectedVariantId("");
                              setVariantSelectionError(null);
                              setNotice(null);
                              reserveGuard.resetIntent();
                              return;
                            }
                            if (!rebookFrom && selectedCount > 0 && !isPrimary) {
                              updateExtraGarments((current) =>
                                current.filter(
                                  (garment) => garment.productId !== product.product_id
                                )
                              );
                              if (isBrowsing) {
                                if (primaryGarment) {
                                  setSelectedProduct({ product_id: primaryGarment.productId });
                                  setProductDetail(primaryGarment.detail);
                                  setSelectedVariantId(primaryGarment.variantId);
                                } else {
                                  setSelectedProduct(null);
                                  setProductDetail(null);
                                  setSelectedVariantId("");
                                }
                              }
                              return;
                            }
                            setSelectedProduct(product);
                            setProductDetail(null);
                            setSelectedVariantId("");
                            setVariantSelectionError(null);
                            reserveGuard.resetIntent();
                          }}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-lg border p-3 text-left",
                            selectedCount > 0
                              ? "border-dashboard-accent bg-dashboard-active"
                              : isBrowsing
                                ? "border-dashboard-accent/60 bg-dashboard-active/40 ring-1 ring-dashboard-accent/30"
                                : "border-dashboard-border hover:bg-dashboard-active/50"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-dashboard-active text-xs font-semibold text-dashboard-accent">
                              {product.primary_image_url ? (
                                <StaffMediaImage
                                  src={product.primary_image_url}
                                  srcSet={mediaImageSrcSet(product.primary_image_url)}
                                  sizes="64px"
                                  alt={`${product.name} catalogue photo`}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Shirt className="h-5 w-5" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-dashboard-navy">
                                {product.name}
                              </p>
                              <p className="mt-1 text-xs text-dashboard-muted">
                                {product.code} · from{" "}
                                {formatMinorMoney(product.price_from_minor, product.currency)}
                              </p>
                            </div>
                          </div>
                          <Badge
                            variant={selectedCount > 0 ? "default" : "outline"}
                            className="shrink-0"
                          >
                            {selectedCount > 0
                              ? `${selectedCount} selected`
                              : `${product.readiness.ready} ready`}
                          </Badge>
                        </button>
                      );
                    })()
                  )
                )}
              </div>
              {!isProductSearchPending && !productsLoading && products.length > 0 ? (
                <p className="mt-2 text-xs text-dashboard-muted">
                  {debouncedSearch
                    ? "Showing up to 5 matching clothing items. Refine your search to narrow the results."
                    : "Showing up to 5 recent clothing items. Search to find more clothing."}
                </p>
              ) : null}
            </section>

            {productDetail && (rebookFrom || productDetail.sizing_mode !== "free_size") ? (
              <section>
                <SectionTitle icon={Shirt} title="Choose size / variant" />
                <p className="mt-1 text-xs text-dashboard-muted">
                  Availability is calculated per variant because each size can have different
                  serialized garments and bookings.
                </p>
                {productDetail.sizing_mode === "free_size" ? (
                  rebookFrom ? null : (
                    <div className="mt-3 rounded-lg border border-dashboard-border bg-dashboard-active/40 p-3 text-sm">
                      <p className="font-medium text-dashboard-navy">Flexible fit</p>
                      <p className="mt-1 text-xs text-dashboard-muted">
                        This clothing item has one rentable size.
                      </p>
                      {activeVariant ? (
                        <Button
                          type="button"
                          size="sm"
                          className="mt-3"
                          variant={
                            rebookFrom
                              ? "secondary"
                              : primaryVariantId === activeVariant.id ||
                                  extraGarments.some(
                                    (garment) => garment.variantId === activeVariant.id
                                  )
                                ? "default"
                                : "secondary"
                          }
                          onClick={() => {
                            if (rebookFrom) setSelectedVariantId(activeVariant.id);
                            else toggleManualVariant(activeVariant.id);
                          }}
                        >
                          {rebookFrom
                            ? "Select flexible fit"
                            : primaryVariantId === activeVariant.id ||
                                extraGarments.some(
                                  (garment) => garment.variantId === activeVariant.id
                                )
                              ? "Remove flexible fit"
                              : "Select flexible fit"}
                        </Button>
                      ) : null}
                    </div>
                  )
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {productDetail.variants
                      .filter((variant) => variant.status === "active")
                      .map((variant) => {
                        const alreadySelected = rebookFrom
                          ? rebookLines.some((line) => line.variantId === variant.id)
                          : primaryVariantId === variant.id ||
                            extraGarments.some((garment) => garment.variantId === variant.id);
                        const atLimit =
                          !rebookFrom &&
                          Boolean(primaryGarment) &&
                          extraGarments.length >= MAX_GARMENTS_PER_BOOKING - 1;
                        return (
                          <Button
                            key={variant.id}
                            type="button"
                            size="sm"
                            disabled={!alreadySelected && atLimit}
                            variant={alreadySelected ? "default" : "secondary"}
                            onClick={() => {
                              setSelectedVariantId(variant.id);
                              if (rebookFrom) reserveGuard.resetIntent();
                              else toggleManualVariant(variant.id);
                            }}
                          >
                            {displaySizeLabel(variant.size_label)}
                            {variant.color_label ? ` · ${variant.color_label}` : ""}
                          </Button>
                        );
                      })}
                  </div>
                )}
                {variantSelectionError ? (
                  <p className="mt-3 text-sm text-dashboard-danger">{variantSelectionError}</p>
                ) : null}
                {activeVariant ? (
                  <div className="mt-3 rounded-lg bg-dashboard-active/50 p-3 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-dashboard-navy">
                          {displaySizeLabel(activeVariant.size_label)}
                          {activeVariant.color_label ? ` · ${activeVariant.color_label}` : ""}
                        </p>
                        <p className="mt-1 text-dashboard-muted">
                          {formatVariantPricingRule(activeVariant)} · Deposit{" "}
                          {formatMinorMoney(
                            activeVariant.security_deposit_minor,
                            activeVariant.currency
                          )}
                        </p>
                        <p className="mt-2 text-xs leading-5 text-dashboard-muted">
                          {formatRentalAvailabilityPolicy(activeVariant)}
                        </p>
                      </div>
                      {calendarAvailabilityByVariant[activeVariant.id] &&
                      (!rebookFrom || selectedVariantId === activeVariant.id) ? (
                        <Badge variant="outline">
                          {calendarAvailabilityByVariant[activeVariant.id]!.ready_assets} ready{" "}
                          {calendarAvailabilityByVariant[activeVariant.id]!.ready_assets === 1
                            ? "piece"
                            : "pieces"}
                        </Badge>
                      ) : null}
                    </div>
                    {rebookFrom ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="mt-3"
                        disabled={
                          rebookLines.length >= 20 ||
                          rebookLines.some((line) => line.variantId === activeVariant.id)
                        }
                        onClick={addRebookLine}
                      >
                        {rebookLines.some((line) => line.variantId === activeVariant.id)
                          ? "Variant already in replacement"
                          : "Add selected item to replacement"}
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-dashboard-muted">
                    Select a variant to view its rental calendar.
                  </p>
                )}
              </section>
            ) : null}

            {rentalVariant ? (
              <>
                <Separator />
                <section>
                  <SectionTitle icon={CalendarDays} title="Rental period" />
                  <div className="mt-3">
                    <ReservationAvailabilityCalendar
                      availabilityItems={calendarAvailabilityItems}
                      loading={calendarLoading}
                      error={calendarAvailabilityError}
                      month={calendarMonth}
                      onMonthChange={setCalendarMonth}
                      pickupDate={pickupDate}
                      dueDate={dueDate}
                      onRangeChange={(range) => {
                        setPickupDate(range.pickupDate);
                        setDueDate(range.dueDate);
                        setExactAvailability(null);
                        setExactAvailabilityError(null);
                        reserveGuard.resetIntent();
                      }}
                    />
                  </div>

                  {pickupDate && dueDate ? (
                    <div className="mt-4 space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label={`Pickup time${timesOptional ? " (optional)" : ""} · ${formatIsoDateForDisplay(pickupDate)}`}>
                          <TimePickerField
                            ariaLabel="Pickup time"
                            mode="input"
                            quickStart={businessHours?.opens_local ?? "08:00"}
                            quickEnd={businessHours?.closes_local ?? "20:00"}
                            value={pickupTime}
                            onChange={(value) => {
                              setPickupTime(value);
                              setExactAvailability(null);
                              reserveGuard.resetIntent();
                            }}
                          />
                        </Field>
                        <Field label={`Return time${timesOptional ? " (optional)" : ""} · ${formatIsoDateForDisplay(dueDate)}`}>
                          <TimePickerField
                            ariaLabel="Return time"
                            mode="input"
                            quickStart={businessHours?.opens_local ?? "08:00"}
                            quickEnd={businessHours?.closes_local ?? "20:00"}
                            value={dueTime}
                            onChange={(value) => {
                              setDueTime(value);
                              setExactAvailability(null);
                              reserveGuard.resetIntent();
                            }}
                          />
                        </Field>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Event date (optional)">
                          <DatePickerField
                            ariaLabel="Event date (optional)"
                            value={eventDate}
                            min={pickupDate}
                            max={dueDate}
                            placeholder="Select event date"
                            onChange={(value) => {
                              setEventDate(value);
                              reserveGuard.resetIntent();
                            }}
                          />
                        </Field>
                        <Field label="Fulfillment">
                          <div className="relative">
                            <select
                              aria-label="Fulfillment"
                              value={fulfillmentMethod}
                              onChange={(event) => {
                                setFulfillmentMethod(event.target.value as "pickup" | "delivery");
                                reserveGuard.resetIntent();
                              }}
                              className="h-10 w-full appearance-none rounded-md border border-dashboard-border bg-dashboard-surface py-2 pl-3 pr-10 text-sm text-dashboard-navy outline-none focus:ring-2 focus:ring-dashboard-accent/30"
                            >
                              <option value="pickup">Pickup</option>
                              <option value="delivery">Delivery</option>
                            </select>
                            <ChevronDown
                              aria-hidden="true"
                              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dashboard-muted"
                            />
                          </div>
                        </Field>
                      </div>

                      {minimumDurationIssue ? (
                        <p className="text-xs text-warning-500" role="alert">
                          {minimumDurationIssue}
                        </p>
                      ) : null}
                      {requestedInterval && Date.parse(requestedInterval.start) < now ? (
                        <p className="text-xs text-dashboard-muted" role="status">
                          Past pickup times are allowed. The reservation is recorded as completed
                          only after its return time has passed.
                        </p>
                      ) : null}
                      {timesOptional && (!pickupTime || !dueTime) && requestedInterval ? (
                        <p className="text-xs text-dashboard-muted" role="status">
                          {!pickupTime && !dueTime
                            ? "Pickup and return times are not set. "
                            : !pickupTime
                              ? "Pickup time is not set. "
                              : "Return time is not set. "}
                          Availability still blocks the garment from{" "}
                          {formatLocalClock(effectivePickupTime)} on{" "}
                          {formatIsoDateForDisplay(pickupDate)} until{" "}
                          {formatLocalClock(effectiveDueTime)} on {formatIsoDateForDisplay(dueDate)}.
                        </p>
                      ) : null}
                      {!requestedInterval && effectivePickupTime && effectiveDueTime && !minimumDurationIssue ? (
                        <p className="text-xs text-warning-500" role="alert">
                          Return must be after pickup and the rental period cannot exceed 31 days.
                          Times use the selected branch timezone.
                        </p>
                      ) : null}

                      {rebookFrom ? (
                        <ExactAvailabilityStatus
                          availability={null}
                          error={null}
                          loading={rebookAvailabilityLoading}
                          itemLabel={null}
                        />
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-dashboard-muted">
                      Select a pickup date and a valid return date from the calendar. Pickup and
                      return times come next.
                    </p>
                  )}
                </section>

                {!rebookFrom ? (
                  <>
                    <Separator />
                    <section>
                      <SectionTitle icon={Shirt} title="Selected garments" />
                      <p className="mt-1 text-xs text-dashboard-muted">
                        Each selected size is checked and priced on its own. The reservation is held
                        only if every garment is available.
                      </p>
                      {!primaryGarment && extraGarments.length === 0 ? (
                        <p className="mt-3 rounded-md border border-dashed border-dashboard-border p-3 text-sm text-dashboard-muted">
                          Select at least one size from the clothing list.
                        </p>
                      ) : null}
                      {primaryGarment ? (
                        <div className="mt-3">
                          <SelectedGarmentCard
                            garment={primaryGarment}
                            disabled={reserveGuard.isSubmitting}
                            onRemove={removePrimaryGarment}
                            status={
                              requestedInterval ? (
                                <ExactAvailabilityStatus
                                  availability={exactAvailability}
                                  error={exactAvailabilityError}
                                  loading={exactAvailabilityLoading}
                                  itemLabel={`${primaryGarment.name} · ${
                                    primaryVariant
                                      ? reservationVariantLabel(
                                          primaryVariant.size_label,
                                          primaryVariant.color_label
                                        )
                                      : "Selected size"
                                  }`}
                                  recoveryHint={
                                    requestedInterval &&
                                    exactAvailability?.requested_interval.start ===
                                      requestedInterval.start &&
                                    exactAvailability.requested_interval.end ===
                                      requestedInterval.end
                                      ? recoveryAvailabilityHint(
                                          `${primaryGarment.name} · ${
                                            primaryVariant
                                              ? reservationVariantLabel(
                                                  primaryVariant.size_label,
                                                  primaryVariant.color_label
                                                )
                                              : "Selected size"
                                          }`,
                                          exactAvailability,
                                          calendarAvailabilityByVariant[primaryVariantId],
                                          timeZone
                                        )
                                      : null
                                  }
                                />
                              ) : (
                                <p className="mt-2 text-xs text-dashboard-muted">
                                  Choose the rental dates to check {primaryGarment.name}.
                                </p>
                              )
                            }
                          >
                            {primaryGarment.detail &&
                            primaryGarment.detail.sizing_mode !== "free_size" ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="mt-2"
                                disabled={
                                  reserveGuard.isSubmitting ||
                                  extraGarments.length + 1 >= MAX_GARMENTS_PER_BOOKING
                                }
                                onClick={() => addAnotherSize(primaryGarment)}
                              >
                                <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                                Add another size of {primaryGarment.name}
                              </Button>
                            ) : null}
                          </SelectedGarmentCard>
                        </div>
                      ) : null}
                      <div className="mt-2">
                        <AdditionalGarments
                          disabled={reserveGuard.isSubmitting}
                          garments={extraGarments}
                          onChange={updateExtraGarments}
                          onRemoveGarment={removeAdditionalGarment}
                          primaryVariantId={primaryVariantId}
                          requestedInterval={requestedInterval}
                          calendarAvailabilityByVariant={calendarAvailabilityByVariant}
                          timeZone={timeZone}
                        />
                      </div>
                      {extraGarments.length > 0 && extrasReadiness.problem ? (
                        <p className="mt-2 text-xs text-dashboard-muted" role="status">
                          {extrasReadiness.problem}
                        </p>
                      ) : null}
                    </section>
                  </>
                ) : null}
              </>
            ) : null}

            <Separator />

            <section>
              <SectionTitle icon={Check} title="Payment method" />
              {paymentMethods.length === 0 ? (
                <p className="mt-3 text-sm text-dashboard-muted">
                  No active payment method is configured. Configure one before creating
                  reservations.
                </p>
              ) : (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {paymentMethods.map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethodId(method.id);
                        reserveGuard.resetIntent();
                      }}
                      className={cn(
                        "rounded-lg border p-3 text-left",
                        paymentMethodId === method.id
                          ? "border-dashboard-accent bg-dashboard-active"
                          : "border-dashboard-border"
                      )}
                    >
                      <p className="font-medium text-dashboard-navy">{method.name}</p>
                      <p className="mt-1 text-xs capitalize text-dashboard-muted">
                        {method.rail.replace(/_/g, " ")}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <div className="flex justify-end border-t border-dashboard-border pt-4">
              <Button
                type="button"
                disabled={
                  reserveGuard.isSubmitting ||
                  (!rebookFrom && !calendarAvailabilityReady) ||
                  (rebookFrom ? rebookAvailabilityLoading : exactAvailabilityLoading) ||
                  (!rebookFrom && !primaryGarment) ||
                  !requestedInterval ||
                  (!rebookFrom && Boolean(minimumDurationIssue)) ||
                  (rebookFrom
                    ? !rebookAvailabilityReady || Boolean(rebookAvailabilityError)
                    : !exactAvailabilityMatchesSelection ||
                      !exactAvailability?.available ||
                      !extrasReadiness.ready) ||
                  !paymentMethodId
                }
                onClick={() =>
                  void reserve().catch((error) =>
                    handleFailure(error, reserveGuard, { refreshAvailability: true })
                  )
                }
              >
                {reserveGuard.isSubmitting ? "Checking…" : "Continue"}
              </Button>
            </div>
          </div>
        ) : display ? (
          <div className="space-y-5 p-5">
            <div className="rounded-lg border border-dashboard-border bg-dashboard-active/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-dashboard-muted">{step === "details" ? "Reservation preview" : "Reservation"}</p>
                  <p className="font-semibold text-dashboard-navy">
                    {display.reservation.reference_code}
                  </p>
                </div>
                {step === "held" && display.reservation.hold_expires_at ? (
                  <Badge
                    variant="outline"
                    className={cn(holdExpired && "border-red-300 text-red-700")}
                  >
                    <TimerReset className="mr-1 h-3.5 w-3.5" />
                    {holdExpired
                      ? "Hold expired"
                      : `Garment reserved for ${formatCountdown(holdRemainingMs ?? 0)}`}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="capitalize">
                    {display.reservation.status.replace(/_/g, " ")}
                  </Badge>
                )}
              </div>
              <div className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
                <SummaryValue
                  label="Rental"
                  value={formatMinorMoney(
                    display.reservation.price_snapshot.rental_total_minor,
                    display.reservation.price_snapshot.currency
                  )}
                />
                <SummaryValue
                  label="Deposit"
                  value={formatMinorMoney(
                    display.reservation.price_snapshot.security_required_minor,
                    display.reservation.price_snapshot.currency
                  )}
                />
                <SummaryValue
                  label="Due now"
                  value={formatMinorMoney(
                    display.reservation.price_snapshot.due_now_minor,
                    display.reservation.price_snapshot.currency
                  )}
                />
              </div>
              <div className="mt-4 rounded-md border border-dashboard-border bg-dashboard-surface p-3">
                <p className="text-sm font-semibold text-dashboard-navy">
                  Garments in this reservation
                </p>
                {step === "details" ? (
                  <div className="mt-2 divide-y divide-dashboard-border">
                    {(draft?.lines ?? []).map((line) => (
                      <div key={line.key} className="flex flex-wrap items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                        <p className="font-medium text-dashboard-navy">{line.name}</p>
                        {line.availability ? <div className="text-right text-xs text-dashboard-muted">
                          <p>Rental {formatMinorMoney(line.availability.rental_preview.rental_total_minor, line.availability.rental_preview.currency)}</p>
                          <p className="mt-0.5">Deposit {formatMinorMoney(line.availability.pricing.security_deposit_minor, line.availability.pricing.currency)}</p>
                        </div> : null}
                      </div>
                    ))}
                    <p className="pt-2 text-xs text-dashboard-muted">Availability and price are checked again when you reserve.</p>
                  </div>
                ) : heldLines ? (
                  <div className="mt-2 divide-y divide-dashboard-border">
                    {heldLines.map((line) => (
                      <div
                        key={line.id}
                        className="flex flex-wrap items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-dashboard-navy">{line.name_snapshot}</p>
                          <p className="mt-0.5 text-xs text-dashboard-muted">
                            {reservationVariantLabel(
                              line.variant.size_label,
                              line.variant.color_label
                            )}
                          </p>
                        </div>
                        <div className="shrink-0 text-right text-xs text-dashboard-muted">
                          <p>
                            Rental{" "}
                            {formatMinorMoney(
                              line.pricing_snapshot.rental_minor,
                              line.pricing_snapshot.currency
                            )}
                          </p>
                          <p className="mt-0.5">
                            Deposit{" "}
                            {formatMinorMoney(
                              line.pricing_snapshot.deposit_minor,
                              line.pricing_snapshot.currency
                            )}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : heldLinesError ? (
                  <p className="mt-2 text-xs text-dashboard-danger" role="status">
                    Could not load garment details: {heldLinesError}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-dashboard-muted">Loading garment details…</p>
                )}
              </div>
              <div className="mt-3 rounded-md bg-dashboard-surface p-3">
                <div className="flex items-center justify-between gap-3 text-xs text-dashboard-muted">
                  <div>
                    <span className="font-medium text-dashboard-navy">
                      {display.paymentInstructions.method_name}
                    </span>
                    {display.paymentInstructions.destination_note
                      ? ` · ${display.paymentInstructions.destination_note}`
                      : ""}
                    {display.paymentInstructions.material_url ? (
                      <a
                        href={display.paymentInstructions.material_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 font-medium text-dashboard-accent underline underline-offset-2"
                      >
                        Show the customer the payment instructions
                      </a>
                    ) : null}
                  </div>
                </div>

                {display.paymentInstructions.rail === "cash" ? (
                  <div className="mt-3 grid gap-3">
                    <Field label="Cash received">
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-dashboard-muted">
                          ₱
                        </span>
                        <Input
                          inputMode="decimal"
                          aria-label="Cash received"
                          value={cashAmountReceived}
                          onChange={(event) => {
                            setCashAmountReceived(event.target.value.replace(/[^0-9.]/g, ""));
                            completeGuard.resetIntent();
                          }}
                          className="pl-7"
                        />
                      </div>
                      {cashChangeDueMinor !== null ? (
                        <p className="mt-1 text-xs text-dashboard-muted">
                          Change due:{" "}
                          {formatMinorMoney(
                            cashChangeDueMinor,
                            display.reservation.price_snapshot.currency
                          )}
                        </p>
                      ) : null}
                    </Field>
                    {(step === "held" || step === "details") ? (
                      <p className="text-xs text-dashboard-muted">
                        Confirming records this cash as received.
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs text-dashboard-muted">
                      {receiptAttached
                        ? "The receipt is attached to this reservation. Staff must still verify the payment."
                        : (step === "held" || step === "details")
                          ? "Receipts are optional. A selected receipt stays on this device until you submit for verification. Staff can verify the payment manually without one."
                          : "No receipt was attached. Receipts are optional; staff can verify the payment manually."}
                    </p>
                    {receiptAttached ? (
                      <p role="status" className="text-xs font-medium text-success-500">
                        Receipt attached{receiptFile ? <>: {receiptFile.name}</> : null}. Payment
                        will still require staff verification before confirmation.
                      </p>
                    ) : (step === "held" || step === "details") ? (
                      <div className="flex flex-wrap items-center gap-3">
                        {receiptFile ? (
                          <div className="flex flex-col items-start gap-1">
                            <div className="relative h-24 w-24 overflow-hidden rounded-md border border-dashboard-border bg-dashboard-canvas">
                              {receiptPreviewUrl ? (
                                <StaffMediaImage
                                  src={receiptPreviewUrl}
                                  alt={receiptFile.name}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-dashboard-muted">
                                  <FileText className="h-6 w-6" aria-hidden="true" />
                                  <span className="line-clamp-2 text-center text-[10px]">
                                    {receiptFile.name}
                                  </span>
                                </div>
                              )}
                              <button
                                type="button"
                                aria-label="Remove receipt"
                                disabled={receiptGuard.isSubmitting || completeGuard.isSubmitting}
                                onClick={() => stageReceiptFile(null)}
                                className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-dashboard-danger shadow-sm hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dashboard-accent/50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <X className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                            {receiptPreviewUrl ? (
                              <span
                                className="max-w-24 truncate text-[10px] text-dashboard-muted"
                                title={receiptFile.name}
                              >
                                {receiptFile.name}
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-dashboard-border px-3 text-sm font-medium text-dashboard-navy hover:bg-dashboard-active">
                          <FileUp className="h-4 w-4" aria-hidden="true" />
                          {receiptFile ? "Replace receipt" : "Choose receipt"}
                          <input
                            type="file"
                            className="sr-only"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            disabled={receiptGuard.isSubmitting || completeGuard.isSubmitting}
                            onChange={(event) => {
                              stageReceiptFile(event.currentTarget.files?.[0] ?? null);
                              event.currentTarget.value = "";
                            }}
                          />
                        </label>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            {(step === "held" || step === "details") && !holdExpired ? (
              <>
                <section>
                  <SectionTitle icon={UserRound} title="Customer" />
                  {customerMode === "existing" ? (
                    <Button type="button" variant="secondary" size="sm" onClick={() => {
                      setCustomerMode("new"); setSelectedCustomerId(""); setSelectedCustomerProfile(null);
                      setCustomerProfileError(null); setFullName(""); setPhone(""); setEmail("");
                      setAddress(""); setSocialMedia(""); setNotes(""); completeGuard.resetIntent();
                    }}>Use a different customer</Button>
                  ) : null}

                  {customerMode === "new" ? (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <Field
                        label="Full name"
                        error={completionErrors.full_name}
                        errorId="completion-full-name-error"
                      >
                        <Input
                          required
                          aria-invalid={Boolean(completionErrors.full_name)}
                          aria-describedby={
                            completionErrors.full_name ? "completion-full-name-error" : undefined
                          }
                          value={fullName}
                          onChange={(event) => {
                            setFullName(event.target.value);
                            completeGuard.resetIntent();
                          }}
                        />
                      </Field>
                      <Field
                        label="Phone"
                        error={completionErrors.phone}
                        errorId="completion-phone-error"
                      >
                        <Input
                          required
                          aria-invalid={Boolean(completionErrors.phone)}
                          aria-describedby={
                            completionErrors.phone ? "completion-phone-error" : undefined
                          }
                          inputMode="numeric"
                          autoComplete="tel"
                          maxLength={11}
                          pattern="[0-9]{11}"
                          placeholder="09XXXXXXXXX"
                          value={phone}
                          onChange={(event) => {
                            setPhone(event.target.value.replace(/\D/g, "").slice(0, 11));
                            completeGuard.resetIntent();
                          }}
                        />
                      </Field>
                      <Field
                        label="Email"
                        error={completionErrors.email}
                        errorId="completion-email-error"
                      >
                        <Input
                          required
                          type="email"
                          aria-invalid={Boolean(completionErrors.email)}
                          aria-describedby={
                            completionErrors.email ? "completion-email-error" : undefined
                          }
                          value={email}
                          onChange={(event) => {
                            setEmail(event.target.value);
                            completeGuard.resetIntent();
                          }}
                        />
                      </Field>
                      <Field
                        label="Address"
                        error={completionErrors.address}
                        errorId="completion-address-error"
                      >
                        <Input
                          required
                          aria-invalid={Boolean(completionErrors.address)}
                          aria-describedby={
                            completionErrors.address ? "completion-address-error" : undefined
                          }
                          autoComplete="street-address"
                          maxLength={500}
                          value={address}
                          onChange={(event) => {
                            setAddress(event.target.value);
                            completeGuard.resetIntent();
                          }}
                        />
                      </Field>
                      <Field label="Social media (optional)">
                        <Input
                          maxLength={320}
                          value={socialMedia}
                          onChange={(event) => {
                            setSocialMedia(event.target.value);
                            completeGuard.resetIntent();
                          }}
                        />
                      </Field>
                      <Field label="Customer notes (optional)">
                        <Input
                          value={notes}
                          onChange={(event) => {
                            setNotes(event.target.value);
                            completeGuard.resetIntent();
                          }}
                        />
                      </Field>
                      <CustomerSuggestions name={fullName} disabled={completeGuard.isSubmitting} onSelect={(customer) => {
                        setCustomerOptions([customer]); setCustomerSearch(customer.full_name);
                        setSelectedCustomerId(customer.id); setSelectedCustomerProfile(null);
                        setCustomerProfileError(null); setFullName(customer.full_name);
                        setPhone(customer.phone ?? ""); setEmail(customer.email ?? "");
                        setAddress(""); setSocialMedia(""); setNotes("");
                        setCustomerMode("existing"); setNotice(null); completeGuard.resetIntent();
                      }} />
                    </div>
                  ) : (
                    <div className="mt-3">
                      <Input
                        aria-label="Search existing customer"
                        placeholder="Search name, phone, or email..."
                        value={customerSearch}
                        onChange={(event) => {
                          setCustomerSearch(event.target.value);
                          setSelectedCustomerId("");
                          setSelectedCustomerProfile(null);
                          setCustomerProfileError(null);
                          completeGuard.resetIntent();
                        }}
                      />
                      {customerSearch.trim().length < 2 ? (
                        <p className="mt-2 text-xs text-dashboard-muted">
                          Type at least 2 characters to find an existing customer.
                        </p>
                      ) : null}
                      <div className="mt-2 grid gap-2">
                        {isCustomerSearchPending ? (
                          <p className="text-sm text-dashboard-muted">
                            Waiting to search customers…
                          </p>
                        ) : isCustomerSearchTooShort ? null : (
                          customerOptions.map((customer) => {
                            const isSelected = selectedCustomerId === customer.id;
                            return (
                              <button
                                key={customer.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => {
                                  setSelectedCustomerId(customer.id);
                                  setSelectedCustomerProfile(null);
                                  setCustomerProfileError(null);
                                  const rebookCustomer =
                                    rebookFrom?.customer?.customerId === customer.id
                                      ? rebookFrom.customer
                                      : null;
                                  setFullName(customer.full_name);
                                  setPhone(customer.phone ?? rebookCustomer?.phone ?? "");
                                  setEmail(customer.email ?? rebookCustomer?.email ?? "");
                                  setAddress(rebookCustomer?.address ?? "");
                                  setSocialMedia("");
                                  setNotes("");
                                  setNotice(null);
                                  completeGuard.resetIntent();
                                }}
                                className={cn(
                                  "flex items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors",
                                  isSelected
                                    ? "border-dashboard-accent bg-dashboard-active"
                                    : "border-dashboard-border hover:bg-dashboard-active/40"
                                )}
                              >
                                <span className="min-w-0">
                                  <span className="block truncate font-medium text-dashboard-navy">
                                    {customer.full_name}
                                  </span>
                                  <span className="mt-1 block truncate text-xs text-dashboard-muted">
                                    {customer.phone ?? customer.email ?? "No contact shown"}
                                  </span>
                                </span>
                                <span
                                  className={cn(
                                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                                    isSelected
                                      ? "border-dashboard-accent bg-dashboard-primary text-dashboard-primary-ink"
                                      : "border-dashboard-border text-transparent"
                                  )}
                                  aria-hidden="true"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                      {selectedCustomer ? (
                        <div className="mt-3 space-y-3 rounded-lg border border-dashboard-accent/50 bg-dashboard-active/60 p-3">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-dashboard-muted">
                              Selected customer
                            </p>
                            {customerProfileLoading ? (
                              <p className="mt-1 text-xs text-dashboard-muted">
                                Loading saved customer details…
                              </p>
                            ) : null}
                            {customerProfileError ? (
                              <p role="alert" className="mt-1 text-xs text-dashboard-danger">
                                Could not load the selected customer’s saved details. Try selecting
                                the customer again.
                              </p>
                            ) : null}
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <Field
                              label="Full name"
                              error={completionErrors.full_name}
                              errorId="completion-full-name-error"
                            >
                              <Input
                                required
                                maxLength={200}
                                aria-invalid={Boolean(completionErrors.full_name)}
                                aria-describedby={
                                  completionErrors.full_name
                                    ? "completion-full-name-error"
                                    : undefined
                                }
                                value={fullName}
                                disabled={
                                  customerProfileLoading ||
                                  !currentCustomerProfile ||
                                  Boolean(customerProfileError)
                                }
                                onChange={(event) => {
                                  setFullName(event.target.value);
                                  completeGuard.resetIntent();
                                }}
                              />
                            </Field>
                            <Field
                              label="Phone"
                              error={completionErrors.phone}
                              errorId="completion-phone-error"
                            >
                              <Input
                                required
                                aria-invalid={Boolean(completionErrors.phone)}
                                aria-describedby={
                                  completionErrors.phone ? "completion-phone-error" : undefined
                                }
                                inputMode="numeric"
                                autoComplete="tel"
                                maxLength={11}
                                pattern="[0-9]{11}"
                                placeholder="09XXXXXXXXX"
                                value={phone}
                                disabled={
                                  customerProfileLoading ||
                                  !currentCustomerProfile ||
                                  Boolean(customerProfileError)
                                }
                                onChange={(event) => {
                                  setPhone(event.target.value.replace(/\D/g, "").slice(0, 11));
                                  completeGuard.resetIntent();
                                }}
                              />
                            </Field>
                            <Field
                              label="Email"
                              error={completionErrors.email}
                              errorId="completion-email-error"
                            >
                              <Input
                                required
                                type="email"
                                maxLength={320}
                                aria-invalid={Boolean(completionErrors.email)}
                                aria-describedby={
                                  completionErrors.email ? "completion-email-error" : undefined
                                }
                                value={email}
                                disabled={
                                  customerProfileLoading ||
                                  !currentCustomerProfile ||
                                  Boolean(customerProfileError)
                                }
                                onChange={(event) => {
                                  setEmail(event.target.value);
                                  completeGuard.resetIntent();
                                }}
                              />
                            </Field>
                            <Field
                              label="Address"
                              error={completionErrors.address}
                              errorId="completion-address-error"
                            >
                              <Input
                                required
                                aria-invalid={Boolean(completionErrors.address)}
                                aria-describedby={
                                  completionErrors.address ? "completion-address-error" : undefined
                                }
                                autoComplete="street-address"
                                maxLength={500}
                                value={address}
                                disabled={
                                  customerProfileLoading ||
                                  !currentCustomerProfile ||
                                  Boolean(customerProfileError)
                                }
                                onChange={(event) => {
                                  setAddress(event.target.value);
                                  completeGuard.resetIntent();
                                }}
                              />
                            </Field>
                            <Field label="Social media (optional)">
                              <Input
                                maxLength={320}
                                value={socialMedia}
                                disabled={
                                  customerProfileLoading ||
                                  !currentCustomerProfile ||
                                  Boolean(customerProfileError)
                                }
                                onChange={(event) => {
                                  setSocialMedia(event.target.value);
                                  completeGuard.resetIntent();
                                }}
                              />
                            </Field>
                            <Field label="Customer notes (optional)">
                              <Input
                                maxLength={2_000}
                                value={notes}
                                disabled={
                                  customerProfileLoading ||
                                  !currentCustomerProfile ||
                                  Boolean(customerProfileError)
                                }
                                onChange={(event) => {
                                  setNotes(event.target.value);
                                  completeGuard.resetIntent();
                                }}
                              />
                            </Field>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}
                </section>

                {pastDueBooking ? (
                  <p
                    role="status"
                    className="rounded-lg border border-dashboard-gold/40 bg-dashboard-gold-soft p-3 text-sm text-dashboard-gold-text"
                  >
                    This reservation is in the past. Submitting will record it as a Completed
                    reservation.
                  </p>
                ) : null}
                {pastDueBooking &&
                display.paymentInstructions.rail === "cash" &&
                BigInt(display.reservation.price_snapshot.due_now_minor) > 0n ? (
                  <p className="text-xs text-dashboard-muted">
                    Enter the cash received before recording this past booking as Completed.
                  </p>
                ) : null}

                <div className="flex flex-wrap justify-between gap-2 border-t border-dashboard-border pt-4">
                  <Button
                    type="button"
                    variant={step === "details" ? "secondary" : "danger"}
                    disabled={
                      cancelGuard.isSubmitting ||
                      completeGuard.isSubmitting ||
                      receiptGuard.isSubmitting
                    }
                    onClick={() => {
                      if (step === "details") { setStep("select"); setNotice(null); return; }
                      setCancelDialogError(null);
                      setCancelDialogOpen(true);
                    }}
                  >
                    {step === "details" ? "Back" : "Cancel Hold"}
                  </Button>
                  <Button
                    type="button"
                    disabled={
                      completeGuard.isSubmitting ||
                      cancelGuard.isSubmitting ||
                      receiptGuard.isSubmitting ||
                      !customerReady ||
                      (BigInt(display.reservation.price_snapshot.due_now_minor) > 0n &&
                        (display.paymentInstructions.rail === "cash"
                          ? cashTenderedMinor === null ||
                            BigInt(cashTenderedMinor) <
                              BigInt(display.reservation.price_snapshot.due_now_minor)
                          : false))
                    }
                    onClick={() =>
                      void complete().catch((error) => handleFailure(error, completeGuard))
                    }
                  >
                    {receiptGuard.isSubmitting
                      ? "Uploading receipt…"
                      : completeGuard.isSubmitting
                        ? "Completing…"
                      : step === "details"
                        ? (pastDueBooking ? "Record as Completed" : "Reserve")
                        : pastDueBooking
                          ? "Record as Completed"
                          : display.paymentInstructions.rail === "cash"
                            ? "Confirm Reservation"
                            : "Submit for Verification"}
                  </Button>
                </div>
              </>
            ) : (step === "held" || step === "details") ? (
              <div className="flex justify-end">
                <Button type="button" onClick={reset}>
                  Start over
                </Button>
              </div>
            ) : (
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={reset}>
                  Create another
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    const id = held?.reservation.id;
                    if (!id) return;
                    reset();
                    onOpenChange(false);
                    onViewReservation(id);
                  }}
                >
                  {completionNextAction === "payment_verification"
                    ? "Review Payment"
                    : "View Reservation"}
                </Button>
              </div>
            )}
          </div>
        ) : null}
        <Dialog.Root
          open={cancelDialogOpen}
          onOpenChange={(nextOpen: boolean) => {
            if (cancelGuard.isSubmitting) return;
            setCancelDialogOpen(nextOpen);
            if (nextOpen) setCancelDialogError(null);
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/55" />
            <Dialog.Content className="fixed left-1/2 top-1/2 z-[70] max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-dashboard-border bg-dashboard-surface p-5 shadow-xl focus:outline-none sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Dialog.Title className="text-lg font-semibold text-dashboard-navy">
                    Cancel this hold?
                  </Dialog.Title>
                  <Dialog.Description className="mt-1 text-sm leading-6 text-dashboard-muted">
                    This will permanently cancel the current hold and release the garment. Save the
                    customer details already entered above for rebooking; a name and one valid phone
                    or email are enough, and address and other details are optional. Existing
                    profiles are linked without changes. This does not complete the reservation or
                    copy payment or receipt details.
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Return to reservation"
                    disabled={cancelGuard.isSubmitting}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-dashboard-muted hover:bg-dashboard-active"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>
              {cancelDialogError ? (
                <p
                  role="alert"
                  className="mt-4 rounded-lg border border-dashboard-danger/30 bg-dashboard-danger/10 p-3 text-sm text-dashboard-danger"
                >
                  {cancelDialogError}
                </p>
              ) : null}
              <div className="mt-6 flex flex-col-reverse gap-2 border-t border-dashboard-border pt-4 sm:flex-row sm:flex-wrap sm:justify-between">
                <Button
                  type="button"
                  variant="danger"
                  disabled={cancelGuard.isSubmitting}
                  onClick={() => void cancelHold(false).catch(handleCancelFailure)}
                >
                  {cancelGuard.isSubmitting ? "Cancelling…" : "Cancel hold without saving"}
                </Button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Dialog.Close asChild>
                    <Button type="button" variant="secondary" disabled={cancelGuard.isSubmitting}>
                      Return to reservation
                    </Button>
                  </Dialog.Close>
                  <Button
                    type="button"
                    disabled={cancelGuard.isSubmitting}
                    onClick={() => void cancelHold(true).catch(handleCancelFailure)}
                  >
                    {cancelGuard.isSubmitting
                      ? "Saving and cancelling…"
                      : "Save customer and cancel hold"}
                  </Button>
                </div>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </SheetContent>
    </Sheet>
  );
}

function buildCustomerInput(input: {
  customerMode: CustomerMode;
  selectedCustomerId: CustomerId | "";
  fullName: string;
  phone: string;
  email: string;
  address: string;
  profile: Pick<
    CustomerDetailResponse,
    "id" | "full_name" | "phone" | "email" | "address" | "social_media" | "notes" | "updated_at"
  > | null;
  socialMedia: string;
  notes: string;
}): StaffReservationSubmissionCustomerInput | null {
  if (input.customerMode === "existing") {
    if (!input.selectedCustomerId || !input.profile) return null;
    const completion = staffReservationCompletionCustomer.safeParse({
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: input.address.trim(),
    });
    if (!completion.success) return null;
    return {
      source: "existing",
      customer_id: input.selectedCustomerId,
      profile: {
        ...completion.data,
        social_media: input.socialMedia.trim() || null,
        notes: input.notes.trim() || null,
        expected_updated_at: input.profile.updated_at,
      },
    };
  }

  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  const email = input.email.trim();
  const address = input.address.trim();
  const socialMedia = input.socialMedia.trim();
  const notes = input.notes.trim();
  const completion = staffReservationCompletionCustomer.safeParse({
    full_name: fullName,
    phone,
    email,
    address,
  });
  if (!completion.success) return null;
  return {
    source: "new",
    customer: {
      full_name: completion.data.full_name,
      phone: completion.data.phone,
      email: completion.data.email,
      address: completion.data.address,
      ...(socialMedia ? { social_media: socialMedia } : {}),
      ...(notes ? { notes } : {}),
    },
  };
}

function buildCancellationCustomerInput(input: {
  customerMode: CustomerMode;
  selectedCustomerId: CustomerId | "";
  fullName: string;
  phone: string;
  email: string;
  address: string;
  socialMedia: string;
  notes: string;
}): ReservationCancellationCustomerInput | null {
  if (input.customerMode === "existing") {
    return input.selectedCustomerId
      ? { source: "existing", customer_id: input.selectedCustomerId }
      : null;
  }

  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  const email = input.email.trim();
  if (!fullName || (!phone && !email)) return null;

  const address = input.address.trim();
  const socialMedia = input.socialMedia.trim();
  const notes = input.notes.trim();
  return {
    source: "new",
    customer: {
      full_name: fullName,
      ...(phone ? { phone } : {}),
      ...(email ? { email } : {}),
      ...(address ? { address } : {}),
      ...(socialMedia ? { social_media: socialMedia } : {}),
      ...(notes ? { notes } : {}),
    },
  };
}

/** "08:00" -> "8:00 AM": a branch-local wall-clock time, so no timezone conversion applies. */
function formatLocalClock(time: string): string {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(
    new Date(Date.UTC(2000, 0, 1, hours, minutes))
  );
}

function toRequestedInterval(
  pickupDate: string,
  pickupTime: string,
  dueDate: string,
  dueTime: string,
  timeZone: string
): { start: string; end: string } | null {
  if (!pickupDate || !pickupTime || !dueDate || !dueTime) return null;
  const start = zonedLocalDateTimeToInstant(`${pickupDate}T${pickupTime}`, timeZone);
  const end = zonedLocalDateTimeToInstant(`${dueDate}T${dueTime}`, timeZone);
  if (!start || !end || start.getTime() >= end.getTime()) return null;
  if (end.getTime() - start.getTime() > 31 * 24 * 60 * 60 * 1000) return null;
  return { start: start.toISOString(), end: end.toISOString() };
}

/**
 * Rental days are branch-local dates counted inclusively: the pickup date is Day 1, so a 3-day
 * package picked up Oct 5 is returned Oct 7. Clock times do not change the count. The API applies
 * the same rule and remains authoritative for the price.
 */
function minimumRentalDurationIssue(
  variant: ClothingDetail["variants"][number] | null,
  requestedInterval: { start: string; end: string } | null,
  timeZone: string
): string | null {
  if (!variant || !requestedInterval || variant.pricing_mode !== "fixed_duration") return null;
  const includedDays = includedRentalDays(variant);
  const pickupDate = localDateTimeParts(new Date(requestedInterval.start), timeZone).date;
  const returnDate = localDateTimeParts(new Date(requestedInterval.end), timeZone).date;
  if (inclusiveRentalDays(pickupDate, returnDate) >= includedDays) return null;
  const earliestReturn = addIsoDays(pickupDate, includedDays - 1);
  return `This is a ${includedDays}-day rental. The pickup date counts as Day 1, so for a pickup on ${formatIsoDateForDisplay(pickupDate)} the earliest return date is ${formatIsoDateForDisplay(earliestReturn)}. ${formatRecoveryPolicy(variant)}`;
}

function includedRentalDays(variant: ClothingDetail["variants"][number]): number {
  return Math.max(1, Math.floor(variant.included_duration_minutes / (24 * 60)));
}

function inclusiveRentalDays(pickupDate: string, returnDate: string): number {
  return (isoDateToUtcMs(returnDate) - isoDateToUtcMs(pickupDate)) / 86_400_000 + 1;
}

function addIsoDays(isoDate: string, days: number): string {
  return new Date(isoDateToUtcMs(isoDate) + days * 86_400_000).toISOString().slice(0, 10);
}

function isoDateToUtcMs(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return Date.UTC(year!, month! - 1, day!);
}

function formatRentalPackage(variant: ClothingDetail["variants"][number]): string {
  const days = includedRentalDays(variant);
  return `${days}-day rental (pickup day is Day 1)`;
}

function formatVariantPricingRule(variant: ClothingDetail["variants"][number]): string {
  const price = formatMinorMoney(variant.rental_price_minor, variant.currency);
  if (variant.pricing_mode === "daily") return `${price}/day`;
  const extra = formatMinorMoney(variant.extra_day_price_minor, variant.currency);
  return `${price} · ${formatRentalPackage(variant)} · Extra days ${extra}/day`;
}

function formatRentalAvailabilityPolicy(variant: ClothingDetail["variants"][number]): string {
  const rentalRule =
    variant.pricing_mode === "fixed_duration"
      ? formatRentalPackage(variant)
      : "Daily rental, priced per calendar day with the pickup day as Day 1";
  return `${rentalRule}. ${formatRecoveryPolicy(variant)}`;
}

function formatRecoveryPolicy(variant: ClothingDetail["variants"][number]): string {
  const recovery = formatDurationMinutes(variant.turnaround_minutes);
  if (variant.turnaround_minutes === 0) {
    return "No recovery period is added after return.";
  }
  return `After return, this garment stays unavailable for ${recovery} of recovery before it can be rented again.`;
}

function formatDurationMinutes(minutes: number): string {
  if (minutes % (24 * 60) === 0) {
    const days = minutes / (24 * 60);
    return `${days} ${days === 1 ? "day" : "days"}`;
  }
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }
  return `${minutes} minutes`;
}

function formatIsoDateForDisplay(value: string): string {
  const date = parseCalendarDate(value);
  if (!date) return value;
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function ExactAvailabilityStatus({
  availability,
  error,
  loading,
  itemLabel,
  recoveryHint,
}: {
  availability: StaffReservationAvailabilityCheckResponse | null;
  error: string | null;
  loading: boolean;
  itemLabel: string | null;
  recoveryHint?: string | null;
}) {
  if (loading) {
    return (
      <p className="mt-2 text-xs text-dashboard-muted" role="status">
        Checking exact pickup and return times…
      </p>
    );
  }
  if (error) {
    return (
      <p className="mt-2 text-xs text-dashboard-danger" role="alert">
        {error}
      </p>
    );
  }
  if (!availability) return null;
  if (!availability.available) {
    return (
      <p className="mt-2 text-xs text-dashboard-danger" role="status">
        {recoveryHint ??
          `${itemLabel ? `${itemLabel} is not available` : "No garment is available"} for the exact pickup and return times. Try another time or date range.`}
      </p>
    );
  }
  return (
    <div className="mt-2 space-y-1 text-xs text-dashboard-green-text" role="status">
      <p className="font-medium">
        {itemLabel ? `${itemLabel}: ` : "Available · "}
        {availability.available_assets} {availability.available_assets === 1 ? "piece" : "pieces"}
      </p>
      <p className="text-dashboard-muted">
        Rental preview{" "}
        {formatMinorMoney(
          availability.rental_preview.rental_total_minor,
          availability.rental_preview.currency
        )}
        {availability.rental_preview.extra_day_count > 0
          ? ` · ${availability.rental_preview.extra_day_count} extra ${availability.rental_preview.extra_day_count === 1 ? "day" : "days"}`
          : ""}
        . Reserve revalidates this interval before claiming a physical garment.
      </p>
    </div>
  );
}

function SectionTitle({ icon: Icon, title }: { icon: typeof CalendarDays; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-dashboard-accent" aria-hidden="true" />
      <h3 className="text-sm font-semibold text-dashboard-navy">{title}</h3>
    </div>
  );
}

function Field({
  children,
  label,
  error,
  errorId,
}: {
  children: React.ReactNode;
  label: string;
  error?: string | undefined;
  errorId?: string | undefined;
}) {
  return (
    <div>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-dashboard-muted">{label}</span>
        {children}
      </label>
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </div>
  );
}

function FieldError({ id, children }: { id?: string | undefined; children: React.ReactNode }) {
  return (
    <p id={id} className="mt-1 text-xs text-dashboard-danger" aria-live="polite">
      {children}
    </p>
  );
}

function SummaryValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-dashboard-muted">{label}</p>
      <p className="mt-1 font-medium text-dashboard-navy">{value}</p>
    </div>
  );
}

function StepBadge({
  active,
  done,
  number,
  label,
}: {
  active: boolean;
  done: boolean;
  number: string;
  label: string;
}) {
  return (
    <span
      className={cn(
        "flex min-w-0 items-center justify-center rounded-full border px-2 py-1.5 text-center leading-tight sm:px-2.5 sm:py-1",
        active || done
          ? "border-dashboard-accent bg-dashboard-active text-dashboard-accent"
          : "border-dashboard-border text-dashboard-muted"
      )}
    >
      <span className="sm:hidden" aria-label={`${number}. ${label}`}>
        {number}
      </span>
      <span className="hidden sm:inline">
        {number}. {label}
      </span>
    </span>
  );
}

function Notice({ tone, text }: { tone: "info" | "success" | "attention"; text: string }) {
  return (
    <div
      role={tone === "attention" ? "alert" : "status"}
      className={cn(
        "mt-4 rounded-lg border px-3 py-2 text-sm",
        tone === "success" && "border-emerald-200 bg-emerald-50 text-emerald-800",
        tone === "info" && "border-blue-200 bg-blue-50 text-blue-800",
        tone === "attention" && "border-amber-200 bg-amber-50 text-amber-800"
      )}
    >
      {text}
    </div>
  );
}

function minorUnitsToMajorInput(value: string): string {
  const minor = BigInt(value);
  const whole = minor / 100n;
  const cents = minor % 100n;
  return cents === 0n ? whole.toString() : `${whole}.${cents.toString().padStart(2, "0")}`;
}

function majorInputToMinorUnits(value: string): string | null {
  const match = /^(0|[1-9]\d*)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const whole = BigInt(match[1] ?? "0");
  const centsText = (match[2] ?? "").padEnd(2, "0");
  const cents = BigInt(centsText || "0");
  return (whole * 100n + cents).toString();
}

async function fileSha256Base64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", bytes));
  let binary = "";
  digest.forEach((value) => {
    binary += String.fromCharCode(value);
  });
  return btoa(binary);
}

function formatMinorMoney(value: string, currency: string): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value) / 100);
}

function reservationVariantLabel(sizeLabel: string | null, colorLabel: string | null): string {
  return `${displaySizeLabel(sizeLabel)}${colorLabel ? ` · ${colorLabel}` : ""}`;
}

function formatCountdown(valueMs: number): string {
  const seconds = Math.max(0, Math.ceil(valueMs / 1_000));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function toApiError(error: unknown): DrezivoApiError {
  return error instanceof DrezivoApiError
    ? error
    : new DrezivoApiError("Could not complete this reservation action. Please try again.", {
        status: 503,
      });
}

function toMessage(error: unknown): string {
  return toApiError(error).message;
}
