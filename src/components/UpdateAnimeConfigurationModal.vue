<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import FolderTree from './FolderTree.vue'
import {
  createLibraryFolder,
  fetchLibraryFolders,
  updateAnimeConfiguration,
} from '@/api/animeConfigurationApi'
import { useAuthStore } from '@/stores/auth'
import type {
  AnimeConfiguration,
  LibraryFolderDto,
  UpdateAnimeConfigurationRequest,
} from '@/types/animeConfiguration'

const props = defineProps<{
  animeConfiguration: AnimeConfiguration
  folderSeparator?: string | null
}>()

const emit = defineEmits<{
  (e: 'save', request: UpdateAnimeConfigurationRequest): void
  (e: 'close'): void
}>()

const authStore = useAuthStore()
const folders = ref<LibraryFolderDto[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const saving = ref(false)
const pendingCreations = ref<LibraryFolderDto[]>([])
const creatingFolders = ref(false)
const pendingPaths = ref<string[]>([])
const insertedFolders = ref<{ node: LibraryFolderDto; parentPath: string | null }[]>([])
const pendingFolderNodesMap = ref<Map<string, LibraryFolderDto>>(new Map())

const animeName = ref(props.animeConfiguration.animeName ?? '')
const myAnimeListId = ref(
  props.animeConfiguration.myAnimeListId !== null &&
    props.animeConfiguration.myAnimeListId !== undefined
    ? String(props.animeConfiguration.myAnimeListId)
    : '',
)
const fileNameTemplate = ref(props.animeConfiguration.fileNameTemplate ?? '')
const seasonNumber = ref(
  props.animeConfiguration.seasonNumber !== null &&
    props.animeConfiguration.seasonNumber !== undefined
    ? String(props.animeConfiguration.seasonNumber)
    : '',
)
const autoDownloadEnabled = ref(props.animeConfiguration.autoDownloadEnabled ?? false)
const episodesNumberOffset = ref(
  props.animeConfiguration.episodesNumberOffset !== null &&
    props.animeConfiguration.episodesNumberOffset !== undefined
    ? String(props.animeConfiguration.episodesNumberOffset)
    : '',
)
const selectedPath = ref<string | null>(props.animeConfiguration.animeFolderRelativePath ?? null)

const canSave = computed(() => animeName.value.trim().length > 0)

function close() {
  emit('close')
}

function onSelect(path: string) {
  selectedPath.value = path
}

function onCreate(path: string, name: string) {
  selectedPath.value = path
  addPendingFolder(path, name)
}

function fullPath(name: string, parent: string | null): string {
  const separator = props.folderSeparator ?? '\\'
  return parent ? `${parent}${separator}${name}` : name
}

function findFolder(nodes: LibraryFolderDto[], path: string): LibraryFolderDto | null {
  const segments = path.split(props.folderSeparator ?? '\\').filter((segment) => segment !== '')
  let node: LibraryFolderDto | undefined = nodes[0]
  for (const segment of segments) {
    if (!node) {
      return null
    }
    const next =
      node.name === segment ? node : node.subFolders.find((folder) => folder.name === segment)
    if (!next) {
      return null
    }
    node = next
  }
  return node ?? null
}

function folderExists(name: string, parent: string | null): boolean {
  if (parent === null) {
    return folders.value.some((folder) => folder.name === name)
  }
  const parentNode = findFolder(folders.value, parent)
  return parentNode !== null && parentNode.subFolders.some((folder) => folder.name === name)
}

function addPendingFolder(parentPath: string | null, name: string) {
  const folderName = name.trim()
  if (folderName === '' || creatingFolders.value) {
    return
  }

  const newPath = fullPath(folderName, parentPath)
  if (pendingPaths.value.includes(newPath)) {
    selectedPath.value = newPath
    return
  }

  if (folderExists(folderName, parentPath)) {
    selectedPath.value = newPath
    return
  }

  pendingPaths.value.push(newPath)

  if (parentPath) {
    const parentNode = findFolder(folders.value, parentPath)
    //const foldersNames = parentPath.split(props.folderSeparator ?? "")
    const parentPendingNode = pendingFolderNodesMap.value.get(parentPath)

    //const pendingIndex = pendingCreations.value.findIndex((item) => item.name === parentPath)
    //const existingPending = pendingIndex >= 0 ? pendingCreations.value[pendingIndex] : undefined
    if (parentNode) {
      const createdNode: LibraryFolderDto = { name: folderName, subFolders: [] }
      parentNode.subFolders.push(createdNode)
      insertedFolders.value.push({ node: createdNode, parentPath })
    }
    if (parentPendingNode) {
      parentPendingNode.subFolders.push({ name: folderName, subFolders: [] })
    } else {
      const foldersNames = parentPath.split(props.folderSeparator ?? "")
      let newPending: LibraryFolderDto | undefined
      let lastNewPending: LibraryFolderDto | undefined
      var reconstructedPath: string = foldersNames[0] ?? ""
      for (const fold of foldersNames) {
        if(fold != foldersNames[0]){
          reconstructedPath = reconstructedPath + props.folderSeparator + fold
        }
        const parentPendingNode = pendingFolderNodesMap.value.get(reconstructedPath)
        if(parentPendingNode){
          lastNewPending = parentPendingNode
        } else if (fold == foldersNames[0]) {
          newPending = {
            name: fold,
            subFolders: []
          }
          lastNewPending = newPending
          reconstructedPath = fold
          pendingFolderNodesMap.value.set(reconstructedPath, newPending)
        } else {
          var temp: LibraryFolderDto
          temp = {
            name: fold,
            subFolders: []
          }
          //lastNewPending should not be undefined at this point, if it is, there is a big problem
          lastNewPending?.subFolders.push(temp)
          lastNewPending = temp
          pendingFolderNodesMap.value.set(reconstructedPath, temp)
          
        }
      };
      
      lastNewPending?.subFolders.push({
        name: folderName,
        subFolders: []
      })
      if(newPending){
        pendingCreations.value.push(newPending)
      }
    }
  } else {
    const createdNode: LibraryFolderDto = { name: folderName, subFolders: [] }
    folders.value.push(createdNode)
    insertedFolders.value.push({ node: createdNode, parentPath })
    pendingCreations.value.push({ name: folderName, subFolders: [] })
  }
}

function removeInsertedFolders() {
  for (const entry of [...insertedFolders.value]) {
    const { node, parentPath } = entry
    if (parentPath === null) {
      const index = folders.value.findIndex((folder) => folder.name === node.name)
      if (index >= 0) {
        folders.value.splice(index, 1)
      }
    } else {
      const parentNode = findFolder(folders.value, parentPath)
      const index = parentNode?.subFolders.findIndex((folder) => folder === node) ?? -1
      if (parentNode && index >= 0) {
        parentNode.subFolders.splice(index, 1)
      }
    }
  }
  insertedFolders.value = []
  pendingPaths.value = []
}

async function applyPendingCreations() {
  if (pendingCreations.value.length === 0 || creatingFolders.value) {
    return
  }

  const token = authStore.token
  if (!token) {
    error.value = 'You are not authenticated'
    return
  }

  creatingFolders.value = true
  error.value = null

  try {
    for (const folder of pendingCreations.value) {
      await createLibraryFolder(token, folder)
    }
    pendingCreations.value = []
    pendingFolderNodesMap.value.clear()
    removeInsertedFolders()

    await loadFolders(true)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unable to create library folder'
  } finally {
    creatingFolders.value = false
  }
}

function cancelPendingCreations() {
  pendingCreations.value = []
  pendingFolderNodesMap.value.clear()
  removeInsertedFolders()
}

function onMyAnimeListIdInput(event: Event) {
  const target = event.target as HTMLInputElement
  myAnimeListId.value = target.value.replace(/[^0-9]/g, '')
}

function onSeasonNumberInput(event: Event) {
  const target = event.target as HTMLInputElement
  seasonNumber.value = target.value.replace(/[^0-9]/g, '')
}

function onEpisodesNumberOffsetInput(event: Event) {
  const target = event.target as HTMLInputElement
  episodesNumberOffset.value = target.value.replace(/[^0-9]/g, '')
}

function toNullableNumber(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isNaN(parsed) ? null : parsed
}

function buildRequest(): UpdateAnimeConfigurationRequest {
  const animeConfigurationId = props.animeConfiguration.animeConfigurationId
  if (animeConfigurationId === null || animeConfigurationId === undefined) {
    throw new Error('Anime configuration id is required')
  }

  return {
    animeConfigurationId,
    animeName: animeName.value,
    myAnimeListId: toNullableNumber(myAnimeListId.value),
    fileNameTemplate: fileNameTemplate.value === '' ? null : fileNameTemplate.value,
    animeFolderRelativePath: selectedPath.value,
    seasonNumber: toNullableNumber(seasonNumber.value),
    autoDownloadEnabled: autoDownloadEnabled.value,
    episodesNumberOffset: toNullableNumber(episodesNumberOffset.value),
  }
}

async function loadFolders(force = false) {
  const token = authStore.token
  if (!token) {
    error.value = 'You are not authenticated'
    return
  }

  loading.value = true
  error.value = null

  try {
    folders.value = [await fetchLibraryFolders(token, force)]
    selectedPath.value = props.animeConfiguration.animeFolderRelativePath ?? null
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unable to load the library folders'
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  const token = authStore.token
  if (!token) {
    error.value = 'You are not authenticated'
    return
  }

  saving.value = true
  error.value = null

  try {
    const request = buildRequest()
    await updateAnimeConfiguration(token, request)
    emit('save', request)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unable to update the anime configuration'
  } finally {
    saving.value = false
  }
}

async function handleRemovePath() {
  const token = authStore.token
  if (!token) {
    error.value = 'You are not authenticated'
    return
  }

  saving.value = true
  error.value = null

  try {
    const request = buildRequest()
    request.animeFolderRelativePath = null
    await updateAnimeConfiguration(token, request)
    emit('save', request)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Unable to update the anime configuration'
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void loadFolders()
})
</script>

<template>
  <div
    v-if="
      animeConfiguration.animeConfigurationId !== null &&
      animeConfiguration.animeConfigurationId !== undefined
    "
    class="modal-overlay"
  >
    <div class="modal" role="dialog" aria-modal="true">
      <header class="modal__header">
        <div>
          <h2 class="modal__title">Update Anime Configuration</h2>
          <p class="modal__subtitle">Modify the anime configuration</p>
        </div>
        <button class="modal__close" type="button" aria-label="Close" @click="close">
          &times;
        </button>
      </header>

      <div class="modal__body">
        <div v-if="loading" class="state-card">
          <p>Loading library folders...</p>
        </div>

        <div v-else-if="error" class="state-card state-card--error">
          <p>{{ error }}</p>
        </div>

        <template v-else>
          <div class="form">
            <label class="field">
              <span class="field__label">Anime Name</span>
              <input
                class="field__input"
                v-model="animeName"
                type="text"
                placeholder="Anime Name"
              />
            </label>
            <label class="field">
              <span class="field__label">My AnimeList ID</span>
              <input
                class="field__input"
                :value="myAnimeListId"
                type="text"
                inputmode="numeric"
                placeholder="My AnimeList ID"
                @input="onMyAnimeListIdInput"
              />
            </label>
            <label class="field">
              <span class="field__label">File Name Template</span>
              <input
                class="field__input"
                v-model="fileNameTemplate"
                type="text"
                placeholder="File Name Template"
              />
            </label>
            <div class="field">
              <span class="field__label">Anime Folder Relative Path</span>
              <p v-if="selectedPath" class="modal__selected">Selected: {{ selectedPath }}</p>
              <FolderTree
                v-if="folders.length > 0"
                :folders="folders"
                :selected-path="selectedPath"
                :pending-paths="pendingPaths"
                :folder-separator="folderSeparator"
                @select="onSelect"
                @create="onCreate"
              />
              <p v-else class="modal__empty">No library folders are available</p>

              <!--<div class="field">
                <span class="field__label">New Folder</span>
                <div class="folder-create__row">
                  <input
                    ref="newFolderNameInput"
                    class="field__input"
                    v-model="newFolderName"
                    type="text"
                    placeholder="New folder name"
                    :disabled="creatingFolders"
                    @keyup.enter="addPendingFolder()"
                  />
                  <button
                    class="folder-create__add"
                    type="button"
                    :disabled="creatingFolders || newFolderName.trim() === ''"
                    @click="addPendingFolder()"
                  >
                    Add
                  </button>
                </div>
              </div>-->

              <ul v-if="pendingCreations.length > 0" class="pending-list">
                <li v-for="(folder, index) in pendingCreations" :key="`${folder.name}-${index}`">
                  <span v-if="folder.subFolders.length > 0">
                    {{ folder.name }}{{folderSeparator}}{{ folder.subFolders.map((sub) => sub.name).join(', ') }}
                  </span>
                  <span v-else>{{ folder.name }}</span>
                </li>
              </ul>

              <div class="folder-create__actions">
                <button
                  class="folder-create__apply"
                  type="button"
                  :disabled="pendingCreations.length === 0 || creatingFolders"
                  @click="applyPendingCreations"
                >
                  {{ creatingFolders ? 'Creating...' : 'Apply' }}
                </button>
                <button
                  class="folder-create__cancel"
                  type="button"
                  :disabled="pendingCreations.length === 0"
                  @click="cancelPendingCreations"
                >
                  Cancel
                </button>
              </div>

              <button
                class="path-remove-button"
                type="button"
                :disabled="saving"
                @click="handleRemovePath"
              >
                Remove Path
              </button>
            </div>
            <label class="field">
              <span class="field__label">Season Number</span>
              <input
                class="field__input"
                :value="seasonNumber"
                type="text"
                inputmode="numeric"
                placeholder="Season Number"
                @input="onSeasonNumberInput"
              />
            </label>
            <div class="field field--row">
              <span class="field__label">Auto Download Enabled</span>
              <input v-model="autoDownloadEnabled" type="checkbox" class="field__checkbox" />
            </div>
            <label class="field">
              <span class="field__label">Episodes Number Offset</span>
              <input
                class="field__input"
                :value="episodesNumberOffset"
                type="text"
                inputmode="numeric"
                placeholder="Episodes Number Offset"
                @input="onEpisodesNumberOffsetInput"
              />
            </label>
          </div>
        </template>
      </div>

      <footer class="modal__footer">
        <button class="modal__cancel" type="button" @click="close">Cancel</button>
        <button
          class="modal__save"
          type="button"
          :disabled="!canSave || saving"
          @click="handleSave"
        >
          {{ saving ? 'Saving...' : 'Save' }}
        </button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(5, 8, 14, 0.7);
  backdrop-filter: blur(4px);
}

.modal {
  display: flex;
  flex-direction: column;
  width: fit-content;
  min-width: min(20rem, 100%);
  max-width: calc(100vw - 2rem);
  max-height: min(40rem, 90vh);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
}

.modal__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.25rem 1.5rem 1rem;
}

.modal__title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
}

.modal__subtitle {
  margin: 0.25rem 0 0;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.modal__close {
  padding: 0.25rem 0.5rem;
  font-size: 1.25rem;
  line-height: 1;
  color: var(--color-text-muted);
  background: transparent;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
}

.modal__close:hover {
  color: var(--color-text);
  background: var(--color-surface-hover);
}

.modal__selected {
  margin: 0 0 0.5rem;
  font-size: 0.875rem;
  color: var(--color-text-muted);
}

.modal__body {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem 1.5rem 1rem;
}

.modal__empty {
  margin: 1rem 0;
  font-size: 0.9375rem;
  color: var(--color-text-muted);
  text-align: center;
}

.modal__footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem 1.25rem;
}

.modal__cancel,
.modal__save {
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
}

.modal__cancel {
  color: var(--color-text);
  background: var(--color-surface-hover);
  border: 1px solid var(--color-border);
}

.modal__save {
  color: #fff;
  background: linear-gradient(135deg, var(--color-accent), var(--color-accent-hover));
  border: none;
}

.modal__save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.modal__remove {
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 8px;
  color: var(--color-danger);
  background: transparent;
  border: 1px solid var(--color-border);
  cursor: pointer;
}

.modal__remove:hover:not(:disabled) {
  background: rgba(242, 109, 109, 0.12);
  border-color: var(--color-danger);
}

.modal__remove:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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

.form {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.field--row {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.field__label {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.field__input {
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  color: var(--color-text);
  background: var(--color-surface-hover);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  outline: none;
}

.field__input:focus {
  border-color: var(--color-accent);
}

.field__checkbox {
  width: 1rem;
  height: 1rem;
  accent-color: var(--color-accent);
}

.path-remove-button {
  margin-top: 0.5rem;
  padding: 0.375rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-danger);
  background: transparent;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
}

.path-remove-button:hover:not(:disabled) {
  background: rgba(242, 109, 109, 0.12);
  border-color: var(--color-danger);
}

.path-remove-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.folder-create__row {
  display: flex;
  gap: 0.5rem;
}

.folder-create__add {
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text);
  background: var(--color-surface-hover);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
}

.folder-create__add:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.pending-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.pending-list li {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
}

.folder-create__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.folder-create__apply,
.folder-create__cancel {
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
}

.folder-create__apply {
  color: #fff;
  background: linear-gradient(135deg, var(--color-accent), var(--color-accent-hover));
  border: none;
}

.folder-create__apply:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.folder-create__cancel {
  color: var(--color-text);
  background: var(--color-surface-hover);
  border: 1px solid var(--color-border);
}
</style>
