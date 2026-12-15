'use client';

import React, { useMemo } from 'react';
import {
  Box,
  ChevronDown,
  Clock,
  Database,
  FolderTree,
  Globe,
  HardDrive,
  LayoutTemplate,
  MessageSquare,
  Network,
  Printer,
  Trash2,
} from 'lucide-react';
import { PanelHeader } from '@/components/ui/PanelHeader';
import type { DelphiProject, VclComponent } from '@/lib/delphi/types';

interface StructureTreeProps {
  project: DelphiProject;
  selectedId: string | null;
  onSelectId: (id: string | null) => void;
  onDeleteComponent: (id: string) => void;
  isRunning: boolean;
}

function getTreeIcon(type: VclComponent['type']) {
  if (type === 'TTimer') return <Clock className="w-3.5 h-3.5 text-ide-amber shrink-0" />;
  if (type.startsWith('TIB')) return <Database className="w-3.5 h-3.5 text-ide-blue shrink-0" />;
  if (type.endsWith('Dialog')) return <MessageSquare className="w-3.5 h-3.5 text-ide-green shrink-0" />;
  if (
    type === 'TDCOMConnection' ||
    type === 'TSocketConnection' ||
    type === 'TSimpleObjectBroker' ||
    type === 'TWebConnection' ||
    type === 'TConnectionBroker' ||
    type === 'TSharedConnection' ||
    type === 'TLocalConnection'
  ) {
    return <Network className="w-3.5 h-3.5 text-ide-blue shrink-0" />;
  }
  if (
    type === 'TTable' ||
    type === 'TQuery' ||
    type === 'TStoredProc' ||
    type === 'TDatabase' ||
    type === 'TSession' ||
    type === 'TBatchMove' ||
    type === 'TUpdateSQL' ||
    type === 'TNestedTable'
  ) {
    return <HardDrive className="w-3.5 h-3.5 text-ide-amber shrink-0" />;
  }
  if (type.startsWith('TADO') || type === 'TRDSConnection') {
    return <Database className="w-3.5 h-3.5 text-ide-green shrink-0" />;
  }
  if (
    type === 'TOutline' ||
    type === 'TFileListBox' ||
    type === 'TDirectoryListBox' ||
    type === 'TDriveComboBox' ||
    type === 'TFilterComboBox' ||
    type === 'TDirectoryOutline' ||
    type === 'TShellTreeView' ||
    type === 'TShellComboBox' ||
    type === 'TShellListView'
  ) {
    return <FolderTree className="w-3.5 h-3.5 text-ide-amber shrink-0" />;
  }
  if (
    type === 'TDDEClientConv' ||
    type === 'TDDEClientItem' ||
    type === 'TDDEServerConv' ||
    type === 'TDDEServerItem' ||
    type === 'TShellChangeNotifier' ||
    type === 'TScriptControl' ||
    type === 'TClientSocket' ||
    type === 'TServerSocket' ||
    type === 'TWebDispatcher' ||
    type === 'TPageProducer' ||
    type === 'TXMLDocument' ||
    type.startsWith('TId')
  ) {
    return <Network className="w-3.5 h-3.5 text-sky-600 shrink-0" />;
  }
  if (
    type === 'TWebBrowser' ||
    type === 'THTTPRIO' ||
    type === 'THTTPReqResp' ||
    type === 'TOPToSoapDomConvert' ||
    type === 'THTTPSoapDispatcher' ||
    type === 'THTTPSoapPascalInvoker' ||
    type === 'TWSDLHTMLPublish' ||
    type === 'TSoapConnection'
  ) {
    return <Globe className="w-3.5 h-3.5 text-sky-600 shrink-0" />;
  }
  if (type === 'TQuickRep' || type.startsWith('TQR') || type.startsWith('TRv')) {
    return <Printer className="w-3.5 h-3.5 text-rose-700 shrink-0" />;
  }
  if (
    type === 'TPanel' ||
    type === 'TGroupBox' ||
    type === 'TTabSet' ||
    type === 'TTabbedNotebook' ||
    type === 'TNotebook' ||
    type === 'THeader' ||
    type === 'TGauge' ||
    type === 'TColorGrid' ||
    type === 'TCalendar' ||
    type === 'TChartfx' ||
    type === 'TVtChart' ||
    type === 'TF1Book' ||
    type === 'TGraph' ||
    type === 'TWindowsMediaPlayer' ||
    type === 'TShockwaveFlash' ||
    type === 'TAcroPDF'
  ) {
    return <LayoutTemplate className="w-3.5 h-3.5 text-ide-muted shrink-0" />;
  }
  return <Box className="w-3.5 h-3.5 text-ide-muted shrink-0" />;
}

export default function StructureTree({
  project,
  selectedId,
  onSelectId,
  onDeleteComponent,
  isRunning,
}: StructureTreeProps) {
  const { rootComponents, childrenByParent } = useMemo(() => {
    const idSet = new Set(project.components.map((c) => c.id));
    const roots: VclComponent[] = [];
    const byParent = new Map<string, VclComponent[]>();

    for (const comp of project.components) {
      if (comp.parentId && idSet.has(comp.parentId)) {
        const list = byParent.get(comp.parentId) ?? [];
        list.push(comp);
        byParent.set(comp.parentId, list);
      } else {
        roots.push(comp);
      }
    }

    return { rootComponents: roots, childrenByParent: byParent };
  }, [project.components]);

  const renderNode = (comp: VclComponent, depth: number) => {
    const isSelected = selectedId === comp.id;
    const children = childrenByParent.get(comp.id) ?? [];

    return (
      <div key={comp.id}>
        <div
          role="treeitem"
          aria-selected={isSelected}
          style={{ paddingLeft: `${10 + depth * 12}px` }}
          onClick={() => onSelectId(comp.id)}
          className={`group pr-1.5 py-0.5 flex items-center justify-between gap-1 text-[11px] cursor-pointer transition-colors ${
            isSelected
              ? 'bg-ide-accent text-ide-accent-fg font-semibold'
              : 'text-ide-text hover:bg-ide-elevated'
          }`}
        >
          <div className="flex items-center gap-1 min-w-0">
            <span className={`[&>svg]:w-3 [&>svg]:h-3 ${isSelected ? 'text-ide-accent-fg' : ''}`}>
              {getTreeIcon(comp.type)}
            </span>
            <span className="truncate font-mono text-[10px]">{comp.name}</span>
            <span
              className={`truncate text-[10px] font-mono ${
                isSelected ? 'text-ide-accent-fg/80' : 'text-ide-muted'
              }`}
            >
              : {comp.type}
            </span>
          </div>

          {isSelected && !isRunning && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteComponent(comp.id);
              }}
              title={`Excluir ${comp.name}`}
              aria-label={`Excluir ${comp.name}`}
              className="p-0.5 rounded hover:bg-black/15 shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {children.map((child) => renderNode(child, depth + 1))}
      </div>
    );
  };

  return (
    <section
      aria-label="Structure"
      className="bg-ide-surface flex-1 flex flex-col min-h-0 overflow-hidden"
    >
      <PanelHeader
        title="Structure"
        icon={<FolderTree className="w-3.5 h-3.5" />}
        subtitle={`${project.components.length}`}
      />

      <div role="tree" aria-label="Árvore de componentes do formulário" className="flex-1 overflow-y-auto py-0.5">
        {/* Nó raiz do Formulário */}
        <div
          role="treeitem"
          aria-selected={selectedId === null}
          onClick={() => onSelectId(null)}
          className={`px-2 py-0.5 flex items-center gap-1 text-[11px] cursor-pointer transition-colors ${
            selectedId === null
              ? 'bg-ide-accent text-ide-accent-fg font-semibold'
              : 'text-ide-text hover:bg-ide-elevated'
          }`}
        >
          <ChevronDown className="w-3 h-3 shrink-0 opacity-75" />
          <LayoutTemplate className="w-3 h-3 shrink-0" />
          <span className="truncate font-mono text-[10px]">{project.formName}</span>
          <span
            className={`truncate text-[10px] font-mono ${
              selectedId === null ? 'text-ide-accent-fg/80' : 'text-ide-muted'
            }`}
          >
            : {project.formClass}
          </span>
        </div>

        {rootComponents.length === 0 ? (
          <div className="px-6 py-3 text-[11px] text-ide-muted">
            Nenhum componente adicionado.
          </div>
        ) : (
          rootComponents.map((comp) => renderNode(comp, 1))
        )}
      </div>
    </section>
  );
}
