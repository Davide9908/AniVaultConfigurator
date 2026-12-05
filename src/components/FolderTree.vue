<script lang="ts">
import { defineComponent, nextTick, type PropType } from 'vue'
import type { LibraryFolderDto } from '@/types/animeConfiguration'

export default defineComponent({
  name: 'FolderTree',
  props: {
    folders: {
      type: Array as () => LibraryFolderDto[],
      required: true,
    },
    path: {
      type: String,
      default: '',
    },
    selectedPath: {
      type: String as PropType<string | null>,
      default: null,
    },
    pendingPaths: {
      type: Array as () => string[],
      default: () => [],
    },
    folderSeparator: {
      type: String as PropType<string | null>,
      default: null,
    },
  },

  emits: ['select', 'create'],
  data() {
    return {
      collapsed: {} as Record<string, boolean>,
      creatingPath: null as string | null,
      newFolderName: '',
      newFolderInput: null as HTMLInputElement | null,
    }
  },
  methods: {
    fullPath(folder: LibraryFolderDto): string {
      const separator = this.folderSeparator ?? '\\'
      return this.path ? `${this.path}${separator}${folder.name}` : folder.name
    },
    isCollapsed(folder: LibraryFolderDto): boolean {
      return this.collapsed[this.fullPath(folder)] ?? true
    },
    isPending(folder: LibraryFolderDto): boolean {
      const full = this.fullPath(folder)
      return this.pendingPaths.some((path) => path === full)
    },
    toggle(folder: LibraryFolderDto): void {
      if (folder.subFolders.length === 0) {
        return
      }
      this.collapsed[this.fullPath(folder)] = !this.isCollapsed(folder)
    },
    folderIcon(folder: LibraryFolderDto): string {
      if (folder.subFolders.length === 0) {
        return '▸'
      }
      return this.isCollapsed(folder) ? '▸' : '▾'
    },
    handleSelect(path: string) {
      this.$emit('select', path)
    },
    startCreate(folder: LibraryFolderDto): void {
      const path = this.fullPath(folder)
      this.creatingPath = path
      this.collapsed[path] = false
      nextTick(() => {
        this.newFolderInput?.focus()
      })
    },
    cancelCreate(): void {
      this.creatingPath = null
      this.newFolderName = ''
    },
    submitCreate(): void {
      const name = this.newFolderName.trim()
      if (this.creatingPath && name !== '') {
        this.$emit('create', this.creatingPath, name)
      }
      this.cancelCreate()
    },
    emitSelect(folder: LibraryFolderDto) {
      this.$emit('select', this.fullPath(folder))
    },
    handleCreate(path: string, name: string) {
      this.$emit('create', path, name)
    },
  },
})
</script>

<template>
  <ul class="folder-tree">
    <li v-for="folder in folders" :key="folder.name">
      <div class="folder-tree__row">
        <button
          type="button"
          class="folder-tree__toggle"
          :aria-expanded="folder.subFolders.length > 0 && !isCollapsed(folder)"
          @click="toggle(folder)"
        >
          {{ folderIcon(folder) }}
        </button>
        <button
          type="button"
          class="folder-tree__item"
          :class="{
            'folder-tree__item--selected': fullPath(folder) === selectedPath,
            'folder-tree__item--pending': isPending(folder),
          }"
          @click="emitSelect(folder)"
        >
          {{ folder.name }}
        </button>
        <button
          type="button"
          class="folder-tree__create"
          aria-label="Create new folder"
          title="Create new folder"
          @click="startCreate(folder)"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
            />
            <path
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 13v5M9 15h6"
            />
          </svg>
        </button>
      </div>
      <div v-if="creatingPath === fullPath(folder)" class="folder-tree__new-folder">
        <div class="folder-tree__row">
          <span class="folder-tree__new-toggle" aria-hidden="true"></span>
          <input
            ref="newFolderInput"
            class="folder-tree__new-input"
            v-model="newFolderName"
            type="text"
            placeholder="New folder name"
            @keyup.enter="submitCreate"
            @keydown.escape="cancelCreate"
          />
        </div>
      </div>
      <FolderTree
        v-if="folder.subFolders.length > 0 && !isCollapsed(folder)"
        :folders="folder.subFolders"
        :path="fullPath(folder)"
        :selected-path="selectedPath"
        :pending-paths="pendingPaths"
        :folder-separator="folderSeparator"
        @select="handleSelect"
        @create="handleCreate"
      />
    </li>
  </ul>
</template>

<style scoped>
.folder-tree {
  margin: 0;
  padding: 0;
  list-style: none;
}

.folder-tree__row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.folder-tree__toggle {
  flex: 0 0 auto;
  width: 1.5rem;
  height: 1.5rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  line-height: 1;
  color: var(--color-text-muted);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
  cursor: pointer;
}

.folder-tree__toggle:hover {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.folder-tree__item {
  flex: 1 1 auto;
  display: block;
  width: auto;
  min-width: 0;
  padding: 0.5rem 0.75rem;
  font-size: 0.9375rem;
  text-align: left;
  color: var(--color-text);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  overflow-wrap: anywhere;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.folder-tree__item:hover {
  background: var(--color-surface-hover);
}

.folder-tree__item--selected {
  background: rgba(124, 108, 255, 0.16);
  border-color: var(--color-accent);
  color: var(--color-text);
}

.folder-tree .folder-tree {
  margin-left: 1rem;
  padding-left: 0.75rem;
  border-left: 1px solid var(--color-border);
}

.folder-tree__new-folder {
  margin-left: 1.75rem;
}

.folder-tree__new-toggle {
  flex: 0 0 auto;
  width: 1.5rem;
}

.folder-tree__new-input {
  flex: 1 1 auto;
  display: block;
  width: auto;
  min-width: 0;
  padding: 0.5rem 0.75rem;
  font-size: 0.9375rem;
  text-align: left;
  color: var(--color-text);
  background: transparent;
  border: 1px solid var(--color-accent);
  border-radius: 8px;
  outline: none;
}

.folder-tree__new-input:focus {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px rgba(124, 108, 255, 0.18);
}

.folder-tree__create {
  flex: 0 0 auto;
  width: 2.25rem;
  height: 2.25rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--color-accent);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
  cursor: pointer;
}

.folder-tree__create:hover {
  background: rgba(124, 108, 255, 0.16);
  border-color: var(--color-accent);
}

.folder-tree__item--pending {
  background: rgba(124, 108, 255, 0.28);
  border-color: var(--color-accent);
  color: var(--color-text);
}
</style>
