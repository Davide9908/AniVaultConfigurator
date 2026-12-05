<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AnimeConfigurationTable from './components/AnimeConfigurationTable.vue'
import LoginPage from './components/LoginPage.vue'
import { fetchAnimeConfigurations, fetchFolderSeparator } from './api/animeConfigurationApi'
import UpdateAnimeConfigurationModal from './components/UpdateAnimeConfigurationModal.vue'
import { useAuthStore } from './stores/auth'
import type {
  AnimeConfiguration,
  UpdateAnimeConfigurationRequest,
} from './types/animeConfiguration'

const authStore = useAuthStore()
const isAuthenticated = computed(() => authStore.isAuthenticated)

const items = ref<AnimeConfiguration[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const editingItem = ref<AnimeConfiguration | null>(null)
const folderSeparator = ref<string | null>(null)

async function loadAnimeConfigurations() {
  const token = authStore.token
  if (!token) {
    return
  }

  loading.value = true
  error.value = null

  try {
    items.value = await fetchAnimeConfigurations(token)
  } catch (err) {
    if (err instanceof Error && err.message === 'Unauthorized') {
      authStore.clearToken()
    }
    error.value = err instanceof Error ? err.message : 'Unable to load the anime configuration'
  } finally {
    loading.value = false
  }
}

async function loadFolderSeparator() {
  const token = authStore.token
  if (!token) {
    return
  }

  try {
    folderSeparator.value = await fetchFolderSeparator(token)
  } catch {
    // Keep the current separator value when the lookup fails.
  }
}

function handleLoginSuccess() {
  void loadAnimeConfigurations()
  void loadFolderSeparator()
}

function handleLogout() {
  authStore.clearToken()
  items.value = []
  error.value = null
  editingItem.value = null
}

function handleEdit(item: AnimeConfiguration) {
  editingItem.value = item
}

function handleUpdateConfiguration(request: UpdateAnimeConfigurationRequest) {
  const item = editingItem.value

  if (!item) {
    return
  }

  items.value = items.value.map((current) =>
    current.animeConfigurationId === item.animeConfigurationId
      ? { ...current, ...request }
      : current,
  )
  editingItem.value = null
}

onMounted(() => {
  void loadAnimeConfigurations()
  void loadFolderSeparator()
})
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="app-header__brand">
        <h1>AniVault</h1>
        <p>Anime Configuration Manager</p>
      </div>
      <button v-if="isAuthenticated" class="logout-button" type="button" @click="handleLogout">
        Logout
      </button>
    </header>

    <main v-if="!isAuthenticated" class="auth-page">
      <LoginPage @success="handleLoginSuccess" />
    </main>

    <section v-else class="content">
      <div v-if="loading" class="state-card">
        <p>Loading anime configurations...</p>
      </div>

      <div v-else-if="error" class="state-card state-card--error">
        <p>{{ error }}</p>
      </div>

      <AnimeConfigurationTable v-else :items="items" @edit="handleEdit" />
    </section>

    <UpdateAnimeConfigurationModal
      v-if="editingItem"
      :anime-configuration="editingItem"
      :folder-separator="folderSeparator"
      @save="handleUpdateConfiguration"
      @close="editingItem = null"
    />
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.25rem 2rem;
  background: rgba(19, 23, 34, 0.85);
  border-bottom: 1px solid var(--color-border);
  backdrop-filter: blur(8px);
}

.app-header__brand h1 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  background: linear-gradient(135deg, #a78bfa, #7c6cff);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.app-header__brand p {
  margin: 0.125rem 0 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.logout-button {
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.logout-button:hover {
  background: var(--color-surface-hover);
  border-color: var(--color-accent);
}

.auth-page {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
}

.content {
  flex: 1;
  width: 100%;
  padding: 2rem 1rem;
}

.state-card {
  padding: 2rem;
  text-align: center;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
}

.state-card--error {
  border-color: rgba(242, 109, 109, 0.5);
}

.state-card p {
  margin: 0;
  color: var(--color-text-muted);
}

.state-card--error p {
  color: var(--color-danger);
}
</style>
