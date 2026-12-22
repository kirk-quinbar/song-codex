export interface ReleaseVersionEntry {
  version: string;
  message: string;
  releasedAt: string;
}

export interface ReleaseVersionsManifest {
  currentVersion: string;
  versions: ReleaseVersionEntry[];
}
