'use client';

import React, { useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Database,
  FileCode2,
  FileText,
  Film,
  FolderOpen,
  FolderTree,
  Globe,
  HardDrive,
  Image,
  Link2,
  Minus,
  Network,
  Palette,
  Pause,
  Pencil,
  Play,
  Plug,
  Plus,
  Printer,
  Replace,
  RotateCw,
  Save,
  Search,
  Settings2,
  SkipBack,
  SkipForward,
  Type,
  X,
} from 'lucide-react';
import { COMPONENT_REGISTRY } from '@/lib/delphi/componentRegistry';
import type { VclComponent, VclComponentType } from '@/lib/delphi/types';

interface VclControlRendererProps {
  comp: VclComponent;
  allComponents: VclComponent[];
  isRunning: boolean;
  selectedId: string | null;
  onSelectId: (id: string | null) => void;
  onStartMove: (comp: VclComponent, clientX: number, clientY: number) => void;
  onStartResize: (comp: VclComponent, clientX: number, clientY: number) => void;
  onUpdateComponent?: (id: string, patch: Partial<VclComponent>) => void;
  onBindOrJumpEvent: (compId: string, eventKey: keyof VclComponent['events']) => void;
  onTriggerRuntimeEvent: (
    comp: VclComponent,
    eventKey: keyof VclComponent['events'],
    overrideComps?: VclComponent[]
  ) => void;
  onUpdateRuntimeField: (id: string, patch: Partial<VclComponent>) => VclComponent[];
}

const CAPTION_COMPONENT_TYPES = new Set<VclComponentType>([
  'TButton',
  'TBitBtn',
  'TSpeedButton',
  'TLabel',
  'TCheckBox',
  'TRadioButton',
  'TPanel',
  'TGroupBox',
  'TDBText',
  'TDBCheckBox',
  'TDBRadioGroup',
  'TQRLabel',
  'TQRBand',
]);

const TEXT_COMPONENT_TYPES = new Set<VclComponentType>([
  'TEdit',
  'TComboBox',
  'TDBEdit',
  'TDBComboBox',
  'TQRExpr',
]);

export default function VclControlRenderer({
  comp,
  allComponents,
  isRunning,
  selectedId,
  onSelectId,
  onStartMove,
  onStartResize,
  onUpdateComponent,
  onBindOrJumpEvent,
  onTriggerRuntimeEvent,
  onUpdateRuntimeField,
}: VclControlRendererProps) {
  const [isEditingInline, setIsEditingInline] = useState(false);
  const [inlineDraft, setInlineDraft] = useState('');

  const isNonVisual = COMPONENT_REGISTRY[comp.type]?.isNonVisual ?? false;
  if (isRunning && !comp.visible) return null;
  if (isRunning && isNonVisual) return null;

  const isSelected = !isRunning && selectedId === comp.id;
  const supportsText = TEXT_COMPONENT_TYPES.has(comp.type);
  const supportsCaption = CAPTION_COMPONENT_TYPES.has(comp.type);
  const canEditInline = Boolean(onUpdateComponent && (supportsText || supportsCaption));

  const commonStyle: React.CSSProperties = {
    left: `${comp.left}px`,
    top: `${comp.top}px`,
    width: isNonVisual ? '32px' : `${comp.width}px`,
    height: isNonVisual ? '32px' : `${comp.height}px`,
    fontFamily: 'Tahoma, "MS Sans Serif", Arial, sans-serif',
    fontSize: comp.font?.size ? `${Math.max(11, comp.font.size + 3)}px` : '12px',
    fontWeight: comp.font?.bold ? 700 : 400,
    color: comp.font?.color || '#0F172A',
    opacity: !isRunning && !comp.visible ? 0.45 : 1,
  };

  const commitInlineEdit = () => {
    if (!onUpdateComponent) {
      setIsEditingInline(false);
      return;
    }
    if (supportsText) {
      onUpdateComponent(comp.id, { text: inlineDraft });
    } else if (supportsCaption) {
      onUpdateComponent(comp.id, { caption: inlineDraft });
    }
    setIsEditingInline(false);
  };

  const handleDesignMouseDown = (e: React.MouseEvent) => {
    if (isRunning || isEditingInline) return;
    e.stopPropagation();
    onSelectId(comp.id);
    // Evita iniciar arraste acidental no segundo clique de um duplo clique
    if (e.detail >= 2) return;
    onStartMove(comp, e.clientX, e.clientY);
  };

  const handleDesignDoubleClick = (e: React.MouseEvent) => {
    if (isRunning) return;
    e.stopPropagation();

    // Alt + Duplo clique ou componentes sem texto visível abrem o evento Pascal diretamente
    if (!e.altKey && canEditInline) {
      const initialValue = supportsText
        ? comp.text ?? ''
        : comp.caption ?? comp.name;
      setInlineDraft(initialValue);
      setIsEditingInline(true);
      return;
    }

    const defaultEv: keyof VclComponent['events'] =
      comp.type === 'TEdit' || comp.type === 'TComboBox'
        ? 'OnChange'
        : comp.type === 'TTimer'
        ? 'OnTimer'
        : 'OnClick';
    onBindOrJumpEvent(comp.id, defaultEv);
  };

  let body: React.ReactNode = null;

  switch (comp.type) {
    case 'TButton':
    case 'TBitBtn':
    case 'TSpeedButton':
      body = (
        <button
          type="button"
          disabled={isRunning && !comp.enabled}
          onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
          className="w-full h-full bg-[#D4D0C8] text-slate-900 win98-bevel-out active:win98-bevel-in flex items-center justify-center px-2 text-xs select-none disabled:opacity-50 cursor-pointer"
        >
          {comp.caption || comp.name}
        </button>
      );
      break;

    case 'TLabel':
    case 'TDBText':
      body = (
        <div className="w-full h-full flex items-center select-none whitespace-pre-wrap leading-tight">
          {comp.type === 'TDBText' && comp.dataField && (!comp.caption || comp.caption === comp.name)
            ? `[${comp.dataField}]`
            : comp.caption ?? comp.name}
        </div>
      );
      break;

    case 'TEdit':
    case 'TDBEdit':
      body = (
        <input
          type="text"
          readOnly={!isRunning || comp.readOnly}
          disabled={isRunning && !comp.enabled}
          placeholder={comp.type === 'TDBEdit' && comp.dataField ? comp.dataField : undefined}
          value={comp.text ?? ''}
          onChange={(e) => {
            if (!isRunning) return;
            const next = onUpdateRuntimeField(comp.id, { text: e.target.value });
            onTriggerRuntimeEvent(comp, 'OnChange', next);
          }}
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full px-1.5 text-xs win98-bevel-in focus:outline-none text-slate-900"
        />
      );
      break;

    case 'TMemo':
    case 'TDBMemo':
      body = (
        <textarea
          readOnly={!isRunning || comp.readOnly}
          disabled={isRunning && !comp.enabled}
          placeholder={comp.type === 'TDBMemo' && comp.dataField ? comp.dataField : undefined}
          value={(comp.lines ?? []).join('\n')}
          onChange={(e) => {
            if (!isRunning) return;
            const next = onUpdateRuntimeField(comp.id, { lines: e.target.value.split('\n') });
            onTriggerRuntimeEvent(comp, 'OnChange', next);
          }}
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full p-1.5 text-xs win98-bevel-in resize-none focus:outline-none text-slate-900 font-mono"
        />
      );
      break;

    case 'TCheckBox':
    case 'TDBCheckBox':
      body = (
        <label className="w-full h-full flex items-center gap-1.5 text-xs text-slate-900 select-none cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(comp.checked)}
            disabled={!isRunning || !comp.enabled}
            onChange={(e) => {
              if (!isRunning) return;
              const next = onUpdateRuntimeField(comp.id, { checked: e.target.checked });
              onTriggerRuntimeEvent(comp, 'OnClick', next);
            }}
            className="w-3.5 h-3.5 accent-blue-700"
          />
          <span className="truncate">{comp.caption || comp.dataField || comp.name}</span>
        </label>
      );
      break;

    case 'TRadioButton':
      body = (
        <label className="w-full h-full flex items-center gap-1.5 text-xs text-slate-900 select-none cursor-pointer">
          <input
            type="radio"
            checked={Boolean(comp.checked)}
            disabled={!isRunning || !comp.enabled}
            onChange={(e) => {
              if (!isRunning) return;
              const next = onUpdateRuntimeField(comp.id, { checked: e.target.checked });
              onTriggerRuntimeEvent(comp, 'OnClick', next);
            }}
            className="w-3.5 h-3.5 accent-blue-700"
          />
          <span className="truncate">{comp.caption || comp.name}</span>
        </label>
      );
      break;

    case 'TListBox':
    case 'TDBListBox':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full win98-bevel-in overflow-y-auto p-0.5 text-xs text-slate-900"
        >
          {(comp.items ?? []).map((item, idx) => {
            const active = comp.itemIndex === idx;
            return (
              <div
                key={`${comp.id}-item-${idx}`}
                onClick={() => {
                  if (!isRunning) return;
                  const next = onUpdateRuntimeField(comp.id, { itemIndex: idx });
                  onTriggerRuntimeEvent(comp, 'OnClick', next);
                }}
                onDoubleClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnDblClick')}
                className={`px-1.5 py-0.5 truncate cursor-pointer ${
                  active ? 'bg-[#0A246A] text-white' : 'hover:bg-slate-100'
                }`}
              >
                {item}
              </div>
            );
          })}
        </div>
      );
      break;

    case 'TComboBox':
    case 'TDBComboBox':
    case 'TDBLookupComboBox':
      body = (
        <select
          disabled={!isRunning || !comp.enabled}
          value={comp.text ?? ''}
          onChange={(e) => {
            if (!isRunning) return;
            const next = onUpdateRuntimeField(comp.id, { text: e.target.value });
            onTriggerRuntimeEvent(comp, 'OnChange', next);
          }}
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full px-1 text-xs win98-bevel-in text-slate-900 focus:outline-none"
        >
          {comp.text && !(comp.items ?? []).includes(comp.text) && (
            <option value={comp.text}>{comp.text}</option>
          )}
          {(comp.items ?? []).map((item, idx) => (
            <option key={`${comp.id}-opt-${idx}`} value={item}>
              {item}
            </option>
          ))}
        </select>
      );
      break;

    case 'TPanel':
      body = (
        <div
          style={{
            backgroundColor: comp.color || '#D4D0C8',
            color: comp.font?.color || (comp.color === '#1E3A8A' ? '#FFFFFF' : '#0F172A'),
          }}
          className="w-full h-full win98-bevel-out flex items-center justify-center px-3 text-xs select-none"
        >
          {comp.caption}
        </div>
      );
      break;

    case 'TGroupBox':
      body = (
        <fieldset className="w-full h-full border border-slate-400 rounded-xs px-2 pb-2 pt-0">
          <legend className="px-1 text-xs text-slate-800">{comp.caption || comp.name}</legend>
        </fieldset>
      );
      break;

    case 'TProgressBar': {
      const min = comp.min ?? 0;
      const max = Math.max(min + 1, comp.max ?? 100);
      const pos = Math.max(min, Math.min(max, comp.position ?? 0));
      const pct = ((pos - min) / (max - min)) * 100;
      body = (
        <div className="w-full h-full bg-[#D4D0C8] win98-bevel-in p-0.5 overflow-hidden">
          <div
            style={{ width: `${pct}%` }}
            className="h-full bg-[#0A246A] transition-all duration-150"
          />
        </div>
      );
      break;
    }

    case 'TStringGrid':
      body = (
        <div className="w-full h-full bg-white win98-bevel-in overflow-hidden text-[11px]">
          <div className="grid grid-cols-3 bg-[#D4D0C8] border-b border-slate-400 font-semibold">
            <div className="px-1.5 py-0.5 border-r border-slate-400">Col 0</div>
            <div className="px-1.5 py-0.5 border-r border-slate-400">Col 1</div>
            <div className="px-1.5 py-0.5">Col 2</div>
          </div>
          {[0, 1, 2].map((r) => (
            <div key={r} className="grid grid-cols-3 border-b border-slate-200">
              <div className="px-1.5 py-0.5 bg-[#D4D0C8] border-r border-slate-400">Row {r + 1}</div>
              <div className="px-1.5 py-0.5 border-r border-slate-200 text-slate-600">—</div>
              <div className="px-1.5 py-0.5 text-slate-600">—</div>
            </div>
          ))}
        </div>
      );
      break;

    case 'TDBGrid':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full win98-bevel-in overflow-hidden text-[11px] flex flex-col"
        >
          <div className="grid grid-cols-[18px_72px_1fr_100px] bg-[#D4D0C8] border-b border-slate-400 font-semibold text-slate-900 shrink-0">
            <div className="px-1 py-0.5 border-r border-slate-400 text-center" />
            <div className="px-1.5 py-0.5 border-r border-slate-400 truncate">CODIGO</div>
            <div className="px-1.5 py-0.5 border-r border-slate-400 truncate">NOME</div>
            <div className="px-1.5 py-0.5 truncate">CIDADE</div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {[0, 1, 2, 3].map((r) => (
              <div
                key={r}
                className={`grid grid-cols-[18px_72px_1fr_100px] border-b border-slate-200 ${
                  r === 0 ? 'bg-[#0A246A]/10' : ''
                }`}
              >
                <div className="px-0.5 py-0.5 bg-[#D4D0C8] border-r border-slate-400 flex items-center justify-center">
                  {r === 0 && <Play className="w-2.5 h-2.5 fill-slate-800 text-slate-800" />}
                </div>
                <div className="px-1.5 py-0.5 border-r border-slate-200 text-slate-500 truncate">
                  {r === 0 && comp.dataSource ? `(${comp.dataSource})` : ''}
                </div>
                <div className="px-1.5 py-0.5 border-r border-slate-200 text-slate-400 truncate" />
                <div className="px-1.5 py-0.5 text-slate-400 truncate" />
              </div>
            ))}
          </div>
        </div>
      );
      break;

    case 'TDBNavigator': {
      const navButtons = [
        { key: 'First', title: 'First (Primeiro)', icon: <SkipBack className="w-3 h-3" /> },
        { key: 'Prior', title: 'Prior (Anterior)', icon: <ChevronLeft className="w-3 h-3" /> },
        { key: 'Next', title: 'Next (Próximo)', icon: <ChevronRight className="w-3 h-3" /> },
        { key: 'Last', title: 'Last (Último)', icon: <SkipForward className="w-3 h-3" /> },
        { key: 'Insert', title: 'Insert (Novo)', icon: <Plus className="w-3 h-3" /> },
        { key: 'Delete', title: 'Delete (Excluir)', icon: <Minus className="w-3 h-3" /> },
        { key: 'Edit', title: 'Edit (Editar)', icon: <Pencil className="w-3 h-3" /> },
        { key: 'Post', title: 'Post (Gravar)', icon: <Check className="w-3 h-3 text-emerald-700" /> },
        { key: 'Cancel', title: 'Cancel (Cancelar)', icon: <X className="w-3 h-3 text-red-700" /> },
        { key: 'Refresh', title: 'Refresh (Atualizar)', icon: <RotateCw className="w-3 h-3 text-blue-700" /> },
      ];
      body = (
        <div className="w-full h-full bg-[#D4D0C8] win98-bevel-out grid grid-cols-10">
          {navButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              disabled={isRunning && !comp.enabled}
              title={btn.title}
              onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
              className="h-full bg-[#D4D0C8] win98-bevel-out active:win98-bevel-in flex items-center justify-center text-slate-900 disabled:opacity-50 cursor-pointer"
            >
              {btn.icon}
            </button>
          ))}
        </div>
      );
      break;
    }

    case 'TDBRadioGroup':
      body = (
        <fieldset className="w-full h-full border border-slate-400 rounded-xs px-2 pb-1.5 pt-0.5 overflow-y-auto">
          <legend className="px-1 text-xs text-slate-800">{comp.caption || comp.name}</legend>
          <div className="space-y-1 pt-0.5">
            {(comp.items ?? ['Opção A', 'Opção B']).map((item, idx) => (
              <label
                key={`${comp.id}-rb-${idx}`}
                className="flex items-center gap-1.5 text-xs text-slate-900 select-none cursor-pointer"
              >
                <input
                  type="radio"
                  name={`dbrg-${comp.id}`}
                  checked={(comp.itemIndex ?? 0) === idx}
                  disabled={!isRunning || !comp.enabled}
                  onChange={() => {
                    if (!isRunning) return;
                    const next = onUpdateRuntimeField(comp.id, { itemIndex: idx });
                    onTriggerRuntimeEvent(comp, 'OnClick', next);
                  }}
                  className="w-3.5 h-3.5 accent-blue-700"
                />
                <span className="truncate">{item}</span>
              </label>
            ))}
          </div>
        </fieldset>
      );
      break;

    case 'TTimer':
      body = (
        <div
          title={`${comp.name}: TTimer (Interval=${comp.interval ?? 1000}ms)`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex items-center justify-center text-slate-800"
        >
          <Clock className="w-4 h-4" />
        </div>
      );
      break;

    case 'TDataSource':
    case 'TClientDataSet':
    case 'TDataSetProvider':
    case 'TXMLTransform':
    case 'TXMLTransformProvider':
    case 'TXMLTransformClient': {
      const badgeMap: Record<string, string> = {
        TDataSource: 'DS',
        TClientDataSet: 'CDS',
        TDataSetProvider: 'DSP',
        TXMLTransform: 'XMLT',
        TXMLTransformProvider: 'XMLP',
        TXMLTransformClient: 'XMLC',
      };
      body = (
        <div
          title={`${comp.name}: ${comp.type}${comp.dataSet ? ` (DataSet=${comp.dataSet})` : ''}`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-sky-900"
        >
          <Link2 className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {badgeMap[comp.type] ?? 'DATA'}
          </span>
        </div>
      );
      break;
    }

    case 'TSQLConnection':
    case 'TSQLDataSet':
    case 'TSQLQuery':
    case 'TSQLStoredProc':
    case 'TSQLTable':
    case 'TSQLMonitor': {
      const sqlBadgeMap: Record<string, string> = {
        TSQLConnection: 'SQLC',
        TSQLDataSet: 'SQLD',
        TSQLQuery: 'SQLQ',
        TSQLStoredProc: 'SQLP',
        TSQLTable: 'SQLT',
        TSQLMonitor: 'SQLM',
      };
      body = (
        <div
          title={`${comp.name}: ${comp.type}${comp.sqlConnection ? ` (SQLConnection=${comp.sqlConnection})` : ''}`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-indigo-900"
        >
          <Plug className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {sqlBadgeMap[comp.type] ?? 'DBX'}
          </span>
        </div>
      );
      break;
    }

    case 'TIBDatabase':
    case 'TIBTransaction':
    case 'TIBTable':
    case 'TIBQuery':
    case 'TIBDataSet':
    case 'TIBSQL':
    case 'TIBStoredProc':
    case 'TIBUpdateSQL':
      body = (
        <div
          title={`${comp.name}: ${comp.type}`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-amber-900"
        >
          <Database className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {comp.type.replace('TIB', '').slice(0, 4).toUpperCase()}
          </span>
        </div>
      );
      break;

    case 'TOpenDialog':
    case 'TSaveDialog':
    case 'TOpenPictureDialog':
    case 'TSavePictureDialog':
    case 'TFontDialog':
    case 'TColorDialog':
    case 'TPrintDialog':
    case 'TPrinterSetupDialog':
    case 'TFindDialog':
    case 'TReplaceDialog': {
      const dialogMeta: Record<string, { badge: string; icon: React.ReactNode }> = {
        TOpenDialog: { badge: 'OPEN', icon: <FolderOpen className="w-3.5 h-3.5" /> },
        TSaveDialog: { badge: 'SAVE', icon: <Save className="w-3.5 h-3.5" /> },
        TOpenPictureDialog: { badge: 'OPIC', icon: <Image className="w-3.5 h-3.5" /> },
        TSavePictureDialog: { badge: 'SPIC', icon: <Image className="w-3.5 h-3.5" /> },
        TFontDialog: { badge: 'FONT', icon: <Type className="w-3.5 h-3.5" /> },
        TColorDialog: { badge: 'COLR', icon: <Palette className="w-3.5 h-3.5" /> },
        TPrintDialog: { badge: 'PRNT', icon: <Printer className="w-3.5 h-3.5" /> },
        TPrinterSetupDialog: { badge: 'PSET', icon: <Settings2 className="w-3.5 h-3.5" /> },
        TFindDialog: { badge: 'FIND', icon: <Search className="w-3.5 h-3.5" /> },
        TReplaceDialog: { badge: 'REPL', icon: <Replace className="w-3.5 h-3.5" /> },
      };
      const meta = dialogMeta[comp.type] ?? { badge: 'DLG', icon: <FolderOpen className="w-3.5 h-3.5" /> };
      body = (
        <div
          title={`${comp.name}: ${comp.type}${comp.title ? ` (${comp.title})` : ''}`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-teal-900"
        >
          {meta.icon}
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {meta.badge}
          </span>
        </div>
      );
      break;
    }

    case 'TDCOMConnection':
    case 'TSocketConnection':
    case 'TSimpleObjectBroker':
    case 'TWebConnection':
    case 'TConnectionBroker':
    case 'TSharedConnection':
    case 'TLocalConnection': {
      const dsMeta: Record<string, string> = {
        TDCOMConnection: 'DCOM',
        TSocketConnection: 'SOCK',
        TSimpleObjectBroker: 'BRKR',
        TWebConnection: 'WEB',
        TConnectionBroker: 'CBKR',
        TSharedConnection: 'SHRD',
        TLocalConnection: 'LOCL',
      };
      body = (
        <div
          title={`${comp.name}: ${comp.type}${comp.serverName ? ` (${comp.serverName})` : ''}`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-purple-900"
        >
          <Network className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {dsMeta[comp.type] ?? 'SNAP'}
          </span>
        </div>
      );
      break;
    }

    case 'TTable':
    case 'TQuery':
    case 'TStoredProc':
    case 'TDatabase':
    case 'TSession':
    case 'TBatchMove':
    case 'TUpdateSQL':
    case 'TNestedTable': {
      const bdeMeta: Record<string, string> = {
        TTable: 'TBL',
        TQuery: 'QRY',
        TStoredProc: 'PROC',
        TDatabase: 'DB',
        TSession: 'SESS',
        TBatchMove: 'MOVE',
        TUpdateSQL: 'USQL',
        TNestedTable: 'NEST',
      };
      body = (
        <div
          title={`${comp.name}: ${comp.type}${comp.databaseName ? ` (${comp.databaseName})` : ''}`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-emerald-900"
        >
          <HardDrive className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {bdeMeta[comp.type] ?? 'BDE'}
          </span>
        </div>
      );
      break;
    }

    case 'TADOConnection':
    case 'TADOCommand':
    case 'TADODataSet':
    case 'TADOTable':
    case 'TADOQuery':
    case 'TADOStoredProc':
    case 'TRDSConnection': {
      const adoMeta: Record<string, string> = {
        TADOConnection: 'ADOC',
        TADOCommand: 'ACMD',
        TADODataSet: 'ADOD',
        TADOTable: 'ATBL',
        TADOQuery: 'AQRY',
        TADOStoredProc: 'APRC',
        TRDSConnection: 'RDS',
      };
      body = (
        <div
          title={`${comp.name}: ${comp.type}${comp.connectionName ? ` (Connection=${comp.connectionName})` : ''}`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-cyan-900"
        >
          <Database className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {adoMeta[comp.type] ?? 'ADO'}
          </span>
        </div>
      );
      break;
    }

    case 'TTabSet': {
      const tabs = comp.items ?? ['Aba 1', 'Aba 2', 'Aba 3'];
      const activeIdx = comp.itemIndex ?? 0;
      body = (
        <div
          style={{ backgroundColor: comp.color || '#D4D0C8' }}
          className="w-full h-full border-t border-slate-600 px-1 flex items-start gap-0.5 overflow-x-auto select-none"
        >
          {tabs.map((tab, idx) => {
            const active = activeIdx === idx;
            return (
              <button
                key={`${comp.id}-tab-${idx}`}
                type="button"
                disabled={isRunning && !comp.enabled}
                onClick={() => {
                  if (!isRunning) return;
                  const next = onUpdateRuntimeField(comp.id, { itemIndex: idx });
                  onTriggerRuntimeEvent(comp, 'OnChange', next);
                }}
                className={`px-2.5 py-0.5 text-[11px] border-x border-b rounded-b-sm whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white border-slate-700 font-semibold text-slate-900 -mt-px pt-1 shadow-xs'
                    : 'bg-[#C0C0C0] border-slate-500 text-slate-700 hover:bg-[#D4D0C8]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      );
      break;
    }

    case 'TOutline': {
      const lines = comp.lines ?? ['Projeto', '  Unit1.pas', '  Form1.dfm'];
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full win98-bevel-in overflow-y-auto p-1 text-xs text-slate-900 font-sans"
        >
          {lines.map((line, idx) => {
            const indent = line.search(/\S/);
            const depth = indent > 0 ? Math.min(4, Math.floor(indent / 2)) : 0;
            const trimmed = line.trim();
            const isActive = comp.itemIndex === idx;
            return (
              <div
                key={`${comp.id}-out-${idx}`}
                style={{ paddingLeft: `${4 + depth * 12}px` }}
                onClick={() => {
                  if (!isRunning) return;
                  const next = onUpdateRuntimeField(comp.id, { itemIndex: idx });
                  onTriggerRuntimeEvent(comp, 'OnClick', next);
                }}
                className={`flex items-center gap-1 py-0.5 px-1 truncate cursor-pointer ${
                  isActive ? 'bg-[#0A246A] text-white' : 'hover:bg-slate-100'
                }`}
              >
                <span className="w-3 h-3 border border-slate-400 text-[9px] leading-none flex items-center justify-center shrink-0 bg-white text-slate-700">
                  {depth === 0 ? '-' : '+'}
                </span>
                <span className="truncate">{trimmed || '(vazio)'}</span>
              </div>
            );
          })}
        </div>
      );
      break;
    }

    case 'TTabbedNotebook': {
      const pages = comp.items ?? ['Geral', 'Detalhes'];
      const activeIdx = comp.itemIndex ?? 0;
      body = (
        <div className="w-full h-full flex flex-col select-none">
          <div className="flex items-end gap-0.5 px-1 shrink-0 overflow-x-auto">
            {pages.map((page, idx) => {
              const active = activeIdx === idx;
              return (
                <button
                  key={`${comp.id}-nbpage-${idx}`}
                  type="button"
                  disabled={isRunning && !comp.enabled}
                  onClick={() => {
                    if (!isRunning) return;
                    const next = onUpdateRuntimeField(comp.id, { itemIndex: idx });
                    onTriggerRuntimeEvent(comp, 'OnChange', next);
                  }}
                  className={`px-2.5 py-0.5 text-[11px] rounded-t-sm border-t border-x whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#D4D0C8] border-slate-700 font-semibold text-slate-900 pb-1 z-10'
                      : 'bg-[#B8B4AC] border-slate-500 text-slate-700'
                  }`}
                >
                  {page}
                </button>
              );
            })}
          </div>
          <div
            style={{ backgroundColor: comp.color || '#D4D0C8' }}
            className="flex-1 win98-bevel-out -mt-px p-2 text-[11px] text-slate-600"
          >
            {!isRunning && (
              <span className="opacity-70">
                Página: {pages[activeIdx] ?? `Página ${activeIdx + 1}`}
              </span>
            )}
          </div>
        </div>
      );
      break;
    }

    case 'TNotebook': {
      const pages = comp.items ?? ['Default'];
      const activeIdx = comp.itemIndex ?? 0;
      body = (
        <div
          style={{ backgroundColor: comp.color || '#D4D0C8' }}
          className="w-full h-full border border-dashed border-slate-500/80 p-1.5 text-[11px] text-slate-600 select-none"
        >
          {!isRunning && (
            <span className="bg-[#D4D0C8]/90 px-1 text-[10px] font-mono text-slate-700">
              {comp.name} [{pages[activeIdx] ?? `Page ${activeIdx}`}]
            </span>
          )}
        </div>
      );
      break;
    }

    case 'THeader': {
      const sections = comp.items ?? ['Nome', 'Tipo', 'Tamanho'];
      body = (
        <div
          style={{
            backgroundColor: comp.color || '#D4D0C8',
            gridTemplateColumns: `repeat(${Math.max(1, sections.length)}, minmax(0, 1fr))`,
          }}
          className="w-full h-full grid bg-[#D4D0C8] border border-slate-500 select-none"
        >
          {sections.map((sec, idx) => (
            <div
              key={`${comp.id}-hdr-${idx}`}
              onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
              className="h-full win98-bevel-out px-1.5 flex items-center text-[11px] font-medium text-slate-900 truncate cursor-pointer"
            >
              {sec}
            </div>
          ))}
        </div>
      );
      break;
    }

    case 'TFileListBox':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full win98-bevel-in overflow-y-auto p-0.5 text-xs text-slate-900"
        >
          {(comp.items ?? ['LEIAME.TXT', 'CLIENTES.DBF']).map((file, idx) => {
            const active = comp.itemIndex === idx;
            return (
              <div
                key={`${comp.id}-file-${idx}`}
                onClick={() => {
                  if (!isRunning) return;
                  const next = onUpdateRuntimeField(comp.id, {
                    itemIndex: idx,
                    fileName: file,
                  });
                  onTriggerRuntimeEvent(comp, 'OnClick', next);
                  onTriggerRuntimeEvent(comp, 'OnChange', next);
                }}
                onDoubleClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnDblClick')}
                className={`px-1.5 py-0.5 truncate cursor-pointer flex items-center gap-1 ${
                  active ? 'bg-[#0A246A] text-white' : 'hover:bg-slate-100'
                }`}
              >
                <span className="text-[10px] font-mono opacity-75">▪</span>
                <span className="truncate">{file}</span>
              </div>
            );
          })}
        </div>
      );
      break;

    case 'TDirectoryListBox':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full win98-bevel-in overflow-y-auto p-0.5 text-xs text-slate-900"
        >
          {(comp.items ?? ['c:\\', '  Dados', '  Projetos']).map((dir, idx) => {
            const active = comp.itemIndex === idx;
            const indent = dir.search(/\S/);
            const depth = indent > 0 ? Math.min(4, Math.floor(indent / 2)) : 0;
            return (
              <div
                key={`${comp.id}-dir-${idx}`}
                style={{ paddingLeft: `${4 + depth * 10}px` }}
                onClick={() => {
                  if (!isRunning) return;
                  const next = onUpdateRuntimeField(comp.id, {
                    itemIndex: idx,
                    initialDir: dir.trim(),
                  });
                  onTriggerRuntimeEvent(comp, 'OnChange', next);
                }}
                onDoubleClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnDblClick')}
                className={`py-0.5 pr-1 truncate cursor-pointer flex items-center gap-1 ${
                  active ? 'bg-[#0A246A] text-white' : 'hover:bg-slate-100'
                }`}
              >
                <FolderOpen className="w-3 h-3 shrink-0 text-amber-600" />
                <span className="truncate">{dir.trim()}</span>
              </div>
            );
          })}
        </div>
      );
      break;

    case 'TDriveComboBox':
    case 'TFilterComboBox':
      body = (
        <select
          disabled={!isRunning || !comp.enabled}
          value={comp.text ?? ''}
          onChange={(e) => {
            if (!isRunning) return;
            const nextVal = e.target.value;
            const patch: Partial<VclComponent> = { text: nextVal };
            if (comp.type === 'TDriveComboBox') {
              const drv = nextVal.trim().slice(0, 1).toUpperCase();
              if (drv) patch.drive = drv;
            }
            const next = onUpdateRuntimeField(comp.id, patch);
            onTriggerRuntimeEvent(comp, 'OnChange', next);
          }}
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full px-1 text-xs win98-bevel-in text-slate-900 focus:outline-none"
        >
          {comp.text && !(comp.items ?? []).includes(comp.text) && (
            <option value={comp.text}>{comp.text}</option>
          )}
          {(comp.items ?? []).map((item, idx) => (
            <option key={`${comp.id}-w31opt-${idx}`} value={item}>
              {item}
            </option>
          ))}
        </select>
      );
      break;

    case 'TDDEClientConv':
    case 'TDDEClientItem':
    case 'TDDEServerConv':
    case 'TDDEServerItem': {
      const ddeMeta: Record<string, string> = {
        TDDEClientConv: 'DDEC',
        TDDEClientItem: 'DDEI',
        TDDEServerConv: 'DDES',
        TDDEServerItem: 'DDEP',
      };
      body = (
        <div
          title={`${comp.name}: ${comp.type}${comp.ddeService ? ` (${comp.ddeService})` : ''}`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-slate-800"
        >
          <Link2 className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {ddeMeta[comp.type] ?? 'DDE'}
          </span>
        </div>
      );
      break;
    }

    case 'TGauge': {
      const min = comp.min ?? 0;
      const max = Math.max(min + 1, comp.max ?? 100);
      const pos = Math.max(min, Math.min(max, comp.position ?? 35));
      const pct = Math.round(((pos - min) / (max - min)) * 100);
      const kind = comp.gaugeKind ?? 'gkPie';
      const fore = comp.foreColor || '#0A246A';
      const back = comp.color || '#FFFFFF';
      const showText = comp.showText !== false;

      body = (
        <div
          style={{ backgroundColor: back }}
          className="w-full h-full border border-slate-500 flex items-center justify-center relative overflow-hidden select-none"
        >
          {kind === 'gkHorizontalBar' && (
            <div
              style={{ width: `${pct}%`, backgroundColor: fore }}
              className="absolute inset-y-0 left-0 transition-all duration-150"
            />
          )}
          {kind === 'gkVerticalBar' && (
            <div
              style={{ height: `${pct}%`, backgroundColor: fore }}
              className="absolute inset-x-0 bottom-0 transition-all duration-150"
            />
          )}
          {kind === 'gkPie' && (
            <div
              style={{
                background: `conic-gradient(${fore} ${pct}%, ${back} ${pct}% 100%)`,
              }}
              className="w-[82%] h-[82%] rounded-full border border-slate-700"
            />
          )}
          {kind === 'gkNeedle' && (
            <svg viewBox="0 0 100 60" className="w-[88%] h-[80%]">
              <path
                d="M 10 50 A 40 40 0 0 1 90 50"
                fill="none"
                stroke="#64748B"
                strokeWidth="4"
              />
              <line
                x1="50"
                y1="50"
                x2={50 + 34 * Math.cos(Math.PI - (pct / 100) * Math.PI)}
                y2={50 - 34 * Math.sin(Math.PI - (pct / 100) * Math.PI)}
                stroke={fore}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="50" cy="50" r="4" fill={fore} />
            </svg>
          )}
          {showText && (
            <span className="relative z-10 px-1 rounded-[2px] bg-white/80 text-[11px] font-bold text-slate-900 tabular-nums">
              {pct}%
            </span>
          )}
        </div>
      );
      break;
    }

    case 'TColorGrid': {
      const egaPalette = [
        '#000000', '#800000', '#008000', '#808000',
        '#000080', '#800080', '#008080', '#C0C0C0',
        '#808080', '#FF0000', '#00FF00', '#FFFF00',
        '#0000FF', '#FF00FF', '#00FFFF', '#FFFFFF',
      ];
      const ordering = comp.gridOrdering ?? 'go4x4';
      const cols =
        ordering === 'go8x2'
          ? 8
          : ordering === 'go2x8'
          ? 2
          : ordering === 'go16x1'
          ? 16
          : ordering === 'go1x16'
          ? 1
          : 4;
      const fgIdx = comp.foregroundIndex ?? 0;
      const bgIdx = comp.backgroundIndex ?? 15;
      body = (
        <div
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          className="w-full h-full grid gap-0.5 p-0.5 bg-[#D4D0C8] win98-bevel-in select-none"
        >
          {egaPalette.map((hex, idx) => {
            const isFg = fgIdx === idx;
            const isBg = bgIdx === idx;
            return (
              <button
                key={`${comp.id}-cg-${idx}`}
                type="button"
                title={`Cor ${idx} (${hex}) — Clique: Foreground | Shift+Clique: Background`}
                onClick={(e) => {
                  if (!isRunning) return;
                  const patch = e.shiftKey
                    ? { backgroundIndex: idx }
                    : { foregroundIndex: idx };
                  const next = onUpdateRuntimeField(comp.id, patch);
                  onTriggerRuntimeEvent(comp, 'OnChange', next);
                  onTriggerRuntimeEvent(comp, 'OnClick', next);
                }}
                style={{ backgroundColor: hex }}
                className={`relative border cursor-pointer ${
                  isFg || isBg ? 'border-slate-950 ring-1 ring-white' : 'border-slate-500'
                }`}
              >
                {(isFg || isBg) && (
                  <span
                    className={`text-[7px] font-bold leading-none px-0.5 rounded-[1px] ${
                      idx === 0 || idx === 4 || idx === 1 || idx === 5
                        ? 'text-white bg-black/40'
                        : 'text-slate-950 bg-white/75'
                    }`}
                  >
                    {isFg && isBg ? 'FB' : isFg ? 'FG' : 'BG'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      );
      break;
    }

    case 'TSpinButton':
      body = (
        <div className="w-full h-full flex flex-col bg-[#D4D0C8] select-none">
          <button
            type="button"
            disabled={isRunning && !comp.enabled}
            onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
            className="flex-1 bg-[#D4D0C8] win98-bevel-out active:win98-bevel-in flex items-center justify-center text-slate-900 cursor-pointer disabled:opacity-50"
          >
            <ChevronUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={isRunning && !comp.enabled}
            onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
            className="flex-1 bg-[#D4D0C8] win98-bevel-out active:win98-bevel-in flex items-center justify-center text-slate-900 cursor-pointer disabled:opacity-50"
          >
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>
      );
      break;

    case 'TSpinEdit': {
      const minVal = comp.min ?? 0;
      const maxVal = comp.max ?? 100;
      const inc = Math.max(1, comp.increment ?? 1);
      const val = comp.position ?? 0;
      const stepBy = (delta: number) => {
        if (!isRunning || comp.readOnly || !comp.enabled) return;
        const clamped = Math.max(minVal, Math.min(maxVal, val + delta));
        const next = onUpdateRuntimeField(comp.id, { position: clamped });
        onTriggerRuntimeEvent(comp, 'OnChange', next);
      };
      body = (
        <div className="w-full h-full flex win98-bevel-in bg-white overflow-hidden">
          <input
            type="number"
            readOnly={!isRunning || comp.readOnly}
            disabled={isRunning && !comp.enabled}
            value={val}
            min={minVal}
            max={maxVal}
            onChange={(e) => {
              if (!isRunning) return;
              const num = Number(e.target.value);
              const clamped = Number.isFinite(num)
                ? Math.max(minVal, Math.min(maxVal, Math.round(num)))
                : val;
              const next = onUpdateRuntimeField(comp.id, { position: clamped });
              onTriggerRuntimeEvent(comp, 'OnChange', next);
            }}
            style={{ backgroundColor: comp.color || '#FFFFFF' }}
            className="flex-1 min-w-0 px-1.5 text-xs text-slate-900 focus:outline-none tabular-nums"
          />
          <div className="w-4 flex flex-col border-l border-slate-400 shrink-0 bg-[#D4D0C8]">
            <button
              type="button"
              disabled={isRunning && (!comp.enabled || comp.readOnly)}
              onClick={() => stepBy(inc)}
              className="flex-1 win98-bevel-out active:win98-bevel-in flex items-center justify-center text-slate-900 cursor-pointer"
            >
              <ChevronUp className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              disabled={isRunning && (!comp.enabled || comp.readOnly)}
              onClick={() => stepBy(-inc)}
              className="flex-1 win98-bevel-out active:win98-bevel-in flex items-center justify-center text-slate-900 cursor-pointer"
            >
              <ChevronDown className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>
      );
      break;
    }

    case 'TDirectoryOutline':
    case 'TShellTreeView': {
      const nodes =
        comp.lines ??
        (comp.type === 'TShellTreeView'
          ? ['Desktop', '  Meu Computador', '    Disco Local (C:)']
          : ['C:\\', '  Dados', '  Projetos']);
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full win98-bevel-in overflow-y-auto p-1 text-xs text-slate-900"
        >
          {nodes.map((node, idx) => {
            const active = comp.itemIndex === idx;
            const indent = node.search(/\S/);
            const depth = indent > 0 ? Math.min(4, Math.floor(indent / 2)) : 0;
            const label = node.trim();
            return (
              <div
                key={`${comp.id}-tree-${idx}`}
                style={{ paddingLeft: `${4 + depth * 12}px` }}
                onClick={() => {
                  if (!isRunning) return;
                  const next = onUpdateRuntimeField(comp.id, {
                    itemIndex: idx,
                    initialDir: label,
                  });
                  onTriggerRuntimeEvent(comp, 'OnChange', next);
                  onTriggerRuntimeEvent(comp, 'OnClick', next);
                }}
                className={`py-0.5 pr-1 flex items-center gap-1 truncate cursor-pointer ${
                  active ? 'bg-[#0A246A] text-white' : 'hover:bg-slate-100'
                }`}
              >
                <FolderOpen className="w-3 h-3 shrink-0 text-amber-600" />
                <span className="truncate">{label}</span>
              </div>
            );
          })}
        </div>
      );
      break;
    }

    case 'TCalendar': {
      const iso = comp.calendarDate || '2026-12-12';
      const [yRaw, mRaw, dRaw] = iso.split('-').map((n) => Number(n));
      const year = Number.isFinite(yRaw) && yRaw > 1900 ? yRaw : 2026;
      const month = Number.isFinite(mRaw) && mRaw >= 1 && mRaw <= 12 ? mRaw : 12;
      const selectedDay = Number.isFinite(dRaw) && dRaw >= 1 && dRaw <= 31 ? dRaw : 1;
      const firstWeekday = new Date(year, month - 1, 1).getDay();
      const daysInMonth = new Date(year, month, 0).getDate();
      const monthNames = [
        'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
        'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
      ];
      const shiftMonth = (delta: number) => {
        if (!isRunning) return;
        const dt = new Date(year, month - 1 + delta, 1);
        const ny = dt.getFullYear();
        const nm = dt.getMonth() + 1;
        const maxD = new Date(ny, nm, 0).getDate();
        const nd = Math.min(selectedDay, maxD);
        const nextIso = `${ny}-${String(nm).padStart(2, '0')}-${String(nd).padStart(2, '0')}`;
        const next = onUpdateRuntimeField(comp.id, { calendarDate: nextIso });
        onTriggerRuntimeEvent(comp, 'OnChange', next);
      };
      const cells: (number | null)[] = [
        ...Array.from({ length: firstWeekday }, () => null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
      ];
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full win98-bevel-in flex flex-col text-[10px] text-slate-900 select-none overflow-hidden"
        >
          <div className="px-1.5 py-0.5 bg-[#D4D0C8] border-b border-slate-400 flex items-center justify-between font-semibold shrink-0">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="w-4 h-4 win98-bevel-out flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-2.5 h-2.5" />
            </button>
            <span>
              {monthNames[month - 1]} {year}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="w-4 h-4 win98-bevel-out flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-2.5 h-2.5" />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center bg-slate-100 border-b border-slate-300 font-semibold text-slate-700 shrink-0">
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, idx) => (
              <div key={idx} className="py-0.5">
                {d}
              </div>
            ))}
          </div>
          <div className="flex-1 grid grid-cols-7 auto-rows-fr p-0.5 gap-0.5">
            {cells.map((day, idx) =>
              day === null ? (
                <div key={idx} />
              ) : (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (!isRunning) return;
                    const nextIso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const next = onUpdateRuntimeField(comp.id, { calendarDate: nextIso });
                    onTriggerRuntimeEvent(comp, 'OnChange', next);
                    onTriggerRuntimeEvent(comp, 'OnClick', next);
                  }}
                  className={`flex items-center justify-center rounded-[1px] tabular-nums cursor-pointer ${
                    day === selectedDay
                      ? 'bg-[#0A246A] text-white font-bold'
                      : 'hover:bg-slate-200'
                  }`}
                >
                  {day}
                </button>
              )
            )}
          </div>
        </div>
      );
      break;
    }

    case 'TShellComboBox':
      body = (
        <select
          disabled={!isRunning || !comp.enabled}
          value={comp.text ?? ''}
          onChange={(e) => {
            if (!isRunning) return;
            const next = onUpdateRuntimeField(comp.id, { text: e.target.value });
            onTriggerRuntimeEvent(comp, 'OnChange', next);
          }}
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full px-1 text-xs win98-bevel-in text-slate-900 focus:outline-none"
        >
          {comp.text && !(comp.items ?? []).includes(comp.text) && (
            <option value={comp.text}>{comp.text}</option>
          )}
          {(comp.items ?? []).map((item, idx) => (
            <option key={`${comp.id}-shcb-${idx}`} value={item}>
              {item}
            </option>
          ))}
        </select>
      );
      break;

    case 'TShellListView': {
      const rows = comp.items ?? ['Documentos|Pasta|', 'LEIAME.TXT|Arquivo TXT|4 KB'];
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full win98-bevel-in flex flex-col overflow-hidden text-[11px] text-slate-900"
        >
          <div className="grid grid-cols-[1.4fr_1fr_70px] bg-[#D4D0C8] border-b border-slate-400 font-semibold shrink-0">
            <div className="px-1.5 py-0.5 border-r border-slate-400 truncate">Nome</div>
            <div className="px-1.5 py-0.5 border-r border-slate-400 truncate">Tipo</div>
            <div className="px-1.5 py-0.5 truncate">Tamanho</div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {rows.map((raw, idx) => {
              const [colName, colType = 'Arquivo', colSize = ''] = raw.split('|');
              const active = comp.itemIndex === idx;
              return (
                <div
                  key={`${comp.id}-shlv-${idx}`}
                  onClick={() => {
                    if (!isRunning) return;
                    const next = onUpdateRuntimeField(comp.id, {
                      itemIndex: idx,
                      fileName: colName,
                    });
                    onTriggerRuntimeEvent(comp, 'OnClick', next);
                  }}
                  onDoubleClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnDblClick')}
                  className={`grid grid-cols-[1.4fr_1fr_70px] border-b border-slate-100 cursor-pointer ${
                    active ? 'bg-[#0A246A] text-white' : 'hover:bg-slate-100'
                  }`}
                >
                  <div className="px-1.5 py-0.5 truncate">{colName}</div>
                  <div className="px-1.5 py-0.5 truncate opacity-80">{colType}</div>
                  <div className="px-1.5 py-0.5 truncate opacity-80 tabular-nums">{colSize}</div>
                </div>
              );
            })}
          </div>
        </div>
      );
      break;
    }

    case 'TShellChangeNotifier':
      body = (
        <div
          title={`${comp.name}: TShellChangeNotifier (${comp.rootFolder || 'C:\\Dados'})`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-amber-900"
        >
          <Bell className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            SHLN
          </span>
        </div>
      );
      break;

    case 'TChartfx':
    case 'TVtChart':
    case 'TGraph': {
      const entries = (comp.items ?? ['A=40', 'B=70', 'C=55']).map((raw) => {
        const [lbl, valStr = '50'] = raw.split('=');
        return { label: lbl, val: Math.max(0, Number(valStr) || 0) };
      });
      const maxVal = Math.max(1, ...entries.map((e) => e.val));
      const barColors = ['#2563EB', '#DC2626', '#16A34A', '#D97706', '#7C3AED'];
      const isPie = comp.gaugeKind === 'ctPie' || comp.gaugeKind === 'VtChChartType2dPie';
      const isLine = comp.gaugeKind === 'ctLine' || comp.gaugeKind === 'VtChChartType2dLine';
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
          className="w-full h-full win98-bevel-in flex flex-col p-2 text-slate-900 select-none overflow-hidden cursor-pointer"
        >
          <div className="text-[11px] font-bold text-center truncate mb-1">
            {comp.caption || comp.name}
          </div>
          {isPie ? (
            <div className="flex-1 flex items-center justify-center gap-3 min-h-0">
              <div
                style={{
                  background:
                    'conic-gradient(#2563EB 0% 25%, #DC2626 25% 55%, #16A34A 55% 78%, #D97706 78% 100%)',
                }}
                className="w-20 h-20 rounded-full border border-slate-600 shrink-0"
              />
              <div className="space-y-0.5 text-[10px] min-w-0">
                {entries.slice(0, 4).map((e, i) => (
                  <div key={i} className="flex items-center gap-1 truncate">
                    <span
                      style={{ backgroundColor: barColors[i % barColors.length] }}
                      className="w-2 h-2 shrink-0"
                    />
                    <span className="truncate">
                      {e.label}: {e.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : isLine ? (
            <div className="flex-1 flex flex-col min-h-0">
              <svg viewBox="0 0 160 80" className="w-full flex-1 border-l border-b border-slate-400">
                <polyline
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2.5"
                  points={entries
                    .map((e, i) => {
                      const x = entries.length > 1 ? (i / (entries.length - 1)) * 140 + 10 : 80;
                      const y = 72 - (e.val / maxVal) * 60;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
                {entries.map((e, i) => {
                  const x = entries.length > 1 ? (i / (entries.length - 1)) * 140 + 10 : 80;
                  const y = 72 - (e.val / maxVal) * 60;
                  return <circle key={i} cx={x} cy={y} r="3" fill="#1E3A8A" />;
                })}
              </svg>
              <div className="flex justify-between px-2 pt-0.5 text-[9px] text-slate-600">
                {entries.map((e, i) => (
                  <span key={i} className="truncate">
                    {e.label}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-end gap-2 px-2 pt-2 pb-1 border-l border-b border-slate-400 min-h-0">
              {entries.map((e, i) => (
                <div key={i} className="flex-1 h-full flex flex-col justify-end items-center min-w-0">
                  <span className="text-[9px] tabular-nums text-slate-600">{e.val}</span>
                  <div
                    style={{
                      height: `${Math.max(8, Math.round((e.val / maxVal) * 82))}%`,
                      backgroundColor: barColors[i % barColors.length],
                    }}
                    className="w-full max-w-[28px] border border-slate-700/40"
                  />
                  <span className="text-[9px] truncate mt-0.5">{e.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
      break;
    }

    case 'TF1Book': {
      const rows = comp.items ?? ['Produto|Qtd|Total', 'Item A|10|250,00'];
      const showGrid = comp.showText !== false;
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
          className="w-full h-full win98-bevel-in flex flex-col overflow-hidden text-[11px] text-slate-900 select-none"
        >
          <div className="grid grid-cols-[26px_1fr_1fr_1fr] bg-[#D4D0C8] border-b border-slate-400 font-semibold text-center shrink-0">
            <div className="py-0.5 border-r border-slate-400" />
            <div className="py-0.5 border-r border-slate-400">A</div>
            <div className="py-0.5 border-r border-slate-400">B</div>
            <div className="py-0.5">C</div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {rows.map((raw, rIdx) => {
              const cells = raw.split('|');
              return (
                <div
                  key={`${comp.id}-f1-${rIdx}`}
                  className={`grid grid-cols-[26px_1fr_1fr_1fr] ${
                    showGrid ? 'border-b border-slate-200' : ''
                  } ${rIdx === 0 ? 'font-semibold bg-slate-50' : ''}`}
                >
                  <div className="py-0.5 bg-[#D4D0C8] border-r border-slate-400 text-center tabular-nums">
                    {rIdx + 1}
                  </div>
                  {[0, 1, 2].map((cIdx) => (
                    <div
                      key={cIdx}
                      className={`px-1.5 py-0.5 truncate ${
                        showGrid && cIdx < 2 ? 'border-r border-slate-200' : ''
                      }`}
                    >
                      {cells[cIdx] ?? ''}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      );
      break;
    }

    case 'TWindowsMediaPlayer':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#0F172A' }}
          className="w-full h-full win98-bevel-in flex flex-col text-white select-none overflow-hidden"
        >
          <div className="flex-1 flex flex-col items-center justify-center p-2 text-center bg-gradient-to-b from-slate-900 to-slate-950">
            <Film className="w-7 h-7 text-sky-400 mb-1" />
            <div className="text-[11px] font-semibold truncate max-w-full">
              {comp.active ? 'Reproduzindo' : 'Windows Media Player'}
            </div>
            <div className="text-[10px] text-slate-400 font-mono truncate max-w-full">
              {comp.url || 'sem mídia'}
            </div>
          </div>
          {comp.caption !== 'none' && (
            <div className="h-7 px-2 bg-[#D4D0C8] border-t border-slate-500 flex items-center justify-between text-slate-900 shrink-0">
              <button
                type="button"
                disabled={isRunning && !comp.enabled}
                onClick={() => {
                  if (!isRunning) return;
                  const next = onUpdateRuntimeField(comp.id, { active: !comp.active });
                  onTriggerRuntimeEvent(comp, 'OnClick', next);
                }}
                className="w-5 h-5 win98-bevel-out flex items-center justify-center cursor-pointer"
              >
                {comp.active ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
              <div className="flex-1 mx-2 h-1.5 bg-slate-400 rounded-full overflow-hidden">
                <div className={`h-full bg-[#0A246A] ${comp.active ? 'w-2/3' : 'w-1/4'}`} />
              </div>
              <span className="text-[9px] font-mono text-slate-700">
                {comp.active ? '00:18' : '00:00'}
              </span>
            </div>
          )}
        </div>
      );
      break;

    case 'TShockwaveFlash':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#1E293B' }}
          onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
          className="w-full h-full win98-bevel-in flex flex-col items-center justify-center p-2 text-center text-white select-none cursor-pointer"
        >
          <div className="w-8 h-8 rounded-sm bg-red-700 border border-red-400 flex items-center justify-center font-bold text-sm mb-1">
            f
          </div>
          <div className="text-[11px] font-semibold">Shockwave Flash</div>
          <div className="text-[10px] text-slate-300 font-mono truncate max-w-full">
            {comp.url || 'animacao.swf'}
          </div>
          <div className="text-[9px] text-slate-400 mt-0.5">
            {comp.active !== false ? 'Playing' : 'Stopped'}
            {comp.showText !== false ? ' · Loop' : ''}
          </div>
        </div>
      );
      break;

    case 'TAcroPDF':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#525659' }}
          onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
          className="w-full h-full win98-bevel-in flex flex-col select-none overflow-hidden cursor-pointer"
        >
          {comp.showText !== false && (
            <div className="h-6 px-2 bg-[#D4D0C8] border-b border-slate-500 flex items-center justify-between text-[10px] text-slate-900 shrink-0">
              <span className="font-semibold flex items-center gap-1 truncate">
                <FileText className="w-3 h-3 text-red-700 shrink-0" />
                Adobe PDF
              </span>
              <span className="font-mono text-slate-600">1 / 1</span>
            </div>
          )}
          <div className="flex-1 p-3 flex items-center justify-center">
            <div className="w-full h-full bg-white shadow-sm border border-slate-400 p-2 flex flex-col justify-center items-center text-center text-slate-700">
              <FileText className="w-6 h-6 text-red-600 mb-1" />
              <span className="text-[10px] font-mono truncate max-w-full">
                {comp.fileName || 'documento.pdf'}
              </span>
            </div>
          </div>
        </div>
      );
      break;

    case 'TScriptControl':
      body = (
        <div
          title={`${comp.name}: TScriptControl (${comp.driverName || 'VBScript'})`}
          className="w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center text-violet-900"
        >
          <FileCode2 className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            SCRP
          </span>
        </div>
      );
      break;

    case 'TWebBrowser':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full win98-bevel-in flex flex-col overflow-hidden text-slate-900 select-none"
        >
          {comp.showText !== false && (
            <div className="h-6 px-1.5 bg-[#D4D0C8] border-b border-slate-400 flex items-center gap-1 text-[10px] shrink-0">
              <Globe className="w-3 h-3 text-sky-700 shrink-0" />
              <input
                type="text"
                readOnly={!isRunning}
                value={comp.url ?? 'https://www.embarcadero.com'}
                onChange={(e) => {
                  if (!isRunning) return;
                  onUpdateRuntimeField(comp.id, { url: e.target.value });
                }}
                className="flex-1 min-w-0 h-4 px-1 bg-white border border-slate-400 text-[10px] font-mono text-slate-800 focus:outline-none"
              />
              <button
                type="button"
                disabled={isRunning && !comp.enabled}
                onClick={() => {
                  if (!isRunning) return;
                  onTriggerRuntimeEvent(comp, 'OnClick');
                }}
                className="px-1.5 h-4 bg-[#D4D0C8] win98-bevel-out text-[9px] font-semibold cursor-pointer"
              >
                Ir
              </button>
            </div>
          )}
          <div
            onClick={() => isRunning && onTriggerRuntimeEvent(comp, 'OnClick')}
            className="flex-1 p-3 flex flex-col items-center justify-center text-center bg-white cursor-pointer"
          >
            <Globe className="w-7 h-7 text-sky-600 mb-1" />
            <div className="text-[11px] font-semibold text-slate-800 truncate max-w-full">
              {comp.caption || 'TWebBrowser'}
            </div>
            <div className="text-[10px] font-mono text-sky-700 truncate max-w-full">
              {comp.url || 'about:blank'}
            </div>
          </div>
          <div className="h-4 px-1.5 bg-[#D4D0C8] border-t border-slate-400 flex items-center justify-between text-[9px] text-slate-700 shrink-0">
            <span>Concluído</span>
            <span>Internet</span>
          </div>
        </div>
      );
      break;

    case 'TClientSocket':
    case 'TServerSocket':
    case 'TWebDispatcher':
    case 'TPageProducer':
    case 'TXMLDocument':
    case 'TIdHTTP':
    case 'TIdFTP':
    case 'TIdSMTP':
    case 'TIdPOP3':
    case 'TIdTCPClient':
    case 'TIdTCPServer':
    case 'TIdHTTPServer':
    case 'TIdUDPClient':
    case 'TIdUDPServer':
    case 'TIdAntiFreeze':
    case 'TIdDayTime':
    case 'TIdDayTimeUDP':
    case 'TIdDNSResolver':
    case 'TIdEcho':
    case 'TIdEchoUDP':
    case 'TIdFinger':
    case 'TIdGopher':
    case 'TIdIcmpClient':
    case 'TIdIdent':
    case 'TIdIMAP4':
    case 'TIdIPMCastClient':
    case 'TIdIRC':
    case 'TIdLPR':
    case 'TIdNNTP':
    case 'TIdQOTD':
    case 'TIdQOTDUDP':
    case 'TIdRexec':
    case 'TIdRSH':
    case 'TIdSNMP':
    case 'TIdSNPP':
    case 'TIdSNTP':
    case 'TIdSysLog':
    case 'TIdTelnet':
    case 'TIdTime':
    case 'TIdTimeUDP':
    case 'TIdTrivialFTP':
    case 'TIdWhois':
    case 'THTTPRIO':
    case 'THTTPReqResp':
    case 'TOPToSoapDomConvert':
    case 'THTTPSoapDispatcher':
    case 'THTTPSoapPascalInvoker':
    case 'TWSDLHTMLPublish':
    case 'TSoapConnection': {
      const netMeta: Record<string, string> = {
        TClientSocket: 'CSCK',
        TServerSocket: 'SSCK',
        TWebDispatcher: 'WDSP',
        TPageProducer: 'PAGE',
        TXMLDocument: 'XMLD',
        TIdHTTP: 'HTTP',
        TIdFTP: 'FTP',
        TIdSMTP: 'SMTP',
        TIdPOP3: 'POP3',
        TIdTCPClient: 'TCPC',
        TIdTCPServer: 'TCPS',
        TIdHTTPServer: 'HTPS',
        TIdUDPClient: 'UDPC',
        TIdUDPServer: 'UDPS',
        TIdAntiFreeze: 'AFRZ',
        TIdDayTime: 'DAYT',
        TIdDayTimeUDP: 'DAYU',
        TIdDNSResolver: 'DNS',
        TIdEcho: 'ECHO',
        TIdEchoUDP: 'ECHU',
        TIdFinger: 'FNGR',
        TIdGopher: 'GOPH',
        TIdIcmpClient: 'ICMP',
        TIdIdent: 'IDNT',
        TIdIMAP4: 'IMAP',
        TIdIPMCastClient: 'MCST',
        TIdIRC: 'IRC',
        TIdLPR: 'LPR',
        TIdNNTP: 'NNTP',
        TIdQOTD: 'QOTD',
        TIdQOTDUDP: 'QOTU',
        TIdRexec: 'REXC',
        TIdRSH: 'RSH',
        TIdSNMP: 'SNMP',
        TIdSNPP: 'SNPP',
        TIdSNTP: 'SNTP',
        TIdSysLog: 'SLOG',
        TIdTelnet: 'TLNT',
        TIdTime: 'TIME',
        TIdTimeUDP: 'TIMU',
        TIdTrivialFTP: 'TFTP',
        TIdWhois: 'WHOI',
        THTTPRIO: 'RIO',
        THTTPReqResp: 'SREQ',
        TOPToSoapDomConvert: 'SOAP',
        THTTPSoapDispatcher: 'SDIS',
        THTTPSoapPascalInvoker: 'SINV',
        TWSDLHTMLPublish: 'WSDL',
        TSoapConnection: 'SCNN',
      };
      const isIndy = comp.type.startsWith('TId');
      const isWebService =
        comp.type === 'THTTPRIO' ||
        comp.type === 'THTTPReqResp' ||
        comp.type === 'TOPToSoapDomConvert' ||
        comp.type === 'THTTPSoapDispatcher' ||
        comp.type === 'THTTPSoapPascalInvoker' ||
        comp.type === 'TWSDLHTMLPublish' ||
        comp.type === 'TSoapConnection';
      body = (
        <div
          title={`${comp.name}: ${comp.type}${comp.host ? ` (${comp.host}:${comp.port ?? ''})` : comp.url ? ` (${comp.url})` : comp.port ? ` (Port=${comp.port})` : ''}`}
          className={`w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center ${
            isWebService ? 'text-violet-900' : isIndy ? 'text-sky-900' : 'text-indigo-900'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {netMeta[comp.type] ?? 'NET'}
          </span>
        </div>
      );
      break;
    }

    case 'TQuickRep':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full border border-slate-500 shadow-xs flex flex-col overflow-hidden select-none"
        >
          <div className="px-2 py-1 bg-teal-800 text-white text-[10px] font-semibold flex items-center justify-between">
            <span className="inline-flex items-center gap-1 truncate">
              <Printer className="w-3 h-3 shrink-0" />
              {comp.title || comp.name}
            </span>
            <span className="font-mono text-[9px] opacity-85 shrink-0">
              {comp.dataSet || 'Sem DataSet'}
            </span>
          </div>
          <div className="flex-1 m-2 border border-dashed border-sky-400/80 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:10px_10px] flex items-center justify-center">
            <span className="px-2 py-0.5 bg-white/90 border border-slate-300 text-[10px] text-slate-600 rounded-[2px]">
              QuickReport ({comp.gaugeKind || 'mm'})
            </span>
          </div>
        </div>
      );
      break;

    case 'TQRBand':
    case 'TQRSubDetail':
    case 'TQRGroup': {
      const bandLabel =
        comp.type === 'TQRGroup'
          ? `Grupo: ${comp.text || 'Expressão'}`
          : comp.gaugeKind || (comp.type === 'TQRSubDetail' ? 'rbSubDetail' : 'rbDetail');
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full border border-dashed border-sky-500 flex flex-col overflow-hidden select-none"
        >
          <div className="px-1.5 py-0.5 bg-sky-100 border-b border-sky-300 text-[9px] font-semibold text-sky-900 flex items-center justify-between">
            <span className="truncate">{comp.caption || comp.name}</span>
            <span className="font-mono text-[8px] text-sky-700 shrink-0">{bandLabel}</span>
          </div>
          <div className="flex-1 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:8px_8px]" />
        </div>
      );
      break;
    }

    case 'TQRLabel':
    case 'TQRDBText':
    case 'TQRExpr':
    case 'TQRSysData': {
      const displayVal =
        comp.type === 'TQRDBText'
          ? `[${comp.dataField || 'DataField'}]`
          : comp.type === 'TQRExpr'
          ? `=${comp.text || 'SUM(VALOR)'}`
          : comp.type === 'TQRSysData'
          ? `${comp.text ?? ''}${
              comp.gaugeKind === 'qrsDate'
                ? '12/12/2026'
                : comp.gaugeKind === 'qrsTime'
                ? '18:54'
                : comp.gaugeKind === 'qrsReportTitle'
                ? 'Título'
                : '1'
            }`
          : comp.caption ?? comp.name;
      body = (
        <div
          className={`w-full h-full flex items-center px-1 select-none whitespace-nowrap overflow-hidden ${
            !isRunning ? 'border border-dotted border-teal-500/70 bg-white/75' : ''
          }`}
        >
          {displayVal}
        </div>
      );
      break;
    }

    case 'TQRShape': {
      const shape = comp.gaugeKind || 'qrsRectangle';
      body = (
        <div className="w-full h-full flex items-center justify-center select-none">
          {shape === 'qrsHorLine' ? (
            <div className="w-full h-0.5 bg-slate-800" />
          ) : shape === 'qrsVertLine' ? (
            <div className="h-full w-0.5 bg-slate-800" />
          ) : shape === 'qrsTopAndBottom' ? (
            <div
              style={{ backgroundColor: comp.color || 'transparent' }}
              className="w-full h-full border-y border-slate-800"
            />
          ) : (
            <div
              style={{ backgroundColor: comp.color || '#FFFFFF' }}
              className={`w-full h-full border border-slate-800 ${
                shape === 'qrsCircle' ? 'rounded-full' : ''
              }`}
            />
          )}
        </div>
      );
      break;
    }

    case 'TQRImage':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#FFFFFF' }}
          className="w-full h-full border border-dashed border-slate-400 flex flex-col items-center justify-center text-slate-500 select-none"
        >
          <Image className="w-5 h-5" />
          <span className="text-[9px] mt-0.5">{comp.name}</span>
        </div>
      );
      break;

    case 'TQRPreview':
      body = (
        <div
          style={{ backgroundColor: comp.color || '#64748B' }}
          className="w-full h-full win98-bevel-in flex flex-col overflow-hidden select-none"
        >
          <div className="flex-1 p-2 flex items-center justify-center overflow-hidden">
            <div className="w-3/4 h-full bg-white shadow border border-slate-300 p-2 flex flex-col gap-1">
              <div className="h-2 w-2/3 bg-slate-700 rounded-xs" />
              <div className="h-1 w-full bg-slate-300 rounded-xs" />
              <div className="h-1 w-5/6 bg-slate-300 rounded-xs" />
              <div className="h-1 w-4/5 bg-slate-200 rounded-xs" />
            </div>
          </div>
          <div className="px-2 py-0.5 bg-[#D4D0C8] border-t border-slate-400 text-[9px] text-slate-800 flex justify-between">
            <span>QRPreview</span>
            <span>Zoom: {comp.position ?? 100}%</span>
          </div>
        </div>
      );
      break;

    case 'TRvProject':
    case 'TRvSystem':
    case 'TRvNDRWriter':
    case 'TRvCustomConnection':
    case 'TRvDataSetConnection':
    case 'TRvRenderPreview':
    case 'TRvRenderPrinter':
    case 'TRvRenderPDF':
    case 'TRvRenderHTML':
    case 'TRvRenderRTF':
    case 'TRvRenderText':
    case 'TQRCompositeReport':
    case 'TQRTextFilter':
    case 'TQRCSVFilter':
    case 'TQRHTMLFilter': {
      const reportMeta: Record<string, string> = {
        TRvProject: 'RVPJ',
        TRvSystem: 'RVSY',
        TRvNDRWriter: 'RNDR',
        TRvCustomConnection: 'RVCC',
        TRvDataSetConnection: 'RVDS',
        TRvRenderPreview: 'RPRV',
        TRvRenderPrinter: 'RPRT',
        TRvRenderPDF: 'RPDF',
        TRvRenderHTML: 'RHTM',
        TRvRenderRTF: 'RRTF',
        TRvRenderText: 'RTXT',
        TQRCompositeReport: 'QRCP',
        TQRTextFilter: 'QTXT',
        TQRCSVFilter: 'QCSV',
        TQRHTMLFilter: 'QHTM',
      };
      const isRave = comp.type.startsWith('TRv');
      body = (
        <div
          title={`${comp.name}: ${comp.type}${comp.fileName ? ` (${comp.fileName})` : comp.dataSet ? ` (${comp.dataSet})` : ''}`}
          className={`w-8 h-8 bg-[#D4D0C8] win98-bevel-out flex flex-col items-center justify-center ${
            isRave ? 'text-rose-900' : 'text-teal-900'
          }`}
        >
          <Printer className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none tracking-tighter mt-0.5">
            {reportMeta[comp.type] ?? 'RPT'}
          </span>
        </div>
      );
      break;
    }
  }

  const childControls = allComponents.filter((c) => c.parentId === comp.id);

  return (
    <div
      style={commonStyle}
      onMouseDown={handleDesignMouseDown}
      onDoubleClick={handleDesignDoubleClick}
      className={`absolute ${!isRunning && !isEditingInline ? 'cursor-move' : ''} ${
        isSelected || isEditingInline ? 'ring-1 ring-slate-900 z-20' : 'z-10'
      }`}
    >
      <div className={`w-full h-full ${!isRunning ? 'pointer-events-none' : ''}`}>{body}</div>

      {!isRunning && isEditingInline && (
        <input
          type="text"
          autoFocus
          aria-label={`Editar texto de ${comp.name}`}
          value={inlineDraft}
          onFocus={(e) => e.currentTarget.select()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onChange={(e) => setInlineDraft(e.target.value)}
          onBlur={commitInlineEdit}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              e.preventDefault();
              commitInlineEdit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setIsEditingInline(false);
            }
          }}
          className="absolute inset-0 min-w-[120px] min-h-[24px] px-1.5 text-xs font-sans bg-white text-slate-900 border-2 border-[#0A246A] shadow-md focus:outline-none z-40"
        />
      )}

      {childControls.map((child) => (
        <VclControlRenderer
          key={child.id}
          comp={child}
          allComponents={allComponents}
          isRunning={isRunning}
          selectedId={selectedId}
          onSelectId={onSelectId}
          onStartMove={onStartMove}
          onStartResize={onStartResize}
          onUpdateComponent={onUpdateComponent}
          onBindOrJumpEvent={onBindOrJumpEvent}
          onTriggerRuntimeEvent={onTriggerRuntimeEvent}
          onUpdateRuntimeField={onUpdateRuntimeField}
        />
      ))}

      {isSelected && !isEditingInline && (
        <>
          <span className="absolute -top-1 -left-1 w-2 h-2 bg-slate-900" />
          <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-900" />
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-slate-900" />
          <span className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-slate-900" />
          <span className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 bg-slate-900" />
          <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-slate-900" />
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-900" />
          <span
            onMouseDown={(e) => {
              e.stopPropagation();
              onStartResize(comp, e.clientX, e.clientY);
            }}
            className="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-blue-700 border border-white cursor-nwse-resize"
          />
        </>
      )}
    </div>
  );
}
