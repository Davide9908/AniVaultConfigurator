<script setup lang="ts">
import { computed } from 'vue'
import type { AnimeConfiguration } from '@/types/animeConfiguration'

const props = defineProps<{
  items: AnimeConfiguration[]
}>()

const emit = defineEmits<{
  edit: [item: AnimeConfiguration]
}>()

const formatValue = (value: unknown): string => {
  if (value === null || value === undefined) {
    return '—'
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }
  if (typeof value === 'number' || typeof value === 'string') {
    return String(value)
  }
  return '—'
}

const formatDateTime = (value: string): string => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString()
}

const columns = computed(() => [
  { key: 'animeConfigurationId', label: 'ID' },
  { key: 'animeName', label: 'Anime Name' },
  { key: 'myAnimeListId', label: 'MyAnimeList ID' },
  { key: 'fileNameTemplate', label: 'File Name Template' },
  { key: 'animeFolderRelativePath', label: 'Anime Folder Relative Path' },
  { key: 'seasonNumber', label: 'Season Number' },
  { key: 'autoDownloadEnabled', label: 'Auto Download Enabled' },
  { key: 'episodesNumberOffset', label: 'Episodes Number Offset' },
  { key: 'creationDateTime', label: 'Creation Date' },
  { key: 'actions', label: '' },
])
</script>

<template>
  <div class="table-card">
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th v-for="column in columns" :key="column.key">{{ column.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in props.items" :key="item.animeConfigurationId ?? item.animeName">
            <td>{{ formatValue(item.animeConfigurationId) }}</td>
            <td>{{ item.animeName }}</td>
            <td>{{ formatValue(item.myAnimeListId) }}</td>
            <td>{{ formatValue(item.fileNameTemplate) }}</td>
            <td>{{ formatValue(item.animeFolderRelativePath) }}</td>
            <td>{{ formatValue(item.seasonNumber) }}</td>
            <td>
              <span
                class="badge"
                :class="item.autoDownloadEnabled ? 'badge--success' : 'badge--muted'"
              >
                {{ item.autoDownloadEnabled ? 'Yes' : 'No' }}
              </span>
            </td>
            <td>{{ formatValue(item.episodesNumberOffset) }}</td>
            <td>{{ formatDateTime(item.creationDateTime) }}</td>
            <td>
              <button class="edit-button" type="button" @click="emit('edit', item)">Edit</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.table-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
}

.table-wrapper {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 0.75rem 1rem;
  text-align: left;
  border-bottom: 1px solid var(--color-border);
  vertical-align: top;
  overflow-wrap: anywhere;
}

th:first-child {
  border-top-left-radius: var(--radius);
}

th:last-child {
  border-top-right-radius: var(--radius);
}

th {
  position: sticky;
  top: 0;
  background: var(--color-surface-hover);
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-muted);
}

tbody tr {
  transition: background-color 0.15s ease;
}

tbody tr:hover {
  background: rgba(124, 108, 255, 0.08);
}

tbody tr:last-child td {
  border-bottom: none;
}

.badge {
  display: inline-block;
  padding: 0.125rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  border-radius: 999px;
}

.badge--success {
  color: var(--color-success);
  background: rgba(61, 220, 151, 0.12);
}

.badge--muted {
  color: var(--color-text-muted);
  background: rgba(139, 147, 167, 0.12);
}

.edit-button {
  padding: 0.375rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-text);
  background: var(--color-surface-hover);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.edit-button:hover {
  background: var(--color-surface);
  border-color: var(--color-accent);
}
</style>
