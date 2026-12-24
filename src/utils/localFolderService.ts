import type { SavedProject } from '../types/studio';

export interface LocalFolderFile {
  name: string;
  relativePath: string;
  kind: 'image' | 'doc' | 'design' | 'other';
  size: number;
  previewUrl?: string;
}

export interface AttachedFolderSession {
  folderName: string;
  mode: 'fs-access' | 'readonly-picker';
  handle?: FileSystemDirectoryHandle;
  files: LocalFolderFile[];
  loadedState?: Partial<SavedProject>;
}

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
  }) => Promise<FileSystemDirectoryHandle>;
}

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif']);
const DOC_EXTS = new Set(['md', 'json', 'txt', 'css', 'html']);
const DESIGN_EXTS = new Set(['psd', 'ai', 'eps', 'fig', 'pdf', 'indd']);

function classifyFile(filename: string): LocalFolderFile['kind'] {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  if (IMAGE_EXTS.has(ext)) return 'image';
  if (DOC_EXTS.has(ext)) return 'doc';
  if (DESIGN_EXTS.has(ext)) return 'design';
  return 'other';
}

export function supportsFileSystemAccess(): boolean {
  return typeof window !== 'undefined' && typeof (window as DirectoryPickerWindow).showDirectoryPicker === 'function';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function scanDirectoryHandle(
  dirHandle: FileSystemDirectoryHandle,
  prefix = '',
  depth = 0,
  results: LocalFolderFile[] = [],
  stateHolder: { loadedState?: Partial<SavedProject> } = {}
): Promise<void> {
  if (depth > 2 || results.length >= 60) return;

  // Iterate entries via async iterator supported in Chromium File System Access API
  const iterable = dirHandle as unknown as AsyncIterable<[string, FileSystemHandle]>;
  for await (const [entryName, handle] of iterable) {
    if (entryName.startsWith('.') || entryName === 'node_modules' || entryName === 'dist') {
      continue;
    }
    const relPath = prefix ? `${prefix}/${entryName}` : entryName;
    if (handle.kind === 'directory') {
      await scanDirectoryHandle(
        handle as FileSystemDirectoryHandle,
        relPath,
        depth + 1,
        results,
        stateHolder
      );
    } else if (handle.kind === 'file') {
      const fileHandle = handle as FileSystemFileHandle;
      const file = await fileHandle.getFile();
      const kind = classifyFile(entryName);

      if (entryName === 'studio-state.json' && !stateHolder.loadedState) {
        try {
          const text = await file.text();
          stateHolder.loadedState = JSON.parse(text) as Partial<SavedProject>;
        } catch {
          // ignore malformed state file
        }
      }

      let previewUrl: string | undefined;
      if (kind === 'image' && file.size <= 6 * 1024 * 1024) {
        try {
          previewUrl = await readFileAsDataUrl(file);
        } catch {
          // ignore unreadable image
        }
      }

      results.push({
        name: entryName,
        relativePath: relPath,
        kind,
        size: file.size,
        previewUrl,
      });

      if (results.length >= 60) break;
    }
  }
}

export async function pickLocalFolder(): Promise<AttachedFolderSession> {
  const picker = (window as DirectoryPickerWindow).showDirectoryPicker;
  if (!picker) {
    throw new Error('Trình duyệt hiện tại chưa hỗ trợ File System Access API.');
  }
  const handle = await picker({ id: 'art-director-studio', mode: 'readwrite' });
  const files: LocalFolderFile[] = [];
  const stateHolder: { loadedState?: Partial<SavedProject> } = {};
  await scanDirectoryHandle(handle, '', 0, files, stateHolder);
  files.sort((a, b) => a.relativePath.localeCompare(b.relativePath));

  return {
    folderName: handle.name,
    mode: 'fs-access',
    handle,
    files,
    loadedState: stateHolder.loadedState,
  };
}

export async function parseFallbackFileList(fileList: FileList): Promise<AttachedFolderSession> {
  const arr = Array.from(fileList).slice(0, 60);
  const firstRel = (arr[0] as File & { webkitRelativePath?: string })?.webkitRelativePath ?? '';
  const folderName = firstRel.includes('/') ? firstRel.split('/')[0] : 'Thư mục dự án';

  const files: LocalFolderFile[] = [];
  let loadedState: Partial<SavedProject> | undefined;

  for (const file of arr) {
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    if (rel.includes('/node_modules/') || rel.includes('/.git/')) continue;
    const kind = classifyFile(file.name);

    if (file.name === 'studio-state.json' && !loadedState) {
      try {
        loadedState = JSON.parse(await file.text()) as Partial<SavedProject>;
      } catch {
        // ignore invalid json
      }
    }

    let previewUrl: string | undefined;
    if (kind === 'image' && file.size <= 6 * 1024 * 1024) {
      try {
        previewUrl = await readFileAsDataUrl(file);
      } catch {
        // ignore
      }
    }

    files.push({
      name: file.name,
      relativePath: rel,
      kind,
      size: file.size,
      previewUrl,
    });
  }

  return {
    folderName,
    mode: 'readonly-picker',
    files,
    loadedState,
  };
}

export async function rescanAttachedFolder(
  handle: FileSystemDirectoryHandle
): Promise<{ files: LocalFolderFile[]; loadedState?: Partial<SavedProject> }> {
  const files: LocalFolderFile[] = [];
  const stateHolder: { loadedState?: Partial<SavedProject> } = {};
  await scanDirectoryHandle(handle, '', 0, files, stateHolder);
  files.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
  return { files, loadedState: stateHolder.loadedState };
}

export async function writeTextFileToFolder(
  dirHandle: FileSystemDirectoryHandle,
  filename: string,
  content: string
): Promise<void> {
  const fileHandle = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
