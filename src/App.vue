<script setup>
import { computed } from "vue";
import { RouterView, useRoute } from "vue-router";
import LanguageSwitcher from "@/components/LanguageSwitcher.vue";

const route = useRoute();
const showFloatingLanguageSwitcher = computed(
  () => !String(route.path || "").startsWith("/app")
);
</script>

<template>
  <div>
    <div v-if="showFloatingLanguageSwitcher" class="fixed right-4 top-4 z-[60]">
      <LanguageSwitcher compact />
    </div>
    <RouterView />
  </div>
</template>
