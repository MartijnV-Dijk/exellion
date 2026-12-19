<template>
  <transition
    enter-active-class="animate__animated animate__fadeIn"
    leave-active-class="animate__animated animate__fadeOut"
  >
    <div
      v-if="message"
      class="pointer-events-none absolute inset-x-0 flex justify-center"
      style="bottom: 20%"
    >
      <div
        role="status"
        class="rounded px-4 py-2 text-base text-gray-100 shadow-lg"
        :class="message.isWarning ? 'bg-yellow-700' : 'bg-gray-800'"
      >
        <i
          class="fas mr-2"
          :class="
            message.isWarning
              ? 'fa-exclamation-triangle'
              : 'fa-coins text-yellow-300'
          "
        />
        {{ message.text }}
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { useLootToast } from "./useLootToast";

const { message } = useLootToast();
</script>
