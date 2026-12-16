import { useMemo, useState, type KeyboardEvent } from 'react';
import {
  Check,
  FolderPlus,
  PanelLeftClose,
  PanelLeftOpen,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { SidebarCharacterRow, SidebarFolder } from '@/features/sidebar/SidebarFolder';
import { useCharacterStore } from '@/store/useCharacterStore';
import { useUiStore } from '@/store/useUiStore';
import type { Character } from '@/types';
import { createBlankCharacter } from '@/utils/characterFactory';
import '@/features/sidebar/sidebar.css';

export function CharacterSidebar() {
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);

  const characters = useCharacterStore((s) => s.characters);
  const activeCharacterId = useCharacterStore((s) => s.activeCharacterId);
  const folders = useCharacterStore((s) => s.folders);
  const characterFolders = useCharacterStore((s) => s.characterFolders);
  const setActiveCharacter = useCharacterStore((s) => s.setActiveCharacter);
  const upsertCharacter = useCharacterStore((s) => s.upsertCharacter);
  const duplicateCharacter = useCharacterStore((s) => s.duplicateCharacter);
  const deleteCharacter = useCharacterStore((s) => s.deleteCharacter);
  const createFolder = useCharacterStore((s) => s.createFolder);
  const renameFolder = useCharacterStore((s) => s.renameFolder);
  const deleteFolder = useCharacterStore((s) => s.deleteFolder);
  const toggleFolderCollapsed = useCharacterStore((s) => s.toggleFolderCollapsed);
  const moveCharacterToFolder = useCharacterStore((s) => s.moveCharacterToFolder);

  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const { folderMap, rootCharacters } = useMemo(() => {
    const validFolderIds = new Set(folders.map((f) => f.id));
    const map = new Map<string, Character[]>();
    for (const folder of folders) {
      map.set(folder.id, []);
    }
    const root: Character[] = [];
    for (const char of characters) {
      const assignedId = characterFolders[char.id];
      if (assignedId && validFolderIds.has(assignedId)) {
        map.get(assignedId)?.push(char);
      } else {
        root.push(char);
      }
    }
    return { folderMap: map, rootCharacters: root };
  }, [characters, folders, characterFolders]);

  const handleCreateCharacter = () => {
    const nextChar = createBlankCharacter();
    upsertCharacter(nextChar);
    setActiveCharacter(nextChar.id);
  };

  const handleCommitFolder = () => {
    if (newFolderName.trim()) {
      createFolder(newFolderName);
    }
    setNewFolderName('');
    setIsCreatingFolder(false);
  };

  const handleFolderKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCommitFolder();
    } else if (e.key === 'Escape') {
      setNewFolderName('');
      setIsCreatingFolder(false);
    }
  };

  if (sidebarCollapsed) {
    return (
      <aside className="tc-sidebar tc-sidebar--collapsed" aria-label="Character roster">
        <Button
          size="sm"
          variant="ghost"
          aria-label="Expand character sidebar"
          title="Expand character sidebar"
          onClick={toggleSidebar}
        >
          <PanelLeftOpen size={16} aria-hidden="true" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          aria-label="New character"
          title="New character"
          onClick={handleCreateCharacter}
        >
          <UserPlus size={16} aria-hidden="true" />
        </Button>
      </aside>
    );
  }

  const canDeleteCharacter = characters.length > 1;

  return (
    <aside className="tc-sidebar" aria-label="Character roster">
      <div className="tc-sidebar__header">
        <span className="tc-sidebar__title">Roster</span>
        <Button
          size="sm"
          variant="ghost"
          className="tc-sidebar__icon-btn"
          aria-label="Collapse character sidebar"
          title="Collapse character sidebar"
          onClick={toggleSidebar}
        >
          <PanelLeftClose size={16} aria-hidden="true" />
        </Button>
      </div>

      <div className="tc-sidebar__toolbar">
        <Button size="sm" variant="primary" onClick={handleCreateCharacter}>
          <UserPlus size={14} aria-hidden="true" />
          <span>Character</span>
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setIsCreatingFolder((prev) => !prev)}
        >
          <FolderPlus size={14} aria-hidden="true" />
          <span>Folder</span>
        </Button>
      </div>

      {isCreatingFolder && (
        <div className="tc-sidebar__new-folder">
          <input
            type="text"
            className="tc-sidebar__input"
            placeholder="Folder name..."
            aria-label="New folder name"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={handleFolderKeyDown}
            autoFocus
          />
          <Button
            size="sm"
            variant="primary"
            className="tc-sidebar__icon-btn"
            aria-label="Create folder"
            title="Create folder"
            onClick={handleCommitFolder}
          >
            <Check size={14} aria-hidden="true" />
          </Button>
        </div>
      )}

      <div className="tc-sidebar__content">
        {folders.map((folder) => (
          <SidebarFolder
            key={folder.id}
            folder={folder}
            characters={folderMap.get(folder.id) ?? []}
            allFolders={folders}
            activeCharacterId={activeCharacterId}
            canDeleteCharacter={canDeleteCharacter}
            onToggleCollapsed={toggleFolderCollapsed}
            onRename={renameFolder}
            onDeleteFolder={deleteFolder}
            onSelectCharacter={setActiveCharacter}
            onMoveCharacter={moveCharacterToFolder}
            onDuplicateCharacter={duplicateCharacter}
            onDeleteCharacter={deleteCharacter}
          />
        ))}

        {folders.length > 0 && rootCharacters.length > 0 && (
          <div className="tc-sidebar__section-label">Unassigned</div>
        )}

        {rootCharacters.map((char) => (
          <SidebarCharacterRow
            key={char.id}
            character={char}
            isActive={char.id === activeCharacterId}
            folders={folders}
            currentFolderId={null}
            canDelete={canDeleteCharacter}
            onSelect={setActiveCharacter}
            onMove={moveCharacterToFolder}
            onDuplicate={duplicateCharacter}
            onDelete={deleteCharacter}
          />
        ))}
      </div>
    </aside>
  );
}
