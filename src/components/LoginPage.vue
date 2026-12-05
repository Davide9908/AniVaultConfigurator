<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { login } from '@/api/animeConfigurationApi'

const emit = defineEmits<{
  success: [token: string]
}>()

const authStore = useAuthStore()
const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref<string | null>(null)

async function handleSubmit() {
  if (loading.value) {
    return
  }

  loading.value = true
  error.value = null

  try {
    const token = await login(username.value.trim(), password.value)
    authStore.setToken(token)
    emit('success', token)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unable to login'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="login-form" @submit.prevent="handleSubmit">
    <h2 class="login-title">Sign in</h2>
    <p class="login-subtitle">Access AniVault with your credentials</p>

    <div class="field">
      <label for="username">Username</label>
      <input
        id="username"
        v-model="username"
        type="text"
        autocomplete="username"
        placeholder="Username"
        required
      />
    </div>

    <div class="field">
      <label for="password">Password</label>
      <input
        id="password"
        v-model="password"
        type="password"
        autocomplete="current-password"
        placeholder="Password"
        required
      />
    </div>

    <p v-if="error" class="login-error" role="alert">{{ error }}</p>

    <button class="login-submit" type="submit" :disabled="loading">
      {{ loading ? 'Signing in...' : 'Sign in' }}
    </button>
  </form>
</template>

<style scoped>
.login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 22rem;
  padding: 2rem;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
}

.login-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
}

.login-subtitle {
  margin: -0.5rem 0 0.5rem;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.field label {
  font-size: 0.875rem;
  font-weight: 500;
}

.field input {
  padding: 0.625rem 0.75rem;
  font-size: 0.9375rem;
  color: var(--color-text);
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  outline: none;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.field input:focus {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px rgba(124, 108, 255, 0.25);
}

.login-error {
  margin: 0;
  font-size: 0.875rem;
  color: var(--color-danger);
}

.login-submit {
  margin-top: 0.5rem;
  padding: 0.625rem 0.75rem;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, var(--color-accent), #9d6bff);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition:
    opacity 0.2s ease,
    transform 0.1s ease;
}

.login-submit:hover:not(:disabled) {
  opacity: 0.9;
}

.login-submit:active:not(:disabled) {
  transform: translateY(1px);
}

.login-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
