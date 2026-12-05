export interface LibraryFolderDto {
  name: string
  subFolders: LibraryFolderDto[]
}

export interface AnimeConfiguration {
  animeConfigurationId?: number | string | null
  animeName: string
  myAnimeListId?: number | string | null
  fileNameTemplate?: string | null
  animeFolderRelativePath?: string | null
  seasonNumber?: number | string | null
  autoDownloadEnabled: boolean
  episodesNumberOffset?: number | string | null
  creationDateTime: string
}

export interface UpdateAnimeFolderRequest {
  animeConfigurationId: number | string
  relativePath: string | null
}

export interface UpdateAnimeConfigurationRequest {
  animeConfigurationId: number | string
  animeName: string
  myAnimeListId?: number | string | null
  fileNameTemplate?: string | null
  animeFolderRelativePath?: string | null
  seasonNumber?: number | string | null
  autoDownloadEnabled: boolean
  episodesNumberOffset?: number | string | null
}

export type AnimeConfigurationResponse = AnimeConfiguration[]
