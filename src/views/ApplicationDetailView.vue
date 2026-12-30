<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
  acceptApplication,
  getApplication,
  rejectApplication,
  sendCounterOffer,
  withdrawApplication,
} from "@/api/applications";
import { HttpError } from "@/api/http";
import ApplicationStatusBadge from "@/components/ApplicationStatusBadge.vue";
import CareDetailsCard from "@/components/CareDetailsCard.vue";
import CatAvatar from "@/components/CatAvatar.vue";
import NegotiationThread from "@/components/NegotiationThread.vue";
import OfferForm from "@/components/OfferForm.vue";
import { countDays } from "@/lib/dates";
import { formatDateRange, formatPrice, plural } from "@/lib/format";
import {
  availableActions,
  comparedToAsking,
  counterpartName,
  statusMessage,
} from "@/lib/negotiation";
import { usePolling } from "@/lib/polling";
import {
  cardClass,
  dangerButton,
  primaryButton,
  secondaryButton,
} from "@/lib/ui";
import { useNotificationStore } from "@/stores/notification-store";
import type { ApplicationDetail, OfferInput } from "@/types/application";

const route = useRoute();
const notifications = useNotificationStore();
const id = computed(() => Number(route.params.id));

const application = ref<ApplicationDetail | null>(null);
const isLoading = ref(true);
const notFound = ref(false);
const loadError = ref("");
const actionError = ref("");
const justAgreed = ref(false);

type Action = "accept" | "counter" | "end";
const busy = ref<Action | null>(null);

// Which panel is open under the thread. Only one at a time.
const panel = ref<"none" | "counter" | "accept" | "end">("none");
// The offer the user was SHOWN when they opened the accept panel. We accept exactly that one: if
// a newer offer has arrived meanwhile, the API refuses instead of accepting terms nobody saw.
const acceptingOfferId = ref<number | null>(null);

// Every change to `application` bumps this. A background refresh remembers the number it started
// with and is thrown away if it changed meanwhile: a slow, older answer must never overwrite the
// newer result of something the user just did.
let version = 0;

const actions = computed(() =>
  application.value
    ? availableActions(application.value)
    : {
        canCounter: false,
        canAccept: false,
        canReject: false,
        canWithdraw: false,
      },
);
const otherName = computed(() =>
  application.value ? counterpartName(application.value) : "",
);
const days = computed(() =>
  application.value
    ? countDays(
        application.value.request.startDate,
        application.value.request.endDate,
      )
    : 0,
);
const message = computed(() =>
  application.value ? statusMessage(application.value) : "",
);
const isMyTurn = computed(
  () =>
    application.value?.status === "PENDING" &&
    application.value.turn === application.value.viewerRole,
);
const acceptingOffer = computed(
  () =>
    application.value?.offers.find((o) => o.id === acceptingOfferId.value) ??
    null,
);
const backLink = computed(() =>
  application.value?.viewerRole === "OWNER"
    ? {
        name: "request-applications",
        params: { id: application.value.requestId },
      }
    : { name: "applications" },
);

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong";
}

async function load() {
  const started = version;
  try {
    const fresh = await getApplication(id.value);
    if (started !== version) return;
    application.value = fresh;
    version++;
  } catch (error) {
    if (error instanceof HttpError && error.status === 404)
      notFound.value = true;
    else if (!application.value) loadError.value = errorText(error);
    // A failed background refresh keeps showing what we have; the next one will try again.
  }
}

// Seeing the application, or a change to it arriving while you look, reads its notifications.
watch(
  () => application.value && `${application.value.id}:${application.value.updatedAt}:${application.value.offers.length}`,
  (seen) => {
    if (seen) void notifications.markApplicationRead(application.value!.id);
  },
);

onMounted(async () => {
  await load();
  isLoading.value = false;
});

usePolling(async () => {
  if (busy.value === null && application.value?.status === "PENDING")
    await load();
});

async function run(action: Action, call: () => Promise<ApplicationDetail>) {
  actionError.value = "";
  busy.value = action;
  try {
    application.value = await call();
    version++;
    justAgreed.value = application.value.status === "ACCEPTED";
    panel.value = "none";
    acceptingOfferId.value = null;
  } catch (error) {
    actionError.value = errorText(error);
    // 409 = it changed under us (a new offer, or the other side ended it). Show the new state.
    if (error instanceof HttpError && error.status === 409) {
      panel.value = "none";
      acceptingOfferId.value = null;
      await load();
    }
  } finally {
    busy.value = null;
  }
}

function openAccept() {
  actionError.value = "";
  acceptingOfferId.value = application.value?.currentOffer.id ?? null;
  panel.value = "accept";
}

const counter = (input: OfferInput) =>
  run("counter", () => sendCounterOffer(id.value, input));
const accept = () =>
  run("accept", () => acceptApplication(id.value, acceptingOfferId.value!));
const endIt = () =>
  run("end", () =>
    application.value?.viewerRole === "OWNER"
      ? rejectApplication(id.value)
      : withdrawApplication(id.value),
  );
</script>

<template>
  <section class="mx-auto max-w-5xl">
    <RouterLink
      :to="backLink"
      class="text-sm font-semibold text-[#4f6b4e] underline"
      >Back</RouterLink
    >

    <p v-if="isLoading" class="mt-8 text-[#5b6b57]">Loading...</p>

    <div v-else-if="notFound" :class="[cardClass, 'mt-8 p-8 text-center']">
      <p class="text-xl font-bold">This application is not available</p>
      <p class="mx-auto mt-2 max-w-md text-[#5b6b57]">
        It does not exist, or it belongs to someone else.
      </p>
      <RouterLink
        :to="{ name: 'applications' }"
        :class="[primaryButton, 'mt-5']"
        >My applications</RouterLink
      >
    </div>

    <p
      v-else-if="loadError"
      class="mt-8 rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
      role="alert"
    >
      {{ loadError }}
    </p>

    <div v-else-if="application" class="mt-4 space-y-5">
      <header :class="[cardClass, 'flex items-center gap-5 p-5']">
        <div class="h-24 w-24 shrink-0 overflow-hidden rounded-2xl">
          <CatAvatar
            :photo-url="application.request.cat.photoUrl"
            :name="application.request.cat.name"
          />
        </div>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-3">
            <h1 class="text-3xl font-bold">
              {{ application.request.cat.name }}
            </h1>
            <ApplicationStatusBadge :status="application.status" />
          </div>
          <p class="mt-1 text-lg">
            {{
              formatDateRange(
                application.request.startDate,
                application.request.endDate,
              )
            }}
          </p>
          <p class="text-sm text-[#5b6b57]">
            {{ plural(days, "day") }} · {{ application.request.city }}
          </p>
        </div>
      </header>

      <p
        v-if="justAgreed"
        class="rounded-2xl bg-[#e4ecdf] px-5 py-4 font-semibold text-[#3f5a3e]"
        role="status"
      >
        It is agreed. {{ formatPrice(application.currentOffer.pricePerDay) }} a
        day, {{ plural(application.currentOffer.visitsPerDay, "visit") }} a day.
      </p>

      <CareDetailsCard
        v-if="application.status === 'ACCEPTED'"
        :key="application.id"
        :application-id="application.id"
        :viewer-role="application.viewerRole"
        :cat-name="application.request.cat.name"
      />

      <div class="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div :class="[cardClass, 'overflow-hidden']">
          <p
            :class="[
              'border-b border-[#c3d1bc] px-5 py-4 font-semibold',
              isMyTurn
                ? 'bg-[#f9e3c8] text-[#8a4410]'
                : 'bg-[#e4ecdf] text-[#3f5a3e]',
            ]"
            :role="isMyTurn ? 'status' : undefined"
          >
            {{ message }}
          </p>

          <div class="bg-[#faf6ec] p-5">
            <NegotiationThread
              :offers="application.offers"
              :viewer-role="application.viewerRole"
              :other-name="otherName"
              :accepted-offer-id="application.acceptedOfferId"
            />
          </div>

          <p
            v-if="actionError"
            class="mx-5 mt-5 rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
            role="alert"
          >
            {{ actionError }}
          </p>

          <!-- Accept: shows exactly the offer the user is about to agree to. -->
          <div
            v-if="panel === 'accept' && actions.canAccept && acceptingOffer"
            class="space-y-4 border-t border-[#c3d1bc] p-5"
          >
            <p class="text-lg font-bold">Agree to these terms?</p>
            <p>
              {{ formatPrice(acceptingOffer.pricePerDay) }} a day ·
              {{ plural(acceptingOffer.visitsPerDay, "visit") }} a day ·
              <strong>{{
                formatPrice(acceptingOffer.pricePerDay * days)
              }}</strong>
              for {{ plural(days, "day") }}
            </p>
            <p class="text-sm text-[#5b6b57]">
              This ends the negotiation.
              <template v-if="application.viewerRole === 'OWNER'">
                Other applicants will be turned down and your request will be
                marked as filled.
              </template>
            </p>
            <div class="flex flex-wrap gap-3">
              <button
                type="button"
                :class="primaryButton"
                :disabled="busy !== null"
                @click="accept"
              >
                {{ busy === "accept" ? "Agreeing..." : "Yes, agree" }}
              </button>
              <button
                type="button"
                :class="secondaryButton"
                :disabled="busy !== null"
                @click="panel = 'none'"
              >
                Keep negotiating
              </button>
            </div>
          </div>

          <div
            v-else-if="panel === 'counter' && actions.canCounter"
            class="space-y-4 border-t border-[#c3d1bc] p-5"
          >
            <p class="text-lg font-bold">Your counter-offer</p>
            <OfferForm
              :initial-price="application.currentOffer.pricePerDay"
              :initial-visits="application.currentOffer.visitsPerDay"
              :days="days"
              :asking-price="application.request.askingPricePerDay"
              submit-label="Send counter-offer"
              busy-label="Sending..."
              :busy="busy === 'counter'"
              message-label="Message (optional)"
              message-placeholder="Explain your offer"
              cancellable
              @submit="counter"
              @cancel="panel = 'none'"
            />
          </div>

          <div
            v-else-if="
              panel === 'end' && (actions.canReject || actions.canWithdraw)
            "
            class="space-y-4 border-t border-[#c3d1bc] p-5"
          >
            <p class="text-lg font-bold">
              {{
                application.viewerRole === "OWNER"
                  ? `Decline ${otherName}?`
                  : "Withdraw your application?"
              }}
            </p>
            <p class="text-sm text-[#5b6b57]">This cannot be undone.</p>
            <div class="flex flex-wrap gap-3">
              <button
                type="button"
                :class="dangerButton"
                :disabled="busy !== null"
                @click="endIt"
              >
                {{
                  busy === "end"
                    ? "Working..."
                    : application.viewerRole === "OWNER"
                      ? "Yes, decline"
                      : "Yes, withdraw"
                }}
              </button>
              <button
                type="button"
                :class="secondaryButton"
                :disabled="busy !== null"
                @click="panel = 'none'"
              >
                Go back
              </button>
            </div>
          </div>

          <div
            v-else-if="application.status === 'PENDING'"
            class="flex flex-wrap items-center gap-3 border-t border-[#c3d1bc] p-5"
          >
            <button
              v-if="actions.canAccept"
              type="button"
              :class="primaryButton"
              @click="openAccept"
            >
              Accept
              {{ formatPrice(application.currentOffer.pricePerDay) }} a day
            </button>
            <button
              v-if="actions.canCounter"
              type="button"
              :class="secondaryButton"
              @click="panel = 'counter'"
            >
              Make a counter-offer
            </button>
            <button
              v-if="actions.canReject || actions.canWithdraw"
              type="button"
              :class="[dangerButton, 'ml-auto']"
              @click="panel = 'end'"
            >
              {{ actions.canReject ? "Decline" : "Withdraw application" }}
            </button>
          </div>
        </div>

        <aside :class="[cardClass, 'divide-y divide-[#c3d1bc]']">
          <div class="p-5">
            <p class="text-sm font-semibold text-[#4f6b4e]">
              {{
                application.status === "ACCEPTED"
                  ? "Agreed terms"
                  : "Latest offer"
              }}
            </p>
            <p class="mt-1 text-3xl font-bold">
              {{ formatPrice(application.currentOffer.pricePerDay * days) }}
            </p>
            <p class="text-sm text-[#5b6b57]">
              {{ formatPrice(application.currentOffer.pricePerDay) }} a day ×
              {{ plural(days, "day") }} ·
              {{ plural(application.currentOffer.visitsPerDay, "visit") }} a day
            </p>
          </div>
          <div class="p-5">
            <p class="text-sm font-semibold text-[#4f6b4e]">
              The owner asked for
            </p>
            <p class="mt-1 font-bold">
              {{ formatPrice(application.request.askingPricePerDay) }} a day ·
              {{ plural(application.request.askingVisitsPerDay, "visit") }} a
              day
            </p>
            <p class="text-sm text-[#5b6b57]">
              {{
                comparedToAsking(
                  application.currentOffer.pricePerDay,
                  application.request.askingPricePerDay,
                )
              }}
            </p>
          </div>
          <div class="flex gap-3 p-5">
            <span
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#6b8a69] font-bold text-white"
              aria-hidden="true"
              >{{ otherName.charAt(0).replace(/[a-z]/, (c) => c.toUpperCase()) }}</span
            >
            <div class="min-w-0">
              <p class="text-sm font-semibold text-[#4f6b4e]">
                {{
                  application.viewerRole === "OWNER" ? "The sitter" : "Posted by"
                }}
              </p>
              <p class="font-bold">{{ otherName }}</p>
              <template v-if="application.viewerRole === 'OWNER'">
                <p
                  v-if="application.sitter.experienceInYears !== null"
                  class="text-sm text-[#5b6b57]"
                >
                  {{ plural(application.sitter.experienceInYears, "year") }} of
                  experience
                  <template v-if="application.sitter.city">
                    · {{ application.sitter.city }}</template
                  >
                </p>
                <p
                  v-if="application.sitter.bio"
                  class="mt-2 whitespace-pre-line text-sm"
                >
                  {{ application.sitter.bio }}
                </p>
              </template>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </section>
</template>
