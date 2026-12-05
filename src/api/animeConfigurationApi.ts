import type {
  AnimeConfiguration,
  LibraryFolderDto,
  UpdateAnimeConfigurationRequest,
  UpdateAnimeFolderRequest,
} from '@/types/animeConfiguration'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

interface FolderSeparatorCacheEntry {
  token: string
  separator: string
}

let folderSeparatorCache: FolderSeparatorCacheEntry | null = null

export async function fetchFolderSeparator(token: string): Promise<string> {
  if (folderSeparatorCache?.token === token) {
    return folderSeparatorCache.separator
  }

  const response = await fetch(`${BASE_URL}/configuration/getFolderSeparator`, {
    headers: {
      Accept: 'text/plain',
      Authorization: `Bearer ${token}`,
    },
  })

  if (response.status === 401) {
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch folder separator: ${response.status} ${response.statusText}`)
  }

  const raw = await response.text()
  let separator = raw
  try {
    const parsed: unknown = JSON.parse(raw)
    separator = typeof parsed === 'string' ? parsed : String(parsed)
  } catch {
    // The separator may be returned as plain text; fall back to the raw value.
  }
  const value = separator.trim()
  folderSeparatorCache = { token, separator: value }
  return value
}

export async function login(username: string, password: string): Promise<string> {
  const response = await fetch(
    `${BASE_URL}/login?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
    {
      method: 'POST',
      headers: { Accept: 'text/plain' },
    },
  )

  if (!response.ok) {
    throw new Error(`Login failed: ${response.status} ${response.statusText}`)
  }

  const raw = await response.text()
  try {
    const parsed: unknown = JSON.parse(raw)
    return typeof parsed === 'string' ? parsed : String(parsed)
  } catch {
    return raw
  }
}

export async function fetchAnimeConfigurations(token: string): Promise<AnimeConfiguration[]> {
  const response = await fetch(`${BASE_URL}/configuration/getAnimeConfiguration`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  if (response.status === 401) {
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    throw new Error(
      `Failed to fetch anime configuration: ${response.status} ${response.statusText}`,
    )
  }

  const data = (await response.json()) as AnimeConfiguration[]
  return data
}

const FOLDERS_CACHE_TTL_MS = 5 * 60 * 1000

interface FoldersCacheEntry {
  token: string
  data: LibraryFolderDto
  timestamp: number
}

let foldersCache: FoldersCacheEntry | null = null

export async function fetchLibraryFolders(token: string, force = false): Promise<LibraryFolderDto> {
  const now = Date.now()
  if (
    !force &&
    foldersCache &&
    foldersCache.token === token &&
    now - foldersCache.timestamp < FOLDERS_CACHE_TTL_MS
  ) {
    return foldersCache.data
  }

  const response = await fetch(`${BASE_URL}/configuration/getLibraryFolders`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })

  if (response.status === 401) {
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch library folders: ${response.status} ${response.statusText}`)
  }

  const data = (await response.json()) as LibraryFolderDto | null
  foldersCache = { token, data: data ?? { name: '', subFolders: [] }, timestamp: Date.now() }
  return foldersCache.data
}

export async function createLibraryFolder(
  token: string,
  folder: LibraryFolderDto,
): Promise<LibraryFolderDto> {
  const response = await fetch(`${BASE_URL}/configuration/createLibraryFolder`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(folder),
  })

  if (response.status === 401) {
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    throw new Error(`Failed to create library folder: ${response.status} ${response.statusText}`)
  }

  const data = (await response.json()) as LibraryFolderDto
  return data
}

export async function updateAnimeFolder(
  token: string,
  animeConfigurationId: number,
  relativePath: string | null,
): Promise<void> {
  const response = await fetch(`${BASE_URL}/configuration/updateAnimeFolder`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      animeConfigurationId,
      relativePath,
    } satisfies UpdateAnimeFolderRequest),
  })

  if (response.status === 401) {
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    throw new Error(`Failed to update anime folder: ${response.status} ${response.statusText}`)
  }
}

export async function updateAnimeConfiguration(
  token: string,
  request: UpdateAnimeConfigurationRequest,
): Promise<void> {
  const response = await fetch(`${BASE_URL}/configuration/updateAnimeConfiguration`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(request),
  })

  if (response.status === 401) {
    throw new Error('Unauthorized')
  }

  if (!response.ok) {
    throw new Error(
      `Failed to update anime configuration: ${response.status} ${response.statusText}`,
    )
  }
}
