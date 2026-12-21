<script setup lang="ts">
import { useAuthStore } from "@/stores/auth-store";

const auth = useAuthStore();

const next = [
  {
    title: "Your cats",
    text: "Add your cats with their care notes, so a sitter knows exactly what they need.",
  },
  {
    title: "Sitting requests",
    text: "Post the dates you are away and find someone who can visit your home.",
  },
];
</script>

<template>
  <section>
    <h1 class="text-3xl font-bold sm:text-4xl">Hi, {{ auth.user?.name }}!</h1>
    <p class="mt-2 max-w-2xl text-[#5b6b57]">
      Welcome to MeowVerse. This is where you will look after your cats and find
      sitters you can trust.
    </p>

    <div class="mt-8 grid gap-5 sm:grid-cols-2">
      <article
        v-for="item in next"
        :key="item.title"
        class="rounded-2xl border border-[#c3d1bc] bg-[#fffdf8] p-6"
      >
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-xl font-bold">{{ item.title }}</h2>
          <span
            class="rounded-full bg-[#e4ecdf] px-3 py-1 text-xs font-semibold text-[#4f6b4e]"
          >
            Coming next
          </span>
        </div>
        <p class="mt-2 text-[#5b6b57]">{{ item.text }}</p>
      </article>
    </div>
  </section>
</template>
