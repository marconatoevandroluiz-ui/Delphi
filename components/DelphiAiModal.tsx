'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  Eraser,
  FileCode2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Move,
  Plus,
  Send,
  Sparkles,
  Undo2,
  User,
  X,
} from 'lucide-react';
import type { DelphiAiAction } from '@/lib/delphi/aiActions';
import { decodeBinaryTpf0 } from '@/lib/delphi/dfmCodec';
import type { DelphiProject, VclComponent } from '@/lib/delphi/types';

interface DelphiAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: DelphiProject;
  selectedComp: VclComponent | null;
  dfmPreview: string;
  isRunning?: boolean;
  onApplyAiActions?: (actions: DelphiAiAction[]) => {
    changeLogs: string[];
    previousProject?: DelphiProject;
  };
  onRestoreProject?: (snapshot: DelphiProject) => void;
}

interface AiAttachment {
  id: string;
  name: string;
  mimeType: string;
  kind: 'text' | 'inlineData';
  content: string;
  sizeBytes: number;
  previewUrl?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  attachments?: { name: string; kind: 'text' | 'inlineData'; previewUrl?: string }[];
  appliedLogs?: string[];
  undoSnapshot?: DelphiProject;
  undone?: boolean;
}

interface ContentSegment {
  kind: 'text' | 'code';
  lang?: string;
  content: string;
}

const MAX_ATTACHMENTS = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const TEXT_EXTENSIONS = new Set([
  'pas',
  'dfm',
  'dpr',
  'dpk',
  'inc',
  'txt',
  'sql',
  'xml',
  'json',
  'csv',
  'md',
  'ini',
  'bat',
  'html',
  'htm',
  'wsdl',
  'log',
]);

const QUICK_PROMPTS = [
  'Organize e alinhe todos os componentes deste formulário em um layout limpo',
  'Adicione um botão "Fechar" no canto inferior direito do formulário',
  'Explicar o código .PAS deste Form e sugerir melhorias Delphi 7',
  'Como ligar TIBDatabase, TIBTransaction, TIBQuery, TDataSource e TDBGrid no Delphi 7?',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function readAttachmentFile(file: File): Promise<AiAttachment> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`"${file.name}" excede o limite de 5 MB por arquivo.`);
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mime = (file.type || '').toLowerCase();

  if (
    mime === 'image/png' ||
    mime === 'image/jpeg' ||
    mime === 'image/webp' ||
    mime === 'image/gif' ||
    mime === 'application/pdf' ||
    ext === 'pdf'
  ) {
    const resolvedMime = mime || 'application/pdf';
    const buffer = await file.arrayBuffer();
    const base64 = arrayBufferToBase64(buffer);
    const previewUrl = resolvedMime.startsWith('image/')
      ? `data:${resolvedMime};base64,${base64}`
      : undefined;
    return {
      id: `att-${crypto.randomUUID()}`,
      name: file.name,
      mimeType: resolvedMime,
      kind: 'inlineData',
      content: base64,
      sizeBytes: file.size,
      previewUrl,
    };
  }

  if (TEXT_EXTENSIONS.has(ext) || mime.startsWith('text/')) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const isTpf0 =
      ext === 'dfm' &&
      buf.length > 4 &&
      buf[0] === 0x54 &&
      buf[1] === 0x50 &&
      buf[2] === 0x46 &&
      buf[3] === 0x30;

    let textContent: string;
    if (isTpf0) {
      const decoded = decodeBinaryTpf0(buf, 0);
      if (!decoded) {
        throw new Error(`Não foi possível decodificar o DFM binário "${file.name}".`);
      }
      textContent = decoded.dfmText;
    } else {
      textContent = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    }

    return {
      id: `att-${crypto.randomUUID()}`,
      name: file.name,
      mimeType: 'text/plain',
      kind: 'text',
      content: textContent,
      sizeBytes: file.size,
    };
  }

  throw new Error(
    `Formato não suportado (${file.name}). Envie arquivos .pas, .dfm, .dpr, .sql, .txt, .xml, .json, PDF ou imagens (PNG/JPG/WEBP).`
  );
}

function parseMessageSegments(raw: string): ContentSegment[] {
  const segments: ContentSegment[] = [];
  const regex = /```([A-Za-z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const before = raw.slice(lastIndex, match.index).trim();
      if (before) segments.push({ kind: 'text', content: before });
    }
    segments.push({
      kind: 'code',
      lang: match[1] || 'pascal',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < raw.length) {
    const rest = raw.slice(lastIndex).trim();
    if (rest) segments.push({ kind: 'text', content: rest });
  }

  if (segments.length === 0) {
    segments.push({ kind: 'text', content: raw });
  }
  return segments;
}

function renderInlineFormatting(line: string): React.ReactNode[] {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded-[2px] bg-ide-elevated border border-ide-border font-mono text-[11px] text-ide-text"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-ide-text">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function CodeBlock({ lang, code }: { lang?: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard indisponível no contexto atual
    }
  };

  return (
    <div className="my-2 rounded-[2px] border border-ide-border-strong bg-[#11161D] text-slate-100 overflow-hidden">
      <div className="px-2.5 py-1 bg-[#1B232E] border-b border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-300">
        <span className="uppercase tracking-wider">{lang || 'pascal'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-white/10 hover:bg-white/20 text-slate-100 cursor-pointer transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copiado' : 'Copiar'}</span>
        </button>
      </div>
      <pre className="p-2.5 overflow-x-auto text-[11px] leading-relaxed font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function DelphiAiModal({
  isOpen,
  onClose,
  project,
  selectedComp,
  dfmPreview,
  isRunning = false,
  onApplyAiActions,
  onRestoreProject,
}: DelphiAiModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<AiAttachment[]>([]);
  const [includeContext, setIncludeContext] = useState(true);
  const [allowFormControl, setAllowFormControl] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => textareaRef.current?.focus(), 60);
    }
  }, [isOpen]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, errorText, pendingAttachments.length]);

  if (!isOpen) return null;

  const handleAddFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    setErrorText(null);

    const remainingSlots = MAX_ATTACHMENTS - pendingAttachments.length;
    if (remainingSlots <= 0) {
      setErrorText(`Você pode anexar no máximo ${MAX_ATTACHMENTS} arquivos por mensagem.`);
      return;
    }

    const toProcess = incoming.slice(0, remainingSlots);
    const added: AiAttachment[] = [];
    for (const file of toProcess) {
      try {
        const parsed = await readAttachmentFile(file);
        added.push(parsed);
      } catch (err) {
        setErrorText(
          err instanceof Error ? err.message : `Não foi possível ler o arquivo "${file.name}".`
        );
      }
    }

    if (added.length > 0) {
      setPendingAttachments((prev) => [...prev, ...added].slice(0, MAX_ATTACHMENTS));
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleUndoMessageActions = (msgId: string, snapshot?: DelphiProject) => {
    if (!snapshot || !onRestoreProject) return;
    onRestoreProject(snapshot);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, undone: true } : m))
    );
  };

  const sendQuestion = async (rawPrompt: string, attachmentsToSend: AiAttachment[] = []) => {
    const trimmed = rawPrompt.trim();
    if ((!trimmed && attachmentsToSend.length === 0) || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${crypto.randomUUID()}`,
      role: 'user',
      text: trimmed,
      attachments: attachmentsToSend.map((a) => ({
        name: a.name,
        kind: a.kind,
        previewUrl: a.previewUrl,
      })),
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setPendingAttachments([]);
    setErrorText(null);
    setIsLoading(true);

    const componentsSummary = project.components
      .slice(0, 80)
      .map(
        (c) =>
          `- ${c.name}: ${c.type} (Left=${Math.round(c.left)}, Top=${Math.round(c.top)}, W=${Math.round(c.width)}, H=${Math.round(c.height)}${
            c.caption ? `, Caption='${c.caption}'` : ''
          }${c.text ? `, Text='${c.text}'` : ''}${c.dataSource ? `, DataSource=${c.dataSource}` : ''}${
            c.dataSet ? `, DataSet=${c.dataSet}` : ''
          })`
      )
      .join('\n');

    const shouldSendContext = includeContext || allowFormControl;
    const contextPayload = shouldSendContext
      ? {
          projectName: project.projectName,
          unitName: project.unitName,
          formName: project.formName,
          formClass: project.formClass,
          selectedComponent: selectedComp
            ? `${selectedComp.name}: ${selectedComp.type} (Left=${Math.round(selectedComp.left)}, Top=${Math.round(selectedComp.top)}, Width=${Math.round(selectedComp.width)}, Height=${Math.round(selectedComp.height)})`
            : undefined,
          componentsSummary: componentsSummary || 'Nenhum componente inserido no Form.',
          pascalSource: includeContext ? project.pascalSource : undefined,
          dfmPreview: includeContext ? dfmPreview : undefined,
        }
      : undefined;

    const canEditForm = Boolean(allowFormControl && !isRunning && onApplyAiActions);

    try {
      const apiMessages = nextMessages.map((m, idx) => {
        const isCurrentUserMsg = idx === nextMessages.length - 1;
        return {
          role: m.role,
          text: m.text,
          attachments: isCurrentUserMsg
            ? attachmentsToSend.map((a) => ({
                name: a.name,
                mimeType: a.mimeType,
                kind: a.kind,
                content: a.content,
              }))
            : undefined,
        };
      });

      const res = await fetch('/api/delphi-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          context: contextPayload,
          projectSnapshot: canEditForm ? project : undefined,
          allowFormControl: canEditForm,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        answer?: string;
        actions?: DelphiAiAction[];
        error?: string;
      };
      if (!res.ok || !data.ok || !data.answer) {
        throw new Error(data.error || 'Não foi possível obter resposta do especialista Delphi 7.');
      }

      let appliedLogs: string[] | undefined;
      let undoSnapshot: DelphiProject | undefined;
      if (canEditForm && Array.isArray(data.actions) && data.actions.length > 0 && onApplyAiActions) {
        const applied = onApplyAiActions(data.actions);
        if (applied.changeLogs.length > 0) {
          appliedLogs = applied.changeLogs;
          undoSnapshot = applied.previousProject;
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${crypto.randomUUID()}`,
          role: 'model',
          text: data.answer!,
          appliedLogs,
          undoSnapshot,
        },
      ]);
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Erro ao consultar o especialista Delphi 7.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input, pendingAttachments);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion(input, pendingAttachments);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files);
    if (files.length > 0) {
      e.preventDefault();
      void handleAddFiles(files);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delphi-ai-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/45 flex justify-end"
    >
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFiles(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsDraggingFiles(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFiles(false);
          if (e.dataTransfer.files.length > 0) {
            void handleAddFiles(e.dataTransfer.files);
          }
        }}
        className={`w-full max-w-xl h-full bg-ide-surface border-l shadow-2xl flex flex-col text-ide-text overflow-hidden transition-colors ${
          isDraggingFiles ? 'border-ide-accent ring-2 ring-inset ring-ide-accent/40' : 'border-ide-border-strong'
        }`}
      >
        {/* Titlebar estilo Win32 IDE */}
        <div className="h-8 px-3 bg-gradient-to-r from-[#0A246A] to-[#2B5CB8] dark:from-[#0F1419] dark:to-[#1D2530] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <h2 id="delphi-ai-title" className="text-xs font-bold truncate">
              Especialista Delphi 7 (IA)
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setPendingAttachments([]);
                  setErrorText(null);
                }}
                title="Limpar conversa"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-white/15 hover:bg-white/25 text-[10px] font-medium cursor-pointer transition-colors"
              >
                <Eraser className="w-3 h-3" />
                <span>Limpar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar ajuda de IA"
              className="w-5 h-5 bg-[#D4D0C8] text-slate-900 win98-bevel-out flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Controles de contexto e acesso direto ao Form */}
        <div className="px-3 py-1.5 bg-ide-elevated border-b border-ide-border space-y-1 text-[11px] shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeContext}
                onChange={(e) => setIncludeContext(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#0A246A] cursor-pointer"
              />
              <span className="font-medium text-ide-text">
                Enviar contexto (.PAS e .DFM)
              </span>
            </label>

            <span className="font-mono text-[10px] text-ide-muted truncate max-w-full">
              {project.unitName}.pas · {project.components.length} comp.
              {selectedComp ? ` · ${selectedComp.name}` : ''}
            </span>
          </div>

          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allowFormControl}
              disabled={isRunning}
              onChange={(e) => setAllowFormControl(e.target.checked)}
              className="w-3.5 h-3.5 accent-[#0A246A] cursor-pointer disabled:opacity-50"
            />
            <span className={`font-medium ${isRunning ? 'text-ide-muted' : 'text-ide-text'}`}>
              Permitir que a IA movimente e edite objetos no Form
              {isRunning ? ' (pare o Runtime F9 para editar)' : ''}
            </span>
          </label>
        </div>

        {/* Histórico de mensagens */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-ide-bg/35">
          {messages.length === 0 ? (
            <div className="space-y-3 pt-1">
              <div className="p-3 rounded-[2px] border border-ide-border bg-ide-surface flex items-start gap-2.5">
                <Bot className="w-4 h-4 text-ide-accent shrink-0 mt-0.5" />
                <div className="text-xs space-y-1 leading-relaxed">
                  <p className="font-semibold text-ide-text">
                    Assistente Especialista em Borland Delphi 7
                  </p>
                  <p className="text-ide-muted">
                    Além de tirar dúvidas e analisar arquivos enviados pelo{' '}
                    <strong className="text-ide-text">+</strong>, posso movimentar, redimensionar,
                    alinhar, adicionar, remover e editar qualquer objeto no seu formulário em tempo
                    real.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-ide-muted uppercase tracking-wide px-0.5">
                  Sugestões rápidas
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void sendQuestion(prompt, pendingAttachments)}
                      className="text-left px-2.5 py-2 rounded-[2px] border border-ide-border bg-ide-surface hover:bg-ide-elevated hover:border-ide-border-strong text-xs text-ide-text transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-6 h-6 rounded-[2px] bg-[#0A246A] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] rounded-[2px] px-3 py-2 text-xs leading-relaxed border ${
                      isUser
                        ? 'bg-ide-accent/10 border-ide-accent/35 text-ide-text'
                        : 'bg-ide-surface border-ide-border text-ide-text'
                    }`}
                  >
                    {isUser ? (
                      <div className="space-y-1.5">
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {msg.attachments.map((att, idx) => (
                              <div
                                key={`${att.name}-${idx}`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-ide-surface border border-ide-border text-[10px] font-mono text-ide-text"
                              >
                                {att.previewUrl ? (
                                  <img
                                    src={att.previewUrl}
                                    alt={att.name}
                                    className="w-4 h-4 object-cover rounded-[1px]"
                                  />
                                ) : att.kind === 'text' ? (
                                  <FileCode2 className="w-3 h-3 text-ide-blue shrink-0" />
                                ) : (
                                  <FileText className="w-3 h-3 text-ide-accent shrink-0" />
                                )}
                                <span className="truncate max-w-[160px]">{att.name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="space-y-1.5">
                          {parseMessageSegments(msg.text).map((seg, idx) =>
                            seg.kind === 'code' ? (
                              <CodeBlock key={idx} lang={seg.lang} code={seg.content} />
                            ) : (
                              <div key={idx} className="space-y-1">
                                {seg.content.split('\n').map((line, lineIdx) =>
                                  line.trim() === '' ? (
                                    <div key={lineIdx} className="h-1" />
                                  ) : (
                                    <p key={lineIdx} className="whitespace-pre-wrap">
                                      {renderInlineFormatting(line)}
                                    </p>
                                  )
                                )}
                              </div>
                            )
                          )}
                        </div>

                        {msg.appliedLogs && msg.appliedLogs.length > 0 && (
                          <div className="p-2 rounded-[2px] bg-ide-elevated border border-ide-border text-[11px] space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-ide-text inline-flex items-center gap-1">
                                <Move className="w-3 h-3 text-ide-accent" />
                                <span>
                                  {msg.undone
                                    ? 'Alterações no Form desfeitas'
                                    : `Aplicado no Form (${msg.appliedLogs.length})`}
                                </span>
                              </span>

                              {msg.undoSnapshot && !msg.undone && onRestoreProject && (
                                <button
                                  type="button"
                                  onClick={() => handleUndoMessageActions(msg.id, msg.undoSnapshot)}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-ide-surface border border-ide-border hover:border-ide-accent text-[10px] font-medium text-ide-text cursor-pointer"
                                >
                                  <Undo2 className="w-2.5 h-2.5" />
                                  <span>Desfazer</span>
                                </button>
                              )}
                            </div>

                            <ul className="space-y-0.5 text-[10px] font-mono text-ide-muted">
                              {msg.appliedLogs.map((log, i) => (
                                <li key={i} className={msg.undone ? 'line-through opacity-60' : ''}>
                                  • {log}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="w-6 h-6 rounded-[2px] bg-ide-elevated border border-ide-border text-ide-muted flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-ide-muted px-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-ide-accent" />
              <span>Consultando especialista Delphi 7...</span>
            </div>
          )}

          {errorText && (
            <div className="p-2.5 rounded-[2px] border border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="break-words">{errorText}</span>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Barra de anexos pendentes + botão + para enviar arquivo */}
        <form
          onSubmit={handleSubmit}
          className="p-2 bg-ide-elevated border-t border-ide-border flex flex-col gap-1.5 shrink-0"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pas,.dfm,.dpr,.dpk,.inc,.txt,.sql,.xml,.json,.csv,.md,.ini,.bat,.html,.htm,.wsdl,.log,.pdf,image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                void handleAddFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />

          {pendingAttachments.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 px-0.5">
              {pendingAttachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-1.5 pl-1.5 pr-1 py-0.5 rounded-[2px] bg-ide-surface border border-ide-border text-[11px] max-w-full"
                >
                  {att.previewUrl ? (
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      className="w-4 h-4 object-cover rounded-[1px] shrink-0"
                    />
                  ) : att.kind === 'text' ? (
                    <FileCode2 className="w-3.5 h-3.5 text-ide-blue shrink-0" />
                  ) : att.mimeType.startsWith('image/') ? (
                    <ImageIcon className="w-3.5 h-3.5 text-ide-accent shrink-0" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-ide-accent shrink-0" />
                  )}
                  <span className="font-mono text-[10px] text-ide-text truncate max-w-[140px]">
                    {att.name}
                  </span>
                  <span className="text-[10px] text-ide-muted shrink-0">
                    {formatBytes(att.sizeBytes)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(att.id)}
                    aria-label={`Remover anexo ${att.name}`}
                    className="p-0.5 rounded-[2px] text-ide-muted hover:text-ide-red hover:bg-ide-elevated cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-end gap-1.5">
            <button
              type="button"
              disabled={isLoading || pendingAttachments.length >= MAX_ATTACHMENTS}
              onClick={() => fileInputRef.current?.click()}
              title="Anexar arquivo (.pas, .dfm, .dpr, .sql, .txt, PDF ou imagem)"
              aria-label="Anexar arquivo para a IA"
              className="w-9 h-9 rounded-[2px] bg-ide-surface border border-ide-border hover:border-ide-accent hover:bg-ide-surface/80 text-ide-text flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>

            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              disabled={isLoading}
              placeholder="Peça para mover, redimensionar, alinhar, adicionar objetos no Form ou tire dúvidas..."
              className="flex-1 resize-none px-2.5 py-1.5 bg-ide-surface border border-ide-border focus:border-ide-accent focus:outline-none rounded-[2px] text-xs text-ide-text placeholder:text-ide-muted"
            />

            <button
              type="submit"
              disabled={isLoading || (!input.trim() && pendingAttachments.length === 0)}
              className="h-9 px-3 bg-[#0A246A] hover:bg-[#14378F] text-white text-xs font-semibold rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0 transition-colors"
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Enviar</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
