<script setup lang="ts">
import { computed, ref } from 'vue'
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

const rowKey = (item: AnimeConfiguration): string | number =>
  item.animeConfigurationId ?? item.animeName

const expandedRows = ref(new Set<string | number>())

const isExpanded = (item: AnimeConfiguration): boolean => expandedRows.value.has(rowKey(item))

const toggleExpanded = (item: AnimeConfiguration): void => {
  const key = rowKey(item)
  if (expandedRows.value.has(key)) {
    expandedRows.value.delete(key)
  } else {
    expandedRows.value.add(key)
  }
}

const onRowKeydown = (event: KeyboardEvent, item: AnimeConfiguration): void => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    toggleExpanded(item)
  }
}

const columns = computed(() => [
  { key: 'expand', label: '' },
  { key: 'animeConfigurationId', label: 'ID' },
  { key: 'animeName', label: 'Anime Name' },
  { key: 'animeFolderRelativePath', label: 'Anime Folder Relative Path' },
  { key: 'autoDownloadEnabled', label: 'Auto Download' },
  { key: 'creationDateTime', label: 'Creation Date' },
  { key: 'actions', label: '' },
])

const details = computed(() => [
  { key: 'myAnimeListId', label: 'MyAnimeList ID' },
  { key: 'fileNameTemplate', label: 'File Name Template' },
  { key: 'seasonNumber', label: 'Season Number' },
  { key: 'episodesNumberOffset', label: 'Episodes Number Offset' },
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
          <template v-for="item in props.items" :key="rowKey(item)">
            <tr
              class="summary-row"
              :class="{ 'summary-row--expanded': isExpanded(item) }"
              tabindex="0"
              :aria-expanded="isExpanded(item)"
              @click="toggleExpanded(item)"
              @keydown="onRowKeydown($event, item)"
            >
              <td class="expand-cell">
                <svg
                  class="expand-icon"
                  :class="{ 'expand-icon--open': isExpanded(item) }"
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  aria-hidden="true"
                >
                  <path
                    fill="none"
                    stroke="currentColor"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 18l6-6-6-6"
                  />
                </svg>
              </td>
              <td>{{ formatValue(item.animeConfigurationId) }}</td>
              <td>{{ item.animeName }}</td>
              <td>{{ formatValue(item.animeFolderRelativePath) }}</td>
              <td>
                <span
                  class="badge"
                  :class="item.autoDownloadEnabled ? 'badge--success' : 'badge--muted'"
                >
                  {{ item.autoDownloadEnabled ? 'Yes' : 'No' }}
                </span>
              </td>
              <td>{{ formatDateTime(item.creationDateTime) }}</td>
              <td>
                <button
                  class="edit-button"
                  type="button"
                  aria-label="Edit"
                  title="Edit"
                  @click.stop="emit('edit', item)"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path
                      fill="none"
                      stroke="currentColor"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"
                    />
                  </svg>
                </button>
              </td>
            </tr>
            <tr v-if="isExpanded(item)" class="details-row">
              <td :colspan="columns.length">
                <div class="details-grid">
                  <div v-for="detail in details" :key="detail.key" class="detail-item">
                    <span class="detail-label">{{ detail.label }}</span>
                    <span class="detail-value">
                      {{ formatValue(item[detail.key as keyof AnimeConfiguration]) }}
                    </span>
                  </div>
                </div>
              </td>
            </tr>
          </template>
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

th:first-child,
td:first-child {
  white-space: nowrap;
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

.summary-row {
  cursor: pointer;
  user-select: none;
  transition: background-color 0.15s ease;
}

.summary-row:hover {
  background: rgba(124, 108, 255, 0.08);
}

.summary-row--expanded {
  background: rgba(124, 108, 255, 0.06);
}

.summary-row:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
}

.expand-cell {
  width: 2.5rem;
  text-align: center;
}

.expand-icon {
  color: var(--color-text-muted);
  transition: transform 0.2s ease;
}

.expand-icon--open {
  transform: rotate(90deg);
}

.details-row > td {
  padding: 1rem 1.5rem 1.25rem;
  background: rgba(124, 108, 255, 0.04);
  border-bottom: 1px solid var(--color-border);
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem 2rem;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.detail-label {
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-muted);
}

.detail-value {
  font-size: 0.9rem;
  color: var(--color-text);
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
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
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
