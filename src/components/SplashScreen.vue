<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const logoSrc = `${import.meta.env.BASE_URL}logo.svg`
const visible = ref(true)
let timer = null

onMounted(() => {
  timer = setTimeout(() => (visible.value = false), 2200)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <Transition name="fade">
    <button v-if="visible" type="button" class="splash" @click="visible = false">
      <img :src="logoSrc" alt="" class="logo" />
      <span class="name">Elena Phenomenal Studio</span>
    </button>
  </Transition>
</template>

<style scoped>
.splash {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 24px;
  border: 0;
  background: linear-gradient(160deg, #bfe6ff 0%, #e6d6ff 50%, #ffd3ec 100%);
  cursor: pointer;
}

.logo {
  width: min(60vw, 45vh, 320px);
  animation: pop 0.7s cubic-bezier(0.3, 1.6, 0.5, 1) both;
}

.name {
  font-size: clamp(1.8rem, 7vw, 3rem);
  font-weight: 700;
  color: var(--ink);
  text-align: center;
}

.fade-leave-active {
  transition: opacity 0.4s ease;
}

.fade-leave-to {
  opacity: 0;
}

@keyframes pop {
  from {
    transform: scale(0.5);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .logo {
    animation: none;
  }
}
</style>
