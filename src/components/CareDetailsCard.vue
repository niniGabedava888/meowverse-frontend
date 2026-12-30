<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { getCareDetails } from "@/api/applications";
import { HttpError } from "@/api/http";
import { cardClass, secondaryButton } from "@/lib/ui";
import type { CareDetails } from "@/types/careDetails";
import type { Role } from "@/types/application";

const props = defineProps<{
  applicationId: number;
  viewerRole: Role;
  catName: string;
}>();

const details = ref<CareDetails | null>(null);
const isLoading = ref(true);
// The API answers 404 once the sitter's access window has passed.
const isClosed = ref(false);
const errorMessage = ref("");

// Each side sees the other's number, and is nudged to add their own.
const contact = computed(() => {
  if (!details.value) return null;
  const { owner, sitter } = details.value;
  return props.viewerRole === "OWNER"
    ? { me: owner, other: sitter }
    : { me: sitter, other: owner };
});

const catNotes = computed(() => {
  const cat = details.value?.cat;
  if (!cat) return [];
  return [
    { label: "Feeding", text: cat.feedingInstructions },
    { label: "Medication", text: cat.medication },
    { label: "Personality", text: cat.temperament },
  ].filter((note) => note.text);
});

async function load() {
  isLoading.value = true;
  errorMessage.value = "";
  try {
    details.value = await getCareDetails(props.applicationId);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404)
      isClosed.value = true;
    else
      errorMessage.value =
        error instanceof Error ? error.message : "Something went wrong";
  } finally {
    isLoading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section :class="[cardClass, 'p-5']" aria-labelledby="care-details-title">
    <h2 id="care-details-title" class="text-xl font-bold">Care details</h2>
    <p class="text-sm text-[#5b6b57]">
      {{
        viewerRole === "OWNER"
          ? "This is what your sitter can see. Nobody else can."
          : `Private. Everything you need to look after ${catName}.`
      }}
    </p>

    <p v-if="isLoading" class="mt-4 text-[#5b6b57]">Loading...</p>

    <p v-else-if="isClosed" class="mt-4 text-sm text-[#5b6b57]">
      These details are no longer available.
    </p>

    <div v-else-if="errorMessage" class="mt-4 space-y-3">
      <p
        class="rounded-xl bg-[#fbe9dc] px-4 py-3 text-sm text-[#9a3b12]"
        role="alert"
      >
        {{ errorMessage }}
      </p>
      <button type="button" :class="secondaryButton" @click="load">
        Try again
      </button>
    </div>

    <dl v-else-if="details && contact" class="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <dt class="text-sm font-semibold text-[#4f6b4e]">
          {{ viewerRole === "OWNER" ? "Your sitter" : "Owner" }}
        </dt>
        <dd class="mt-1">
          {{ contact.other.name }}
          <a
            v-if="contact.other.phone"
            :href="`tel:${contact.other.phone}`"
            class="block text-lg font-bold underline"
            >{{ contact.other.phone }}</a
          >
          <span v-else class="block text-sm text-[#5b6b57]"
            >No phone number yet.</span
          >
        </dd>
      </div>
      <div>
        <dt class="text-sm font-semibold text-[#4f6b4e]">Address</dt>
        <dd class="mt-1 text-lg font-bold">
          {{ details.address ?? "No address was added." }}
        </dd>
      </div>
      <div v-if="details.notes">
        <dt class="text-sm font-semibold text-[#4f6b4e]">
          Notes from the owner
        </dt>
        <dd class="mt-1 whitespace-pre-line">{{ details.notes }}</dd>
      </div>
      <div v-for="note in catNotes" :key="note.label">
        <dt class="text-sm font-semibold text-[#4f6b4e]">{{ note.label }}</dt>
        <dd class="mt-1 whitespace-pre-line">{{ note.text }}</dd>
      </div>
      <div v-if="details.cat.vetName || details.cat.vetPhone">
        <dt class="text-sm font-semibold text-[#4f6b4e]">Vet</dt>
        <dd class="mt-1">
          {{ details.cat.vetName }}
          <a
            v-if="details.cat.vetPhone"
            :href="`tel:${details.cat.vetPhone}`"
            class="block font-semibold underline"
            >{{ details.cat.vetPhone }}</a
          >
        </dd>
      </div>
    </dl>
    <p
      v-if="contact && !contact.me.phone"
      class="mt-4 rounded-xl bg-[#f9e3c8] px-4 py-3 text-sm text-[#8a4410]"
    >
      {{ contact.other.name }} cannot call you yet.
      <RouterLink :to="{ name: 'account' }" class="font-semibold underline"
        >Add your phone number</RouterLink
      >
    </p>
  </section>
</template>
