import { useState, type KeyboardEvent } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Folder,
  FolderOpen,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import type { CharacterFolder } from '@/store/useCharacterStore';
import type { Character } from '@/types';

export interface SidebarCharacterRowProps {
  character: Character;
  isActive: boolean;
  folders: CharacterFolder[];
  currentFolderId: string | null;
  canDelete: boolean;
  onSelect: (id: string) => void;
  onMove: (characterId: string, folderId: string | null) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function SidebarCharacterRow({
  character,
  isActive,
  folders,
  currentFolderId,
  canDelete,
  onSelect,
  onMove,
  onDuplicate,
  onDelete,
}: SidebarCharacterRowProps) {
  const totalLevel = character.classes.reduce((sum, cls) => sum + cls.level, 0);
  const primaryClass = character.classes[0]?.className ?? 'Adventurer';

  return (
    <div className={`tc-sidebar__char${isActive ? ' tc-sidebar__char--active' : ''}`}>
      <div className="tc-sidebar__char-top">
        <button
          type="button"
          className="tc-sidebar__char-select-btn"
          onClick={() => onSelect(character.id)}
          aria-current={isActive ? 'true' : undefined}
        >
          <span className="tc-sidebar__char-name">{character.name || 'Unnamed'}</span>
          <span className="tc-sidebar__char-meta">
            Lv {totalLevel} {primaryClass}
          </span>
        </button>
        <Badge tone={isActive ? 'primary' : 'default'}>Lv {totalLevel}</Badge>
      </div>

      <div className="tc-sidebar__char-controls">
        <select
          aria-label={`Folder for ${character.name}`}
          className="tc-sidebar__move-select"
          value={currentFolderId ?? ''}
          onChange={(e) => onMove(character.id, e.target.value || null)}
        >
          <option value="">Root (No folder)</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.name}
            </option>
          ))}
        </select>

        <Button
          size="sm"
          variant="ghost"
          className="tc-sidebar__icon-btn"
          aria-label={`Duplicate ${character.name}`}
          title={`Duplicate ${character.name}`}
          onClick={() => onDuplicate(character.id)}
        >
          <Copy size={13} aria-hidden="true" />
        </Button>

        <Button
          size="sm"
          variant="ghost"
          className="tc-sidebar__icon-btn"
          disabled={!canDelete}
          aria-label={`Delete ${character.name}`}
          title={canDelete ? `Delete ${character.name}` : 'At least one character is required'}
          onClick={() => onDelete(character.id)}
        >
          <Trash2 size={13} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export interface SidebarFolderProps {
  folder: CharacterFolder;
  characters: Character[];
  allFolders: CharacterFolder[];
  activeCharacterId: string | null;
  canDeleteCharacter: boolean;
  onToggleCollapsed: (folderId: string) => void;
  onRename: (folderId: string, name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onSelectCharacter: (id: string) => void;
  onMoveCharacter: (characterId: string, folderId: string | null) => void;
  onDuplicateCharacter: (id: string) => void;
  onDeleteCharacter: (id: string) => void;
}

export function SidebarFolder({
  folder,
  characters,
  allFolders,
  activeCharacterId,
  canDeleteCharacter,
  onToggleCollapsed,
  onRename,
  onDeleteFolder,
  onSelectCharacter,
  onMoveCharacter,
  onDuplicateCharacter,
  onDeleteCharacter,
}: SidebarFolderProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftName, setDraftName] = useState(folder.name);

  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== folder.name) {
      onRename(folder.id, trimmed);
    }
    setIsRenaming(false);
  };

  const handleRenameKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commitRename();
    } else if (e.key === 'Escape') {
      setDraftName(folder.name);
      setIsRenaming(false);
    }
  };

  return (
    <div className="tc-sidebar__folder">
      <div className="tc-sidebar__folder-header">
        {isRenaming ? (
          <>
            <input
              type="text"
              className="tc-sidebar__input"
              aria-label={`Rename folder ${folder.name}`}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={handleRenameKeyDown}
              autoFocus
            />
            <Button
              size="sm"
              variant="primary"
              className="tc-sidebar__icon-btn"
              aria-label="Confirm folder rename"
              title="Save folder name"
              onClick={commitRename}
            >
              <Check size={13} aria-hidden="true" />
            </Button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="tc-sidebar__folder-toggle"
              aria-expanded={!folder.collapsed}
              onClick={() => onToggleCollapsed(folder.id)}
            >
              {folder.collapsed ? (
                <ChevronRight size={14} aria-hidden="true" />
              ) : (
                <ChevronDown size={14} aria-hidden="true" />
              )}
              {folder.collapsed ? (
                <Folder size={14} aria-hidden="true" />
              ) : (
                <FolderOpen size={14} aria-hidden="true" />
              )}
              <span className="tc-sidebar__folder-name">{folder.name}</span>
            </button>

            <div className="tc-sidebar__folder-actions">
              <Badge tone="default">{characters.length}</Badge>
              <Button
                size="sm"
                variant="ghost"
                className="tc-sidebar__icon-btn"
                aria-label={`Rename ${folder.name}`}
                title={`Rename ${folder.name}`}
                onClick={() => {
                  setDraftName(folder.name);
                  setIsRenaming(true);
                }}
              >
                <Pencil size={12} aria-hidden="true" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="tc-sidebar__icon-btn"
                aria-label={`Delete folder ${folder.name}`}
                title={`Delete folder ${folder.name}`}
                onClick={() => onDeleteFolder(folder.id)}
              >
                <Trash2 size={12} aria-hidden="true" />
              </Button>
            </div>
          </>
        )}
      </div>

      {!folder.collapsed && (
        <div className="tc-sidebar__folder-list">
          {characters.length === 0 ? (
            <p className="tc-sidebar__empty">No characters in folder</p>
          ) : (
            characters.map((char) => (
              <SidebarCharacterRow
                key={char.id}
                character={char}
                isActive={char.id === activeCharacterId}
                folders={allFolders}
                currentFolderId={folder.id}
                canDelete={canDeleteCharacter}
                onSelect={onSelectCharacter}
                onMove={onMoveCharacter}
                onDuplicate={onDuplicateCharacter}
                onDelete={onDeleteCharacter}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
