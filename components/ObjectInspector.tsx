'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Code2,
  ListTree,
  SlidersHorizontal,
  Trash2,
  Zap,
} from 'lucide-react';
import { PanelHeader } from '@/components/ui/PanelHeader';
import type { DelphiProject, VclComponent } from '@/lib/delphi/types';

interface ObjectInspectorProps {
  project: DelphiProject;
  selectedId: string | null; // null = Form itself
  onSelectId: (id: string | null) => void;
  onUpdateForm: (patch: Partial<DelphiProject>) => void;
  onUpdateComponent: (id: string, patch: Partial<VclComponent>) => void;
  onDeleteComponent: (id: string) => void;
  onBindOrJumpEvent: (compId: string, eventKey: keyof VclComponent['events']) => void;
  isRunning: boolean;
}

const COLOR_PRESETS = [
  { label: 'clBtnFace', hex: '#D4D0C8' },
  { label: 'clWindow', hex: '#FFFFFF' },
  { label: 'clSilver', hex: '#C0C0C0' },
  { label: 'clNavy', hex: '#1E3A8A' },
  { label: 'clBlue', hex: '#2563EB' },
  { label: 'clTeal', hex: '#0F766E' },
  { label: 'clRed', hex: '#DC2626' },
];

const PROPERTY_HINTS: Record<string, string> = {
  Name: 'Nome identificador do componente no código Pascal e no arquivo DFM.',
  Class: 'Classe VCL instanciada em tempo de execução.',
  Caption: 'Texto exibido na barra de título, rótulo ou botão do controle.',
  Text: 'Texto editável contido atualmente no controle.',
  Color: 'Cor de fundo aplicada à superfície do componente.',
  Left: 'Distância em pixels da borda esquerda do formulário pai.',
  Top: 'Distância em pixels da borda superior do formulário pai.',
  Width: 'Largura total do componente em pixels.',
  Height: 'Altura total do componente em pixels.',
  Enabled: 'Define se o controle responde a cliques e entradas do usuário.',
  Visible: 'Controla a visibilidade do componente quando o aplicativo executa.',
  Checked: 'Estado marcado/desmarcado do CheckBox ou RadioButton.',
  Position: 'Valor atual preenchido na barra de progresso (TProgressBar).',
  Max: 'Valor máximo da escala de progresso.',
  'Interval (ms)': 'Intervalo em milissegundos entre disparos do evento OnTimer.',
  DatabaseName: 'Caminho ou alias do banco de dados (.GDB / .FDB / servidor).',
  Connected: 'Indica se a conexão com o servidor de banco está aberta.',
  ConnectionName: 'Nome da configuração de conexão dbExpress (ex.: IBConnection).',
  DriverName: 'Driver dbExpress utilizado (ex.: Interbase, Firebird, MySQL, Oracle).',
  SQLConnection: 'Componente TSQLConnection usado para comunicação com o banco.',
  StoredProcName: 'Nome da Stored Procedure executada pelo componente.',
  CommandText: 'Comando SQL ou instrução executada pelo TSQLDataSet.',
  TableName: 'Nome da tabela associada ao dataset TIBTable ou TSQLTable.',
  Active: 'Define se a transação, consulta SQL ou DataSet está ativo.',
  SQL: 'Instrução SQL executada pelo componente.',
  DataSet: 'Componente DataSet (TIB*, TSQL*, TClientDataSet) ligado a este componente.',
  AutoEdit: 'Entra automaticamente em modo de edição quando controles vinculados são alterados.',
  ProviderName: 'Nome do TDataSetProvider ou TXMLTransformProvider de origem.',
  FileName: 'Arquivo XML/CDS/Log associado ao componente.',
  DataSource: 'Componente TDataSource que alimenta este controle visual de dados.',
  DataField: 'Nome da coluna/campo da tabela vinculada (ex.: NOME, CIDADE).',
  ReadOnly: 'Impede edição direta do conteúdo pelo usuário em tempo de execução.',
  Lines: 'Linhas de texto exibidas dentro do TMemo ou TDBMemo.',
  Items: 'Lista de opções disponíveis no controle.',
  Title: 'Título exibido na janela do diálogo.',
  Filter: 'Máscara de filtro de arquivos (ex.: Texto (*.txt)|*.txt).',
  DefaultExt: 'Extensão padrão adicionada automaticamente ao arquivo.',
  InitialDir: 'Diretório inicial aberto pelo diálogo de arquivo.',
  FindText: 'Texto padrão preenchido na busca do TFindDialog/TReplaceDialog.',
  ReplaceText: 'Texto de substituição padrão do TReplaceDialog.',
  'Font.Size': 'Tamanho da fonte em pontos selecionada no TFontDialog.',
  ServerName: 'Nome COM/DataSnap do servidor de aplicação remoto (RemoteDataModule).',
  Host: 'Endereço IP ou hostname do servidor DataSnap (scktsrvr.exe).',
  Port: 'Porta TCP do servidor DataSnap Socket (padrão 211).',
  URL: 'URL HTTP/HTTPS do gateway DataSnap Web (httpsrvr.dll).',
  ComputerName: 'Nome da máquina DCOM na rede onde o servidor está registrado.',
  ObjectBroker: 'TSimpleObjectBroker usado para balanceamento/resolução de servidores.',
  Connection: 'Conexão DataSnap (DCOM/Socket/Web/Local) gerenciada pelo broker.',
  ParentConnection: 'Conexão DataSnap pai compartilhada pelo TSharedConnection.',
  ChildName: 'Nome do RemoteDataModule filho exposto pela conexão pai.',
  Servers: 'Lista de servidores configurados no TSimpleObjectBroker.',
  AliasName: 'Nome do alias BDE configurado no BDE Administrator (ex.: DBDEMOS).',
  SessionName: 'Nome da sessão BDE responsável pelo isolamento de conexões.',
  Source: 'DataSet de origem usado pelo TBatchMove.',
  Destination: 'DataSet de destino usado pelo TBatchMove.',
  Mode: 'Modo de operação em lote do TBatchMove (batAppend, batUpdate, batCopy).',
  DataSetField: 'Campo DataSet pai ligado ao TNestedTable.',
  ConnectionString: 'String de conexão OLE DB / ODBC do TADOConnection.',
  CommandType: 'Tipo de comando executado pelo TADOCommand ou TADODataSet.',
  ProcedureName: 'Nome da Stored Procedure executada pelo TADOStoredProc.',
  Tabs: 'Rótulos das abas exibidas no TTabSet.',
  Pages: 'Nomes das páginas contidas no TTabbedNotebook ou TNotebook.',
  TabIndex: 'Índice da aba selecionada atualmente (base 0).',
  PageIndex: 'Índice da página ativa atualmente (base 0).',
  Sections: 'Títulos das colunas do componente THeader.',
  Directory: 'Diretório exibido pelo TFileListBox ou TDirectoryListBox.',
  Mask: 'Máscara de filtragem de arquivos (ex.: *.*, *.pas).',
  Drive: 'Letra da unidade de disco selecionada (ex.: C).',
  DdeService: 'Nome do serviço/aplicativo DDE remoto (ex.: Excel).',
  DdeTopic: 'Tópico da conversação DDE aberta pelo cliente.',
  DdeConv: 'Componente TDDEClientConv associado a este item.',
  DdeItem: 'Identificador do item DDE monitorado (ex.: L1C1).',
  ServerConv: 'Componente TDDEServerConv que publica este item.',
  Progress: 'Valor atual exibido no TGauge.',
  MinValue: 'Valor mínimo permitido pelo TGauge ou TSpinEdit.',
  MaxValue: 'Valor máximo permitido pelo TGauge ou TSpinEdit.',
  Kind: 'Estilo de desenho do TGauge (gkPie, gkNeedle, gkHorizontalBar, gkVerticalBar, gkText).',
  ForeColor: 'Cor principal do preenchimento/agulha do TGauge.',
  ShowText: 'Exibe ou oculta o percentual numérico no centro do TGauge.',
  ForegroundIndex: 'Índice da cor de primeiro plano selecionada no TColorGrid (0..15).',
  BackgroundIndex: 'Índice da cor de fundo selecionada no TColorGrid (0..15).',
  GridOrdering: 'Disposição das 16 células do TColorGrid (go4x4, go8x2, go2x8, go16x1, go1x16).',
  Value: 'Valor numérico atual do TSpinEdit.',
  Increment: 'Passo de incremento/decremento dos botões do TSpinEdit.',
  CalendarDate: 'Data selecionada no TCalendar (formato YYYY-MM-DD).',
  Root: 'Pasta raiz exibida pelos controles Windows Shell (ex.: rfDesktop, C:\\Dados).',
  Path: 'Caminho atual selecionado no controle Shell.',
  WatchSubTree: 'Monitora recursivamente alterações em subpastas no TShellChangeNotifier.',
  ChartType: 'Tipo de gráfico exibido pelo controle ActiveX (barras, linhas, pizza).',
  TitleText: 'Título exibido no topo do TVtChart.',
  ShowGridLines: 'Exibe linhas de grade na planilha TF1Book.',
  GraphTitle: 'Título principal do gráfico TGraph.',
  GraphType: 'Código numérico do estilo de gráfico no TGraph.',
  uiMode: 'Modo da interface de controles do Windows Media Player (full, mini, none).',
  Movie: 'Arquivo .SWF carregado no TShockwaveFlash.',
  Playing: 'Indica se a reprodução ActiveX está ativa.',
  Loop: 'Repete a animação Flash continuamente.',
  src: 'Caminho do documento PDF exibido no TAcroPDF.',
  ShowToolbar: 'Exibe a barra de ferramentas superior do Adobe PDF.',
  Language: 'Engine de script usada pelo TScriptControl (VBScript ou JScript).',
  Code: 'Código-fonte do script executado pelo TScriptControl.',
  DefaultPort: 'Porta TCP/UDP padrão em que o servidor Indy escuta conexões.',
  Username: 'Nome de usuário usado na autenticação FTP/SMTP/POP3.',
  Passive: 'Habilita o modo passivo (PASV) nas transferências TIdFTP.',
  AllowCookies: 'Aceita e gerencia cookies HTTP automaticamente no TIdHTTP.',
  IdleTimeOut: 'Tempo limite em ms para processamento de mensagens no TIdAntiFreeze.',
  OnlyWhenIdle: 'Processa mensagens apenas quando a aplicação estiver ociosa.',
  ServerSoftware: 'Cabeçalho Server enviado pelo TIdHTTPServer.',
  AddressBar: 'Exibe a barra de endereço no componente TWebBrowser.',
  HTMLFile: 'Arquivo HTML de template carregado pelo TPageProducer.',
  HTMLDoc: 'Conteúdo HTML do template processado pelo TPageProducer.',
  XML: 'Conteúdo XML carregado no componente TXMLDocument.',
  Actions: 'Rotas HTTP configuradas no TWebDispatcher.',
  WSDLLocation: 'Caminho ou URL do arquivo WSDL consumido pelo THTTPRIO.',
  Service: 'Nome do serviço WSDL selecionado no THTTPRIO.',
  SoapAction: 'Cabeçalho SOAPAction enviado na requisição THTTPReqResp.',
  Encoding: 'Codificação XML usada pelo TOPToSoapDomConvert (ex.: utf-8).',
  Converter: 'Componente TOPToSoapDomConvert usado pelo THTTPSoapPascalInvoker.',
  Dispatcher: 'Componente THTTPSoapPascalInvoker ligado ao THTTPSoapDispatcher.',
  TargetNamespace: 'Namespace alvo publicado no WSDL pelo TWSDLHTMLPublish.',
  SOAPServerIID: 'Interface remota SOAP utilizada pelo TSoapConnection.',
  UseUTF8InHeader: 'Envia cabeçalhos HTTP codificados em UTF-8 no THTTPReqResp.',
  UserName: 'Nome de usuário para autenticação HTTP básica no THTTPReqResp.',
  ProjectFile: 'Arquivo .RAV carregado pelo componente TRvProject.',
  Engine: 'Componente TRvSystem utilizado como motor de saída do TRvProject.',
  TitlePreview: 'Título exibido na janela de pré-visualização do TRvSystem.',
  TitleSetup: 'Título exibido na caixa de diálogo de configuração do TRvSystem.',
  DefaultDest: 'Destino padrão de saída do TRvSystem (rdPreview, rdPrinter ou rdFile).',
  OutputFileName: 'Caminho do arquivo gerado pelo renderizador Rave (PDF/HTML/RTF/TXT).',
  ZoomFactor: 'Fator percentual de zoom do TRvRenderPreview.',
  ReportTitle: 'Título principal do relatório QuickReport.',
  BandType: 'Função estrutural da banda no QuickReport (rbTitle, rbDetail, etc.).',
  Master: 'Relatório ou banda mestre vinculada ao TQRSubDetail.',
  FooterBand: 'Banda de rodapé associada ao agrupamento TQRGroup.',
  Expression: 'Expressão de agrupamento ou cálculo (SUM, COUNT, IF) no QuickReport.',
  Data: 'Tipo de informação automática exibida pelo TQRSysData.',
  Shape: 'Forma geométrica desenhada pelo TQRShape.',
  Zoom: 'Percentual de ampliação do visualizador TQRPreview.',
  Reports: 'Lista de relatórios TQuickRep combinados pelo TQRCompositeReport.',
  ShowProgress: 'Exibe barra de progresso durante a geração do relatório.',
  Unit: 'Arquivo .PAS associado a este formulário.',
};

const IDENTIFIER_REGEX = /^[A-Za-z_]\w*$/;

const INPUT_CLASS =
  'w-full bg-transparent border border-transparent focus:border-ide-accent focus:bg-ide-surface px-1 py-0.5 text-[11px] text-ide-text transition-colors focus:outline-none disabled:opacity-50';

function ValidatedNameInput({
  value,
  disabled,
  takenNamesLower,
  onCommit,
}: {
  value: string;
  disabled: boolean;
  takenNamesLower: Set<string>;
  onCommit: (nextName: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);

  const validate = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed || !IDENTIFIER_REGEX.test(trimmed)) {
      return 'Use identificador Pascal válido (ex.: Edit1, Btn_OK).';
    }
    if (takenNamesLower.has(trimmed.toLowerCase())) {
      return `O nome "${trimmed}" já está em uso neste formulário.`;
    }
    return null;
  };

  const tryCommit = () => {
    const trimmed = draft.trim();
    if (trimmed === value) {
      setError(null);
      return;
    }
    const err = validate(trimmed);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    onCommit(trimmed);
  };

  return (
    <div className="space-y-1">
      <input
        type="text"
        disabled={disabled}
        value={draft}
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          if (error) setError(validate(next));
        }}
        onBlur={tryCommit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            tryCommit();
          } else if (e.key === 'Escape') {
            setDraft(value);
            setError(null);
          }
        }}
        className={`w-full px-1 py-0.5 text-[11px] focus:outline-none transition-colors disabled:opacity-50 ${
          error
            ? 'bg-ide-red/15 text-ide-red border border-ide-red/60'
            : 'bg-transparent text-ide-text border border-transparent focus:border-ide-accent focus:bg-ide-surface'
        }`}
      />
      {error && <div className="text-[10px] font-sans text-ide-red leading-tight">{error}</div>}
    </div>
  );
}

function NumericDraftInput({
  value,
  disabled,
  min,
  max,
  fallback,
  onCommit,
}: {
  value: number;
  disabled: boolean;
  min?: number;
  max?: number;
  fallback: number;
  onCommit: (num: number) => void;
}) {
  const [draft, setDraft] = useState(String(Math.round(value)));

  const commit = () => {
    const trimmed = draft.trim();
    const parsed = trimmed === '' ? NaN : Number(trimmed);
    let next = Number.isFinite(parsed) ? Math.round(parsed) : fallback;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    setDraft(String(next));
    if (next !== Math.round(value)) {
      onCommit(next);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      disabled={disabled}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commit();
        } else if (e.key === 'Escape') {
          setDraft(String(Math.round(value)));
        }
      }}
      className={`${INPUT_CLASS} tabular-nums`}
    />
  );
}

export default function ObjectInspector({
  project,
  selectedId,
  onSelectId,
  onUpdateForm,
  onUpdateComponent,
  onDeleteComponent,
  onBindOrJumpEvent,
  isRunning,
}: ObjectInspectorProps) {
  const [tab, setTab] = useState<'properties' | 'events'>('properties');
  const [focusedProp, setFocusedProp] = useState<string>('Name');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const selectedComp = selectedId
    ? project.components.find((c) => c.id === selectedId) ?? null
    : null;

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const renderGroupHeader = (groupTitle: string) => {
    const isCollapsed = Boolean(collapsedGroups[groupTitle]);
    return (
      <tr key={`grp-${groupTitle}`} className="bg-ide-elevated/85 border-b border-ide-border">
        <td colSpan={2} className="p-0">
          <button
            type="button"
            onClick={() => toggleGroup(groupTitle)}
            className="w-full px-2 py-1 flex items-center gap-1 text-[11px] font-semibold text-ide-text hover:bg-ide-elevated cursor-pointer text-left"
          >
            {isCollapsed ? (
              <ChevronRight className="w-3 h-3 text-ide-muted shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 text-ide-muted shrink-0" />
            )}
            <span>{groupTitle}</span>
          </button>
        </td>
      </tr>
    );
  };

  const renderRow = (label: string, control: React.ReactNode) => {
    const isFocused = focusedProp === label;
    return (
      <tr
        key={label}
        onClick={() => setFocusedProp(label)}
        onFocus={() => setFocusedProp(label)}
        className={`border-b border-ide-border/60 transition-colors ${
          isFocused ? 'bg-ide-accent/10' : 'hover:bg-ide-elevated/50'
        }`}
      >
        <td
          className={`w-[44%] px-2.5 py-1 text-[11px] border-r border-ide-border/70 truncate align-top ${
            isFocused ? 'font-semibold text-ide-accent' : 'text-ide-text'
          }`}
        >
          {label}
        </td>
        <td className="px-1.5 py-0.5 text-[11px] text-ide-text font-mono">{control}</td>
      </tr>
    );
  };

  const takenForForm = new Set([
    project.formClass.toLowerCase(),
    ...project.components.map((c) => c.name.toLowerCase()),
  ]);

  const takenForComp = selectedComp
    ? new Set([
        project.formName.toLowerCase(),
        project.formClass.toLowerCase(),
        ...project.components
          .filter((c) => c.id !== selectedComp.id)
          .map((c) => c.name.toLowerCase()),
      ])
    : new Set<string>();

  return (
    <aside className="bg-ide-surface flex-1 flex flex-col overflow-hidden min-h-[240px] lg:min-h-0">
      <PanelHeader
        title="Object Inspector"
        icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
        actions={
          selectedComp &&
          !isRunning && (
            <button
              type="button"
              onClick={() => onDeleteComponent(selectedComp.id)}
              title="Remover componente selecionado"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-ide-red hover:bg-ide-red/15 rounded-[2px] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Excluir</span>
            </button>
          )
        }
      />

      {/* Seletor de componente */}
      <div className="p-1 border-b border-ide-border bg-ide-elevated/50 shrink-0">
        <div className="relative flex items-center">
          <select
            aria-label="Selecionar componente no Object Inspector"
            value={selectedId ?? '__form__'}
            onChange={(e) => onSelectId(e.target.value === '__form__' ? null : e.target.value)}
            className="appearance-none w-full h-5 text-[10px] font-mono bg-ide-surface border border-ide-border rounded-[2px] pl-1.5 pr-6 py-0 text-ide-text hover:border-ide-border-strong focus:outline-none cursor-pointer"
          >
            <option value="__form__">
              {project.formName}: {project.formClass}
            </option>
            {project.components.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}: {c.type}
              </option>
            ))}
          </select>
          <ChevronDown className="w-2.5 h-2.5 text-ide-muted absolute right-1.5 pointer-events-none" />
        </div>
      </div>

      {/* Abas clássicas Properties / Events */}
      <div className="px-1 pt-0.5 bg-ide-elevated border-b border-ide-border flex items-center gap-0.5 text-[10px] shrink-0">
        <button
          type="button"
          onClick={() => setTab('properties')}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-t border-t border-x transition-colors cursor-pointer ${
            tab === 'properties'
              ? 'bg-ide-surface border-ide-border text-ide-text font-semibold -mb-px'
              : 'border-transparent text-ide-muted hover:text-ide-text'
          }`}
        >
          <ListTree className="w-2.5 h-2.5 text-ide-accent" />
          <span>Properties</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('events')}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-t border-t border-x transition-colors cursor-pointer ${
            tab === 'events'
              ? 'bg-ide-surface border-ide-border text-ide-text font-semibold -mb-px'
              : 'border-transparent text-ide-muted hover:text-ide-text'
          }`}
        >
          <Zap className="w-2.5 h-2.5 text-ide-amber" />
          <span>Events</span>
        </button>
      </div>

      {/* Grade de Propriedades agrupada como na Figura 8.2 */}
      <div className="flex-1 overflow-y-auto bg-ide-surface">
        {tab === 'properties' ? (
          <table className="w-full border-collapse table-fixed">
            <tbody>
              {!selectedComp ? (
                <>
                  {renderGroupHeader('Identificação')}
                  {!collapsedGroups['Identificação'] && (
                    <>
                      {renderRow(
                        'Name',
                        <ValidatedNameInput
                          key={`form-name-${project.id}-${project.formName}`}
                          value={project.formName}
                          disabled={isRunning}
                          takenNamesLower={takenForForm}
                          onCommit={(nextName) => onUpdateForm({ formName: nextName })}
                        />
                      )}
                      {renderRow('Unit', <span className="text-ide-muted">{project.unitName}.pas</span>)}
                    </>
                  )}

                  {renderGroupHeader('Aparência')}
                  {!collapsedGroups['Aparência'] && (
                    <>
                      {renderRow(
                        'Caption',
                        <input
                          type="text"
                          disabled={isRunning}
                          value={project.formCaption}
                          onChange={(e) => onUpdateForm({ formCaption: e.target.value })}
                          className={INPUT_CLASS}
                        />
                      )}
                      {renderRow(
                        'Color',
                        <select
                          disabled={isRunning}
                          value={project.formColor}
                          onChange={(e) => onUpdateForm({ formColor: e.target.value })}
                          className={`${INPUT_CLASS} cursor-pointer`}
                        >
                          {COLOR_PRESETS.map((cp) => (
                            <option key={cp.hex} value={cp.hex}>
                              {cp.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </>
                  )}

                  {renderGroupHeader('Layout')}
                  {!collapsedGroups['Layout'] && (
                    <>
                      {renderRow(
                        'Width',
                        <NumericDraftInput
                          key={`form-width-${project.id}-${project.formWidth}`}
                          value={project.formWidth}
                          disabled={isRunning}
                          min={280}
                          max={960}
                          fallback={520}
                          onCommit={(num) => onUpdateForm({ formWidth: num })}
                        />
                      )}
                      {renderRow(
                        'Height',
                        <NumericDraftInput
                          key={`form-height-${project.id}-${project.formHeight}`}
                          value={project.formHeight}
                          disabled={isRunning}
                          min={220}
                          max={720}
                          fallback={360}
                          onCommit={(num) => onUpdateForm({ formHeight: num })}
                        />
                      )}
                    </>
                  )}
                </>
              ) : (
                <>
                  {renderGroupHeader('Identificação')}
                  {!collapsedGroups['Identificação'] && (
                    <>
                      {renderRow(
                        'Name',
                        <ValidatedNameInput
                          key={`comp-name-${project.id}-${selectedComp.id}-${selectedComp.name}`}
                          value={selectedComp.name}
                          disabled={isRunning}
                          takenNamesLower={takenForComp}
                          onCommit={(nextName) => onUpdateComponent(selectedComp.id, { name: nextName })}
                        />
                      )}
                      {renderRow('Class', <span className="text-ide-accent">{selectedComp.type}</span>)}
                    </>
                  )}

                  {renderGroupHeader('Aparência')}
                  {!collapsedGroups['Aparência'] && (
                    <>
                      {selectedComp.caption !== undefined &&
                        selectedComp.type !== 'TRvSystem' &&
                        renderRow(
                          'Caption',
                          <input
                            type="text"
                            disabled={isRunning}
                            value={selectedComp.caption}
                            onChange={(e) =>
                              onUpdateComponent(selectedComp.id, { caption: e.target.value })
                            }
                            className={INPUT_CLASS}
                          />
                        )}
                      {selectedComp.text !== undefined &&
                        selectedComp.type !== 'TQRGroup' &&
                        selectedComp.type !== 'TQRExpr' &&
                        renderRow(
                          'Text',
                          <input
                            type="text"
                            disabled={isRunning}
                            value={selectedComp.text}
                            onChange={(e) =>
                              onUpdateComponent(selectedComp.id, { text: e.target.value })
                            }
                            className={INPUT_CLASS}
                          />
                        )}
                      {selectedComp.color !== undefined &&
                        renderRow(
                          'Color',
                          <select
                            disabled={isRunning}
                            value={selectedComp.color}
                            onChange={(e) =>
                              onUpdateComponent(selectedComp.id, { color: e.target.value })
                            }
                            className={`${INPUT_CLASS} cursor-pointer`}
                          >
                            {COLOR_PRESETS.map((cp) => (
                              <option key={cp.hex} value={cp.hex}>
                                {cp.label}
                              </option>
                            ))}
                          </select>
                        )}
                      {(selectedComp.type === 'TListBox' ||
                        selectedComp.type === 'TComboBox' ||
                        selectedComp.type === 'TMemo' ||
                        selectedComp.type === 'TDBListBox' ||
                        selectedComp.type === 'TDBComboBox' ||
                        selectedComp.type === 'TDBLookupComboBox' ||
                        selectedComp.type === 'TDBRadioGroup' ||
                        selectedComp.type === 'TDBMemo') &&
                        renderRow(
                          selectedComp.type === 'TMemo' || selectedComp.type === 'TDBMemo'
                            ? 'Lines'
                            : 'Items',
                          <textarea
                            rows={3}
                            disabled={isRunning}
                            value={
                              (selectedComp.type === 'TMemo' || selectedComp.type === 'TDBMemo'
                                ? selectedComp.lines
                                : selectedComp.items
                              )?.join('\n') ?? ''
                            }
                            onChange={(e) => {
                              const arr = e.target.value.split('\n');
                              if (
                                selectedComp.type === 'TMemo' ||
                                selectedComp.type === 'TDBMemo'
                              ) {
                                onUpdateComponent(selectedComp.id, { lines: arr });
                              } else {
                                onUpdateComponent(selectedComp.id, { items: arr });
                              }
                            }}
                            className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                          />
                        )}
                    </>
                  )}

                  {renderGroupHeader('Layout')}
                  {!collapsedGroups['Layout'] && (
                    <>
                      {renderRow(
                        'Left',
                        <NumericDraftInput
                          key={`comp-left-${selectedComp.id}-${selectedComp.left}`}
                          value={selectedComp.left}
                          disabled={isRunning}
                          min={0}
                          max={2000}
                          fallback={0}
                          onCommit={(num) => onUpdateComponent(selectedComp.id, { left: num })}
                        />
                      )}
                      {renderRow(
                        'Top',
                        <NumericDraftInput
                          key={`comp-top-${selectedComp.id}-${selectedComp.top}`}
                          value={selectedComp.top}
                          disabled={isRunning}
                          min={0}
                          max={2000}
                          fallback={0}
                          onCommit={(num) => onUpdateComponent(selectedComp.id, { top: num })}
                        />
                      )}
                      {renderRow(
                        'Width',
                        <NumericDraftInput
                          key={`comp-width-${selectedComp.id}-${selectedComp.width}`}
                          value={selectedComp.width}
                          disabled={isRunning}
                          min={16}
                          max={2000}
                          fallback={80}
                          onCommit={(num) => onUpdateComponent(selectedComp.id, { width: num })}
                        />
                      )}
                      {renderRow(
                        'Height',
                        <NumericDraftInput
                          key={`comp-height-${selectedComp.id}-${selectedComp.height}`}
                          value={selectedComp.height}
                          disabled={isRunning}
                          min={16}
                          max={2000}
                          fallback={24}
                          onCommit={(num) => onUpdateComponent(selectedComp.id, { height: num })}
                        />
                      )}
                    </>
                  )}

                  {renderGroupHeader('Comportamento')}
                  {!collapsedGroups['Comportamento'] && (
                    <>
                      {selectedComp.checked !== undefined &&
                        renderRow(
                          'Checked',
                          <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                            <input
                              type="checkbox"
                              disabled={isRunning}
                              checked={selectedComp.checked}
                              onChange={(e) =>
                                onUpdateComponent(selectedComp.id, { checked: e.target.checked })
                              }
                              className="accent-ide-accent"
                            />
                            <span>{selectedComp.checked ? 'True' : 'False'}</span>
                          </label>
                        )}
                      {selectedComp.type === 'TProgressBar' && (
                        <>
                          {renderRow(
                            'Position',
                            <NumericDraftInput
                              key={`comp-pos-${selectedComp.id}-${selectedComp.position ?? 0}`}
                              value={selectedComp.position ?? 0}
                              disabled={isRunning}
                              min={0}
                              max={selectedComp.max ?? 100}
                              fallback={0}
                              onCommit={(num) => onUpdateComponent(selectedComp.id, { position: num })}
                            />
                          )}
                          {renderRow(
                            'Max',
                            <NumericDraftInput
                              key={`comp-max-${selectedComp.id}-${selectedComp.max ?? 100}`}
                              value={selectedComp.max ?? 100}
                              disabled={isRunning}
                              min={1}
                              max={1000000}
                              fallback={100}
                              onCommit={(num) => onUpdateComponent(selectedComp.id, { max: num })}
                            />
                          )}
                        </>
                      )}
                      {selectedComp.type === 'TTimer' &&
                        renderRow(
                          'Interval (ms)',
                          <NumericDraftInput
                            key={`comp-int-${selectedComp.id}-${selectedComp.interval ?? 1000}`}
                            value={selectedComp.interval ?? 1000}
                            disabled={isRunning}
                            min={100}
                            max={3600000}
                            fallback={1000}
                            onCommit={(num) => onUpdateComponent(selectedComp.id, { interval: num })}
                          />
                        )}
                      {renderRow(
                        'Enabled',
                        <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                          <input
                            type="checkbox"
                            disabled={isRunning}
                            checked={selectedComp.enabled}
                            onChange={(e) =>
                              onUpdateComponent(selectedComp.id, { enabled: e.target.checked })
                            }
                            className="accent-ide-accent"
                          />
                          <span>{selectedComp.enabled ? 'True' : 'False'}</span>
                        </label>
                      )}
                      {renderRow(
                        'Visible',
                        <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                          <input
                            type="checkbox"
                            disabled={isRunning}
                            checked={selectedComp.visible}
                            onChange={(e) =>
                              onUpdateComponent(selectedComp.id, { visible: e.target.checked })
                            }
                            className="accent-ide-accent"
                          />
                          <span>{selectedComp.visible ? 'True' : 'False'}</span>
                        </label>
                      )}
                    </>
                  )}

                  {selectedComp.type.startsWith('TIB') && (
                    <>
                      {renderGroupHeader('InterBase Express')}
                      {!collapsedGroups['InterBase Express'] && (
                        <>
                          {selectedComp.type === 'TIBDatabase' && (
                            <>
                              {renderRow(
                                'DatabaseName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.databaseName ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      databaseName: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'Connected',
                                <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    disabled={isRunning}
                                    checked={Boolean(selectedComp.connected)}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        connected: e.target.checked,
                                      })
                                    }
                                    className="accent-ide-accent"
                                  />
                                  <span>{selectedComp.connected ? 'True' : 'False'}</span>
                                </label>
                              )}
                            </>
                          )}
                          {selectedComp.type === 'TIBTable' &&
                            renderRow(
                              'TableName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.tableName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { tableName: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {(selectedComp.type === 'TIBTransaction' ||
                            selectedComp.type === 'TIBTable' ||
                            selectedComp.type === 'TIBQuery' ||
                            selectedComp.type === 'TIBDataSet' ||
                            selectedComp.type === 'TIBStoredProc') &&
                            renderRow(
                              'Active',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.active)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { active: e.target.checked })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.active ? 'True' : 'False'}</span>
                              </label>
                            )}
                          {(selectedComp.type === 'TIBQuery' ||
                            selectedComp.type === 'TIBDataSet' ||
                            selectedComp.type === 'TIBSQL' ||
                            selectedComp.type === 'TIBUpdateSQL') &&
                            renderRow(
                              'SQL',
                              <textarea
                                rows={3}
                                disabled={isRunning}
                                value={(selectedComp.sql ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    sql: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                              />
                            )}
                        </>
                      )}
                    </>
                  )}

                  {(selectedComp.type === 'TDataSource' ||
                    selectedComp.type === 'TClientDataSet' ||
                    selectedComp.type === 'TDataSetProvider' ||
                    selectedComp.type.startsWith('TXMLTransform')) && (
                    <>
                      {renderGroupHeader('Data Access')}
                      {!collapsedGroups['Data Access'] && (
                        <>
                          {(selectedComp.type === 'TDataSource' ||
                            selectedComp.type === 'TDataSetProvider') &&
                            renderRow(
                              'DataSet',
                              <select
                                disabled={isRunning}
                                value={selectedComp.dataSet ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    dataSet: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhum)</option>
                                {project.components
                                  .filter(
                                    (c) =>
                                      c.type === 'TIBTable' ||
                                      c.type === 'TIBQuery' ||
                                      c.type === 'TIBDataSet' ||
                                      c.type === 'TIBStoredProc' ||
                                      c.type === 'TSQLDataSet' ||
                                      c.type === 'TSQLQuery' ||
                                      c.type === 'TSQLStoredProc' ||
                                      c.type === 'TSQLTable' ||
                                      c.type === 'TTable' ||
                                      c.type === 'TQuery' ||
                                      c.type === 'TStoredProc' ||
                                      c.type === 'TNestedTable' ||
                                      c.type === 'TADODataSet' ||
                                      c.type === 'TADOTable' ||
                                      c.type === 'TADOQuery' ||
                                      c.type === 'TADOStoredProc' ||
                                      c.type === 'TClientDataSet'
                                  )
                                  .map((ds) => (
                                    <option key={ds.id} value={ds.name}>
                                      {ds.name} ({ds.type})
                                    </option>
                                  ))}
                              </select>
                            )}
                          {selectedComp.type === 'TDataSource' &&
                            renderRow(
                              'AutoEdit',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={selectedComp.autoEdit ?? true}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      autoEdit: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.autoEdit ?? true ? 'True' : 'False'}</span>
                              </label>
                            )}
                          {selectedComp.type === 'TClientDataSet' &&
                            renderRow(
                              'Active',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.active)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      active: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.active ? 'True' : 'False'}</span>
                              </label>
                            )}
                          {(selectedComp.type === 'TClientDataSet' ||
                            selectedComp.type === 'TXMLTransformClient') &&
                            renderRow(
                              'ProviderName',
                              <select
                                disabled={isRunning}
                                value={selectedComp.providerName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    providerName: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhum)</option>
                                {project.components
                                  .filter(
                                    (c) =>
                                      c.type === 'TDataSetProvider' ||
                                      c.type === 'TXMLTransformProvider'
                                  )
                                  .map((prov) => (
                                    <option key={prov.id} value={prov.name}>
                                      {prov.name} ({prov.type})
                                    </option>
                                  ))}
                              </select>
                            )}
                          {(selectedComp.type === 'TClientDataSet' ||
                            selectedComp.type === 'TXMLTransform' ||
                            selectedComp.type === 'TXMLTransformProvider') &&
                            renderRow(
                              'FileName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.fileName ?? ''}
                                placeholder="Ex.: dados.xml"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    fileName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                        </>
                      )}
                    </>
                  )}

                  {selectedComp.type.startsWith('TDB') && (
                    <>
                      {renderGroupHeader('Data Controls')}
                      {!collapsedGroups['Data Controls'] && (
                        <>
                          {renderRow(
                            'DataSource',
                            <select
                              disabled={isRunning}
                              value={selectedComp.dataSource ?? ''}
                              onChange={(e) =>
                                onUpdateComponent(selectedComp.id, {
                                  dataSource: e.target.value,
                                })
                              }
                              className={`${INPUT_CLASS} cursor-pointer`}
                            >
                              <option value="">(nenhum)</option>
                              {project.components
                                .filter((c) => c.type === 'TDataSource')
                                .map((ds) => (
                                  <option key={ds.id} value={ds.name}>
                                    {ds.name} (TDataSource)
                                  </option>
                                ))}
                            </select>
                          )}
                          {selectedComp.type !== 'TDBGrid' &&
                            selectedComp.type !== 'TDBNavigator' &&
                            renderRow(
                              'DataField',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.dataField ?? ''}
                                placeholder="Ex.: NOME"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    dataField: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {(selectedComp.type === 'TDBGrid' ||
                            selectedComp.type === 'TDBEdit' ||
                            selectedComp.type === 'TDBMemo') &&
                            renderRow(
                              'ReadOnly',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.readOnly)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      readOnly: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.readOnly ? 'True' : 'False'}</span>
                              </label>
                            )}
                        </>
                      )}
                    </>
                  )}

                  {selectedComp.type.startsWith('TSQL') && (
                    <>
                      {renderGroupHeader('dbExpress')}
                      {!collapsedGroups['dbExpress'] && (
                        <>
                          {selectedComp.type === 'TSQLConnection' && (
                            <>
                              {renderRow(
                                'ConnectionName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.connectionName ?? ''}
                                  placeholder="Ex.: IBConnection"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      connectionName: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'DriverName',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.driverName ?? 'Interbase'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      driverName: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  {['Interbase', 'Firebird', 'MySQL', 'Oracle', 'MSSQL', 'Informix', 'DB2'].map(
                                    (drv) => (
                                      <option key={drv} value={drv}>
                                        {drv}
                                      </option>
                                    )
                                  )}
                                </select>
                              )}
                              {renderRow(
                                'DatabaseName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.databaseName ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      databaseName: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'Connected',
                                <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    disabled={isRunning}
                                    checked={Boolean(selectedComp.connected)}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        connected: e.target.checked,
                                      })
                                    }
                                    className="accent-ide-accent"
                                  />
                                  <span>{selectedComp.connected ? 'True' : 'False'}</span>
                                </label>
                              )}
                            </>
                          )}

                          {selectedComp.type !== 'TSQLConnection' &&
                            renderRow(
                              'SQLConnection',
                              <select
                                disabled={isRunning}
                                value={selectedComp.sqlConnection ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    sqlConnection: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhum)</option>
                                {project.components
                                  .filter((c) => c.type === 'TSQLConnection')
                                  .map((conn) => (
                                    <option key={conn.id} value={conn.name}>
                                      {conn.name} (TSQLConnection)
                                    </option>
                                  ))}
                              </select>
                            )}

                          {selectedComp.type === 'TSQLTable' &&
                            renderRow(
                              'TableName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.tableName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { tableName: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TSQLStoredProc' &&
                            renderRow(
                              'StoredProcName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.storedProcName ?? ''}
                                placeholder="Ex.: SP_CLIENTES"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    storedProcName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {(selectedComp.type === 'TSQLDataSet' ||
                            selectedComp.type === 'TSQLQuery') &&
                            renderRow(
                              selectedComp.type === 'TSQLDataSet' ? 'CommandText' : 'SQL',
                              <textarea
                                rows={3}
                                disabled={isRunning}
                                value={(selectedComp.sql ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    sql: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                              />
                            )}

                          {selectedComp.type === 'TSQLMonitor' &&
                            renderRow(
                              'FileName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.fileName ?? ''}
                                placeholder="Ex.: dbxtrace.log"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    fileName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type !== 'TSQLConnection' &&
                            renderRow(
                              'Active',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.active)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { active: e.target.checked })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.active ? 'True' : 'False'}</span>
                              </label>
                            )}
                        </>
                      )}
                    </>
                  )}

                  {selectedComp.type.endsWith('Dialog') && (
                    <>
                      {renderGroupHeader('Dialogs')}
                      {!collapsedGroups['Dialogs'] && (
                        <>
                          {(selectedComp.type === 'TOpenDialog' ||
                            selectedComp.type === 'TSaveDialog' ||
                            selectedComp.type === 'TOpenPictureDialog' ||
                            selectedComp.type === 'TSavePictureDialog') && (
                            <>
                              {renderRow(
                                'Title',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.title ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { title: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'Filter',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.filter ?? ''}
                                  placeholder="Todos (*.*)|*.*"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { filter: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'DefaultExt',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.defaultExt ?? ''}
                                  placeholder="txt"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { defaultExt: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'InitialDir',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.initialDir ?? ''}
                                  placeholder="C:\\Dados"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { initialDir: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'FileName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.fileName ?? ''}
                                  placeholder="Ex.: documento.txt"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { fileName: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TFontDialog' &&
                            renderRow(
                              'Font.Size',
                              <NumericDraftInput
                                key={`comp-fsize-${selectedComp.id}-${selectedComp.font?.size ?? 8}`}
                                value={selectedComp.font?.size ?? 8}
                                disabled={isRunning}
                                min={6}
                                max={72}
                                fallback={8}
                                onCommit={(num) =>
                                  onUpdateComponent(selectedComp.id, {
                                    font: {
                                      name: selectedComp.font?.name || 'MS Sans Serif',
                                      color: selectedComp.font?.color || '#000000',
                                      ...selectedComp.font,
                                      size: num,
                                    },
                                  })
                                }
                              />
                            )}

                          {(selectedComp.type === 'TFindDialog' ||
                            selectedComp.type === 'TReplaceDialog') &&
                            renderRow(
                              'FindText',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.findText ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { findText: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TReplaceDialog' &&
                            renderRow(
                              'ReplaceText',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.replaceText ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { replaceText: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                        </>
                      )}
                    </>
                  )}

                  {(selectedComp.type === 'TDCOMConnection' ||
                    selectedComp.type === 'TSocketConnection' ||
                    selectedComp.type === 'TSimpleObjectBroker' ||
                    selectedComp.type === 'TWebConnection' ||
                    selectedComp.type === 'TConnectionBroker' ||
                    selectedComp.type === 'TSharedConnection' ||
                    selectedComp.type === 'TLocalConnection') && (
                    <>
                      {renderGroupHeader('DataSnap')}
                      {!collapsedGroups['DataSnap'] && (
                        <>
                          {selectedComp.type === 'TDCOMConnection' &&
                            renderRow(
                              'ComputerName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.computerName ?? ''}
                                placeholder="localhost"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { computerName: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TSocketConnection' && (
                            <>
                              {renderRow(
                                'Host',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.host ?? ''}
                                  placeholder="127.0.0.1"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { host: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'Port',
                                <NumericDraftInput
                                  key={`comp-port-${selectedComp.id}-${selectedComp.port ?? 211}`}
                                  value={selectedComp.port ?? 211}
                                  disabled={isRunning}
                                  min={1}
                                  max={65535}
                                  fallback={211}
                                  onCommit={(num) => onUpdateComponent(selectedComp.id, { port: num })}
                                />
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TWebConnection' &&
                            renderRow(
                              'URL',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.url ?? ''}
                                placeholder="http://localhost/scripts/httpsrvr.dll"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { url: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {(selectedComp.type === 'TDCOMConnection' ||
                            selectedComp.type === 'TSocketConnection' ||
                            selectedComp.type === 'TWebConnection') && (
                            <>
                              {renderRow(
                                'ServerName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.serverName ?? ''}
                                  placeholder="AppServer.ServidorRDM"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { serverName: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'ObjectBroker',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.objectBroker ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      objectBroker: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="">(nenhum)</option>
                                  {project.components
                                    .filter((c) => c.type === 'TSimpleObjectBroker')
                                    .map((b) => (
                                      <option key={b.id} value={b.name}>
                                        {b.name} (TSimpleObjectBroker)
                                      </option>
                                    ))}
                                </select>
                              )}
                            </>
                          )}

                          {(selectedComp.type === 'TConnectionBroker' ||
                            selectedComp.type === 'TSharedConnection') &&
                            renderRow(
                              selectedComp.type === 'TConnectionBroker'
                                ? 'Connection'
                                : 'ParentConnection',
                              <select
                                disabled={isRunning}
                                value={selectedComp.connectionName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    connectionName: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhuma)</option>
                                {project.components
                                  .filter(
                                    (c) =>
                                      c.id !== selectedComp.id &&
                                      (c.type === 'TDCOMConnection' ||
                                        c.type === 'TSocketConnection' ||
                                        c.type === 'TWebConnection' ||
                                        c.type === 'TLocalConnection' ||
                                        c.type === 'TConnectionBroker')
                                  )
                                  .map((conn) => (
                                    <option key={conn.id} value={conn.name}>
                                      {conn.name} ({conn.type})
                                    </option>
                                  ))}
                              </select>
                            )}

                          {selectedComp.type === 'TSharedConnection' &&
                            renderRow(
                              'ChildName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.childName ?? ''}
                                placeholder="SubModuloRDM"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { childName: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TSimpleObjectBroker' &&
                            renderRow(
                              'Servers',
                              <textarea
                                rows={3}
                                disabled={isRunning}
                                value={(selectedComp.items ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    items: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                              />
                            )}

                          {selectedComp.type !== 'TSimpleObjectBroker' &&
                            renderRow(
                              'Connected',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.connected)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      connected: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.connected ? 'True' : 'False'}</span>
                              </label>
                            )}
                        </>
                      )}
                    </>
                  )}

                  {(selectedComp.type === 'TTable' ||
                    selectedComp.type === 'TQuery' ||
                    selectedComp.type === 'TStoredProc' ||
                    selectedComp.type === 'TDatabase' ||
                    selectedComp.type === 'TSession' ||
                    selectedComp.type === 'TBatchMove' ||
                    selectedComp.type === 'TUpdateSQL' ||
                    selectedComp.type === 'TNestedTable') && (
                    <>
                      {renderGroupHeader('BDE')}
                      {!collapsedGroups['BDE'] && (
                        <>
                          {(selectedComp.type === 'TTable' ||
                            selectedComp.type === 'TQuery' ||
                            selectedComp.type === 'TStoredProc' ||
                            selectedComp.type === 'TDatabase') &&
                            renderRow(
                              'DatabaseName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.databaseName ?? ''}
                                placeholder="DBDEMOS"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    databaseName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TDatabase' && (
                            <>
                              {renderRow(
                                'AliasName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.aliasName ?? ''}
                                  placeholder="DBDEMOS"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      aliasName: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'DriverName',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.driverName ?? 'STANDARD'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      driverName: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="STANDARD">STANDARD (Paradox / dBASE)</option>
                                  <option value="INTRBASE">INTRBASE</option>
                                  <option value="ORACLE">ORACLE</option>
                                  <option value="MSSQL">MSSQL</option>
                                  <option value="DB2">DB2</option>
                                </select>
                              )}
                            </>
                          )}

                          {(selectedComp.type === 'TTable' ||
                            selectedComp.type === 'TQuery' ||
                            selectedComp.type === 'TStoredProc' ||
                            selectedComp.type === 'TDatabase' ||
                            selectedComp.type === 'TSession') &&
                            renderRow(
                              'SessionName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.sessionName ?? ''}
                                placeholder="Default"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    sessionName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TTable' &&
                            renderRow(
                              'TableName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.tableName ?? ''}
                                placeholder="customer.db"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    tableName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TStoredProc' &&
                            renderRow(
                              'StoredProcName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.storedProcName ?? ''}
                                placeholder="Ex.: SP_CLIENTES"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    storedProcName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TNestedTable' &&
                            renderRow(
                              'DataSetField',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.dataField ?? ''}
                                placeholder="Ex.: Detalhes"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    dataField: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {(selectedComp.type === 'TQuery' || selectedComp.type === 'TUpdateSQL') &&
                            renderRow(
                              selectedComp.type === 'TUpdateSQL' ? 'ModifySQL' : 'SQL',
                              <textarea
                                rows={3}
                                disabled={isRunning}
                                value={(selectedComp.sql ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    sql: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                              />
                            )}

                          {selectedComp.type === 'TBatchMove' && (
                            <>
                              {renderRow(
                                'Source',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.dataSet ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      dataSet: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="">(nenhum)</option>
                                  {project.components
                                    .filter(
                                      (c) =>
                                        c.type === 'TTable' ||
                                        c.type === 'TQuery' ||
                                        c.type === 'TIBTable' ||
                                        c.type === 'TIBQuery' ||
                                        c.type === 'TClientDataSet'
                                    )
                                    .map((ds) => (
                                      <option key={ds.id} value={ds.name}>
                                        {ds.name} ({ds.type})
                                      </option>
                                    ))}
                                </select>
                              )}
                              {renderRow(
                                'Destination',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.destination ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      destination: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="">(nenhum)</option>
                                  {project.components
                                    .filter(
                                      (c) =>
                                        c.type === 'TTable' ||
                                        c.type === 'TIBTable' ||
                                        c.type === 'TClientDataSet'
                                    )
                                    .map((ds) => (
                                      <option key={ds.id} value={ds.name}>
                                        {ds.name} ({ds.type})
                                      </option>
                                    ))}
                                </select>
                              )}
                              {renderRow(
                                'Mode',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.batchMode ?? 'batAppend'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      batchMode: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="batAppend">batAppend</option>
                                  <option value="batUpdate">batUpdate</option>
                                  <option value="batAppendUpdate">batAppendUpdate</option>
                                  <option value="batDelete">batDelete</option>
                                  <option value="batCopy">batCopy</option>
                                </select>
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TDatabase' &&
                            renderRow(
                              'Connected',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.connected)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      connected: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.connected ? 'True' : 'False'}</span>
                              </label>
                            )}

                          {(selectedComp.type === 'TTable' ||
                            selectedComp.type === 'TQuery' ||
                            selectedComp.type === 'TStoredProc' ||
                            selectedComp.type === 'TSession' ||
                            selectedComp.type === 'TNestedTable') &&
                            renderRow(
                              'Active',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.active)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      active: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.active ? 'True' : 'False'}</span>
                              </label>
                            )}
                        </>
                      )}
                    </>
                  )}

                  {(selectedComp.type === 'TADOConnection' ||
                    selectedComp.type === 'TADOCommand' ||
                    selectedComp.type === 'TADODataSet' ||
                    selectedComp.type === 'TADOTable' ||
                    selectedComp.type === 'TADOQuery' ||
                    selectedComp.type === 'TADOStoredProc' ||
                    selectedComp.type === 'TRDSConnection') && (
                    <>
                      {renderGroupHeader('ADO')}
                      {!collapsedGroups['ADO'] && (
                        <>
                          {selectedComp.type === 'TADOConnection' &&
                            renderRow(
                              'ConnectionString',
                              <textarea
                                rows={2}
                                disabled={isRunning}
                                value={selectedComp.connectionString ?? ''}
                                placeholder="Provider=SQLOLEDB.1;Data Source=localhost;..."
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    connectionString: e.target.value,
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                              />
                            )}

                          {selectedComp.type === 'TRDSConnection' && (
                            <>
                              {renderRow(
                                'ComputerName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.computerName ?? ''}
                                  placeholder="http://localhost"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      computerName: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'ServerName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.serverName ?? ''}
                                  placeholder="RDSServer.DataFactory"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      serverName: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                            </>
                          )}

                          {selectedComp.type !== 'TADOConnection' &&
                            selectedComp.type !== 'TRDSConnection' &&
                            renderRow(
                              'Connection',
                              <select
                                disabled={isRunning}
                                value={selectedComp.connectionName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    connectionName: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhuma)</option>
                                {project.components
                                  .filter((c) => c.type === 'TADOConnection')
                                  .map((conn) => (
                                    <option key={conn.id} value={conn.name}>
                                      {conn.name} (TADOConnection)
                                    </option>
                                  ))}
                              </select>
                            )}

                          {selectedComp.type === 'TADOTable' &&
                            renderRow(
                              'TableName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.tableName ?? ''}
                                placeholder="CLIENTES"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    tableName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TADOStoredProc' &&
                            renderRow(
                              'ProcedureName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.storedProcName ?? ''}
                                placeholder="Ex.: sp_ListarClientes"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    storedProcName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {(selectedComp.type === 'TADOCommand' ||
                            selectedComp.type === 'TADODataSet') &&
                            renderRow(
                              'CommandType',
                              <select
                                disabled={isRunning}
                                value={selectedComp.commandType ?? 'cmdText'}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    commandType: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="cmdText">cmdText</option>
                                <option value="cmdTable">cmdTable</option>
                                <option value="cmdStoredProc">cmdStoredProc</option>
                                <option value="cmdTableDirect">cmdTableDirect</option>
                                <option value="cmdFile">cmdFile</option>
                                <option value="cmdUnknown">cmdUnknown</option>
                              </select>
                            )}

                          {(selectedComp.type === 'TADOCommand' ||
                            selectedComp.type === 'TADODataSet' ||
                            selectedComp.type === 'TADOQuery') &&
                            renderRow(
                              selectedComp.type === 'TADOQuery' ? 'SQL' : 'CommandText',
                              <textarea
                                rows={3}
                                disabled={isRunning}
                                value={(selectedComp.sql ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    sql: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                              />
                            )}

                          {(selectedComp.type === 'TADOConnection' ||
                            selectedComp.type === 'TRDSConnection') &&
                            renderRow(
                              'Connected',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.connected)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      connected: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.connected ? 'True' : 'False'}</span>
                              </label>
                            )}

                          {(selectedComp.type === 'TADODataSet' ||
                            selectedComp.type === 'TADOTable' ||
                            selectedComp.type === 'TADOQuery' ||
                            selectedComp.type === 'TADOStoredProc') &&
                            renderRow(
                              'Active',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.active)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      active: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.active ? 'True' : 'False'}</span>
                              </label>
                            )}
                        </>
                      )}
                    </>
                  )}

                  {(selectedComp.type === 'TTabSet' ||
                    selectedComp.type === 'TOutline' ||
                    selectedComp.type === 'TTabbedNotebook' ||
                    selectedComp.type === 'TNotebook' ||
                    selectedComp.type === 'THeader' ||
                    selectedComp.type === 'TFileListBox' ||
                    selectedComp.type === 'TDirectoryListBox' ||
                    selectedComp.type === 'TDriveComboBox' ||
                    selectedComp.type === 'TFilterComboBox' ||
                    selectedComp.type === 'TDDEClientConv' ||
                    selectedComp.type === 'TDDEClientItem' ||
                    selectedComp.type === 'TDDEServerConv' ||
                    selectedComp.type === 'TDDEServerItem') && (
                    <>
                      {renderGroupHeader('Win 3.1')}
                      {!collapsedGroups['Win 3.1'] && (
                        <>
                          {(selectedComp.type === 'TTabSet' ||
                            selectedComp.type === 'TTabbedNotebook' ||
                            selectedComp.type === 'TNotebook' ||
                            selectedComp.type === 'THeader') &&
                            renderRow(
                              selectedComp.type === 'TTabSet'
                                ? 'Tabs'
                                : selectedComp.type === 'THeader'
                                ? 'Sections'
                                : 'Pages',
                              <textarea
                                rows={3}
                                disabled={isRunning}
                                value={(selectedComp.items ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    items: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                              />
                            )}

                          {(selectedComp.type === 'TTabSet' ||
                            selectedComp.type === 'TTabbedNotebook' ||
                            selectedComp.type === 'TNotebook') &&
                            renderRow(
                              selectedComp.type === 'TTabSet' ? 'TabIndex' : 'PageIndex',
                              <NumericDraftInput
                                key={`comp-tabidx-${selectedComp.id}-${selectedComp.itemIndex ?? 0}`}
                                value={selectedComp.itemIndex ?? 0}
                                disabled={isRunning}
                                min={0}
                                max={Math.max(0, (selectedComp.items?.length ?? 1) - 1)}
                                fallback={0}
                                onCommit={(num) =>
                                  onUpdateComponent(selectedComp.id, { itemIndex: num })
                                }
                              />
                            )}

                          {selectedComp.type === 'TOutline' &&
                            renderRow(
                              'Lines',
                              <textarea
                                rows={4}
                                disabled={isRunning}
                                value={(selectedComp.lines ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    lines: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none font-mono"
                              />
                            )}

                          {(selectedComp.type === 'TFileListBox' ||
                            selectedComp.type === 'TDirectoryListBox') &&
                            renderRow(
                              'Directory',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.initialDir ?? ''}
                                placeholder="C:\\Dados"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    initialDir: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {(selectedComp.type === 'TFileListBox' ||
                            selectedComp.type === 'TFilterComboBox') &&
                            renderRow(
                              'Mask',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.mask ?? '*.*'}
                                placeholder="*.*"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { mask: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TFileListBox' && (
                            <>
                              {renderRow(
                                'FileName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.fileName ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      fileName: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'Items',
                                <textarea
                                  rows={3}
                                  disabled={isRunning}
                                  value={(selectedComp.items ?? []).join('\n')}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      items: e.target.value.split('\n'),
                                    })
                                  }
                                  className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                                />
                              )}
                            </>
                          )}

                          {(selectedComp.type === 'TDirectoryListBox' ||
                            selectedComp.type === 'TDriveComboBox') &&
                            renderRow(
                              'Drive',
                              <input
                                type="text"
                                maxLength={1}
                                disabled={isRunning}
                                value={selectedComp.drive ?? 'C'}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    drive: e.target.value.toUpperCase(),
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TFilterComboBox' &&
                            renderRow(
                              'Filter',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.filter ?? ''}
                                placeholder="Todos (*.*)|*.*"
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { filter: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TDDEClientConv' && (
                            <>
                              {renderRow(
                                'DdeService',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.ddeService ?? ''}
                                  placeholder="Excel"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      ddeService: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'DdeTopic',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.ddeTopic ?? ''}
                                  placeholder="Plan1"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      ddeTopic: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TDDEClientItem' && (
                            <>
                              {renderRow(
                                'DdeConv',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.connectionName ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      connectionName: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="">(nenhuma)</option>
                                  {project.components
                                    .filter((c) => c.type === 'TDDEClientConv')
                                    .map((conv) => (
                                      <option key={conv.id} value={conv.name}>
                                        {conv.name} (TDDEClientConv)
                                      </option>
                                    ))}
                                </select>
                              )}
                              {renderRow(
                                'DdeItem',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.ddeItem ?? ''}
                                  placeholder="L1C1"
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      ddeItem: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TDDEServerItem' &&
                            renderRow(
                              'ServerConv',
                              <select
                                disabled={isRunning}
                                value={selectedComp.connectionName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    connectionName: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhuma)</option>
                                {project.components
                                  .filter((c) => c.type === 'TDDEServerConv')
                                  .map((conv) => (
                                    <option key={conv.id} value={conv.name}>
                                      {conv.name} (TDDEServerConv)
                                    </option>
                                  ))}
                              </select>
                            )}
                        </>
                      )}
                    </>
                  )}

                  {(selectedComp.type === 'TGauge' ||
                    selectedComp.type === 'TColorGrid' ||
                    selectedComp.type === 'TSpinButton' ||
                    selectedComp.type === 'TSpinEdit' ||
                    selectedComp.type === 'TDirectoryOutline' ||
                    selectedComp.type === 'TCalendar' ||
                    selectedComp.type === 'TShellTreeView' ||
                    selectedComp.type === 'TShellComboBox' ||
                    selectedComp.type === 'TShellListView' ||
                    selectedComp.type === 'TShellChangeNotifier') && (
                    <>
                      {renderGroupHeader('Samples')}
                      {!collapsedGroups['Samples'] && (
                        <>
                          {selectedComp.type === 'TGauge' && (
                            <>
                              {renderRow(
                                'Progress',
                                <NumericDraftInput
                                  key={`comp-gprog-${selectedComp.id}-${selectedComp.position ?? 35}`}
                                  value={selectedComp.position ?? 35}
                                  disabled={isRunning}
                                  min={selectedComp.min ?? 0}
                                  max={selectedComp.max ?? 100}
                                  fallback={35}
                                  onCommit={(num) =>
                                    onUpdateComponent(selectedComp.id, { position: num })
                                  }
                                />
                              )}
                              {renderRow(
                                'MinValue',
                                <NumericDraftInput
                                  key={`comp-gmin-${selectedComp.id}-${selectedComp.min ?? 0}`}
                                  value={selectedComp.min ?? 0}
                                  disabled={isRunning}
                                  min={-100000}
                                  max={100000}
                                  fallback={0}
                                  onCommit={(num) =>
                                    onUpdateComponent(selectedComp.id, { min: num })
                                  }
                                />
                              )}
                              {renderRow(
                                'MaxValue',
                                <NumericDraftInput
                                  key={`comp-gmax-${selectedComp.id}-${selectedComp.max ?? 100}`}
                                  value={selectedComp.max ?? 100}
                                  disabled={isRunning}
                                  min={1}
                                  max={1000000}
                                  fallback={100}
                                  onCommit={(num) =>
                                    onUpdateComponent(selectedComp.id, { max: num })
                                  }
                                />
                              )}
                              {renderRow(
                                'Kind',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.gaugeKind ?? 'gkPie'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      gaugeKind: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="gkPie">gkPie</option>
                                  <option value="gkHorizontalBar">gkHorizontalBar</option>
                                  <option value="gkVerticalBar">gkVerticalBar</option>
                                  <option value="gkNeedle">gkNeedle</option>
                                  <option value="gkText">gkText</option>
                                </select>
                              )}
                              {renderRow(
                                'ForeColor',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.foreColor ?? '#0A246A'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      foreColor: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  {COLOR_PRESETS.map((cp) => (
                                    <option key={cp.hex} value={cp.hex}>
                                      {cp.label}
                                    </option>
                                  ))}
                                </select>
                              )}
                              {renderRow(
                                'ShowText',
                                <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    disabled={isRunning}
                                    checked={selectedComp.showText ?? true}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        showText: e.target.checked,
                                      })
                                    }
                                    className="accent-ide-accent"
                                  />
                                  <span>{selectedComp.showText ?? true ? 'True' : 'False'}</span>
                                </label>
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TColorGrid' && (
                            <>
                              {renderRow(
                                'ForegroundIndex',
                                <NumericDraftInput
                                  key={`comp-cgfg-${selectedComp.id}-${selectedComp.foregroundIndex ?? 0}`}
                                  value={selectedComp.foregroundIndex ?? 0}
                                  disabled={isRunning}
                                  min={0}
                                  max={15}
                                  fallback={0}
                                  onCommit={(num) =>
                                    onUpdateComponent(selectedComp.id, { foregroundIndex: num })
                                  }
                                />
                              )}
                              {renderRow(
                                'BackgroundIndex',
                                <NumericDraftInput
                                  key={`comp-cgbg-${selectedComp.id}-${selectedComp.backgroundIndex ?? 15}`}
                                  value={selectedComp.backgroundIndex ?? 15}
                                  disabled={isRunning}
                                  min={0}
                                  max={15}
                                  fallback={15}
                                  onCommit={(num) =>
                                    onUpdateComponent(selectedComp.id, { backgroundIndex: num })
                                  }
                                />
                              )}
                              {renderRow(
                                'GridOrdering',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.gridOrdering ?? 'go4x4'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      gridOrdering: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="go4x4">go4x4</option>
                                  <option value="go8x2">go8x2</option>
                                  <option value="go2x8">go2x8</option>
                                  <option value="go16x1">go16x1</option>
                                  <option value="go1x16">go1x16</option>
                                </select>
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TSpinEdit' && (
                            <>
                              {renderRow(
                                'Value',
                                <NumericDraftInput
                                  key={`comp-seval-${selectedComp.id}-${selectedComp.position ?? 0}`}
                                  value={selectedComp.position ?? 0}
                                  disabled={isRunning}
                                  min={selectedComp.min ?? 0}
                                  max={selectedComp.max ?? 100}
                                  fallback={0}
                                  onCommit={(num) =>
                                    onUpdateComponent(selectedComp.id, { position: num })
                                  }
                                />
                              )}
                              {renderRow(
                                'MinValue',
                                <NumericDraftInput
                                  key={`comp-semin-${selectedComp.id}-${selectedComp.min ?? 0}`}
                                  value={selectedComp.min ?? 0}
                                  disabled={isRunning}
                                  min={-100000}
                                  max={100000}
                                  fallback={0}
                                  onCommit={(num) =>
                                    onUpdateComponent(selectedComp.id, { min: num })
                                  }
                                />
                              )}
                              {renderRow(
                                'MaxValue',
                                <NumericDraftInput
                                  key={`comp-semax-${selectedComp.id}-${selectedComp.max ?? 100}`}
                                  value={selectedComp.max ?? 100}
                                  disabled={isRunning}
                                  min={-100000}
                                  max={1000000}
                                  fallback={100}
                                  onCommit={(num) =>
                                    onUpdateComponent(selectedComp.id, { max: num })
                                  }
                                />
                              )}
                              {renderRow(
                                'Increment',
                                <NumericDraftInput
                                  key={`comp-seinc-${selectedComp.id}-${selectedComp.increment ?? 1}`}
                                  value={selectedComp.increment ?? 1}
                                  disabled={isRunning}
                                  min={1}
                                  max={10000}
                                  fallback={1}
                                  onCommit={(num) =>
                                    onUpdateComponent(selectedComp.id, { increment: num })
                                  }
                                />
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TDirectoryOutline' && (
                            <>
                              {renderRow(
                                'Directory',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.initialDir ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      initialDir: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'Drive',
                                <input
                                  type="text"
                                  maxLength={1}
                                  disabled={isRunning}
                                  value={selectedComp.drive ?? 'C'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      drive: e.target.value.toUpperCase(),
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'Lines',
                                <textarea
                                  rows={3}
                                  disabled={isRunning}
                                  value={(selectedComp.lines ?? []).join('\n')}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      lines: e.target.value.split('\n'),
                                    })
                                  }
                                  className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none font-mono"
                                />
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TCalendar' &&
                            renderRow(
                              'CalendarDate',
                              <input
                                type="date"
                                disabled={isRunning}
                                value={selectedComp.calendarDate ?? '2026-12-12'}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    calendarDate: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {(selectedComp.type === 'TShellTreeView' ||
                            selectedComp.type === 'TShellComboBox' ||
                            selectedComp.type === 'TShellListView' ||
                            selectedComp.type === 'TShellChangeNotifier') && (
                            <>
                              {renderRow(
                                'Root',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.rootFolder ?? 'rfDesktop'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      rootFolder: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {(selectedComp.type === 'TShellTreeView' ||
                                selectedComp.type === 'TShellListView') &&
                                renderRow(
                                  'Path',
                                  <input
                                    type="text"
                                    disabled={isRunning}
                                    value={selectedComp.initialDir ?? ''}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        initialDir: e.target.value,
                                      })
                                    }
                                    className={INPUT_CLASS}
                                  />
                                )}
                              {selectedComp.type === 'TShellTreeView' &&
                                renderRow(
                                  'Lines',
                                  <textarea
                                    rows={3}
                                    disabled={isRunning}
                                    value={(selectedComp.lines ?? []).join('\n')}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        lines: e.target.value.split('\n'),
                                      })
                                    }
                                    className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none font-mono"
                                  />
                                )}
                              {(selectedComp.type === 'TShellComboBox' ||
                                selectedComp.type === 'TShellListView') &&
                                renderRow(
                                  'Items',
                                  <textarea
                                    rows={3}
                                    disabled={isRunning}
                                    value={(selectedComp.items ?? []).join('\n')}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        items: e.target.value.split('\n'),
                                      })
                                    }
                                    className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                                  />
                                )}
                              {selectedComp.type === 'TShellChangeNotifier' &&
                                renderRow(
                                  'WatchSubTree',
                                  <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                    <input
                                      type="checkbox"
                                      disabled={isRunning}
                                      checked={selectedComp.watchSubTree ?? true}
                                      onChange={(e) =>
                                        onUpdateComponent(selectedComp.id, {
                                          watchSubTree: e.target.checked,
                                        })
                                      }
                                      className="accent-ide-accent"
                                    />
                                    <span>
                                      {selectedComp.watchSubTree ?? true ? 'True' : 'False'}
                                    </span>
                                  </label>
                                )}
                            </>
                          )}
                        </>
                      )}
                    </>
                  )}

                  {(selectedComp.type === 'TChartfx' ||
                    selectedComp.type === 'TVtChart' ||
                    selectedComp.type === 'TF1Book' ||
                    selectedComp.type === 'TGraph' ||
                    selectedComp.type === 'TWindowsMediaPlayer' ||
                    selectedComp.type === 'TShockwaveFlash' ||
                    selectedComp.type === 'TAcroPDF' ||
                    selectedComp.type === 'TScriptControl') && (
                    <>
                      {renderGroupHeader('ActiveX')}
                      {!collapsedGroups['ActiveX'] && (
                        <>
                          {(selectedComp.type === 'TChartfx' ||
                            selectedComp.type === 'TVtChart' ||
                            selectedComp.type === 'TGraph') && (
                            <>
                              {renderRow(
                                selectedComp.type === 'TVtChart'
                                  ? 'TitleText'
                                  : selectedComp.type === 'TGraph'
                                  ? 'GraphTitle'
                                  : 'Title',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.caption ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { caption: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                selectedComp.type === 'TGraph' ? 'GraphType' : 'ChartType',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.gaugeKind ?? 'ctBar'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      gaugeKind: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  {selectedComp.type === 'TChartfx' && (
                                    <>
                                      <option value="ctBar">ctBar</option>
                                      <option value="ctLine">ctLine</option>
                                      <option value="ctPie">ctPie</option>
                                    </>
                                  )}
                                  {selectedComp.type === 'TVtChart' && (
                                    <>
                                      <option value="VtChChartType2dBar">VtChChartType2dBar</option>
                                      <option value="VtChChartType2dLine">VtChChartType2dLine</option>
                                      <option value="VtChChartType2dPie">VtChChartType2dPie</option>
                                    </>
                                  )}
                                  {selectedComp.type === 'TGraph' && (
                                    <>
                                      <option value="4">4 (Bar 3D)</option>
                                      <option value="6">6 (Line)</option>
                                      <option value="2">2 (Pie)</option>
                                    </>
                                  )}
                                </select>
                              )}
                            </>
                          )}

                          {(selectedComp.type === 'TChartfx' ||
                            selectedComp.type === 'TVtChart' ||
                            selectedComp.type === 'TF1Book' ||
                            selectedComp.type === 'TGraph') &&
                            renderRow(
                              'Items',
                              <textarea
                                rows={3}
                                disabled={isRunning}
                                value={(selectedComp.items ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    items: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                              />
                            )}

                          {selectedComp.type === 'TF1Book' &&
                            renderRow(
                              'ShowGridLines',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={selectedComp.showText ?? true}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      showText: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.showText ?? true ? 'True' : 'False'}</span>
                              </label>
                            )}

                          {selectedComp.type === 'TWindowsMediaPlayer' && (
                            <>
                              {renderRow(
                                'URL',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.url ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { url: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'uiMode',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.caption ?? 'full'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { caption: e.target.value })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="full">full</option>
                                  <option value="mini">mini</option>
                                  <option value="none">none</option>
                                </select>
                              )}
                              {renderRow(
                                'Playing',
                                <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    disabled={isRunning}
                                    checked={Boolean(selectedComp.active)}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        active: e.target.checked,
                                      })
                                    }
                                    className="accent-ide-accent"
                                  />
                                  <span>{selectedComp.active ? 'True' : 'False'}</span>
                                </label>
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TShockwaveFlash' && (
                            <>
                              {renderRow(
                                'Movie',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.url ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { url: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'Playing',
                                <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    disabled={isRunning}
                                    checked={selectedComp.active ?? true}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        active: e.target.checked,
                                      })
                                    }
                                    className="accent-ide-accent"
                                  />
                                  <span>{selectedComp.active ?? true ? 'True' : 'False'}</span>
                                </label>
                              )}
                              {renderRow(
                                'Loop',
                                <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    disabled={isRunning}
                                    checked={selectedComp.showText ?? true}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        showText: e.target.checked,
                                      })
                                    }
                                    className="accent-ide-accent"
                                  />
                                  <span>{selectedComp.showText ?? true ? 'True' : 'False'}</span>
                                </label>
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TAcroPDF' && (
                            <>
                              {renderRow(
                                'src',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.fileName ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      fileName: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'ShowToolbar',
                                <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    disabled={isRunning}
                                    checked={selectedComp.showText ?? true}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        showText: e.target.checked,
                                      })
                                    }
                                    className="accent-ide-accent"
                                  />
                                  <span>{selectedComp.showText ?? true ? 'True' : 'False'}</span>
                                </label>
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TScriptControl' && (
                            <>
                              {renderRow(
                                'Language',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.driverName ?? 'VBScript'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      driverName: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="VBScript">VBScript</option>
                                  <option value="JScript">JScript</option>
                                </select>
                              )}
                              {renderRow(
                                'Code',
                                <textarea
                                  rows={3}
                                  disabled={isRunning}
                                  value={(selectedComp.sql ?? []).join('\n')}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      sql: e.target.value.split('\n'),
                                    })
                                  }
                                  className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none font-mono"
                                />
                              )}
                            </>
                          )}
                        </>
                      )}
                    </>
                  )}

                  {(selectedComp.type === 'TWebBrowser' ||
                    selectedComp.type === 'TClientSocket' ||
                    selectedComp.type === 'TServerSocket' ||
                    selectedComp.type === 'TWebDispatcher' ||
                    selectedComp.type === 'TPageProducer' ||
                    selectedComp.type === 'TXMLDocument' ||
                    selectedComp.type.startsWith('TId')) && (() => {
                    const isIndyClient =
                      selectedComp.type.startsWith('TId') &&
                      selectedComp.type !== 'TIdTCPServer' &&
                      selectedComp.type !== 'TIdHTTPServer' &&
                      selectedComp.type !== 'TIdUDPServer' &&
                      selectedComp.type !== 'TIdAntiFreeze';
                    const netGroupTitle = isIndyClient ? 'Indy Clients' : 'Internet / Indy';
                    const isUdpOrRawIndyClient =
                      selectedComp.type === 'TIdUDPClient' ||
                      selectedComp.type === 'TIdDayTimeUDP' ||
                      selectedComp.type === 'TIdDNSResolver' ||
                      selectedComp.type === 'TIdEchoUDP' ||
                      selectedComp.type === 'TIdIcmpClient' ||
                      selectedComp.type === 'TIdIPMCastClient' ||
                      selectedComp.type === 'TIdQOTDUDP' ||
                      selectedComp.type === 'TIdSNMP' ||
                      selectedComp.type === 'TIdSNTP' ||
                      selectedComp.type === 'TIdSysLog' ||
                      selectedComp.type === 'TIdTimeUDP' ||
                      selectedComp.type === 'TIdTrivialFTP';
                    const isTcpIndyClient = isIndyClient && !isUdpOrRawIndyClient && selectedComp.type !== 'TIdHTTP';

                    return (
                    <>
                      {renderGroupHeader(netGroupTitle)}
                      {!collapsedGroups[netGroupTitle] && (
                        <>
                          {(selectedComp.type === 'TWebBrowser' ||
                            selectedComp.type === 'TIdHTTP') &&
                            renderRow(
                              'URL',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.url ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { url: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TWebBrowser' &&
                            renderRow(
                              'AddressBar',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={selectedComp.showText ?? true}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      showText: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.showText ?? true ? 'True' : 'False'}</span>
                              </label>
                            )}

                          {(selectedComp.type === 'TClientSocket' || isIndyClient) &&
                            renderRow(
                              selectedComp.type === 'TIdIPMCastClient' ? 'MulticastGroup' : 'Host',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.host ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { host: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {(selectedComp.type === 'TClientSocket' ||
                            selectedComp.type === 'TServerSocket' ||
                            (selectedComp.type.startsWith('TId') &&
                              selectedComp.type !== 'TIdAntiFreeze' &&
                              selectedComp.type !== 'TIdIcmpClient')) &&
                            renderRow(
                              selectedComp.type === 'TIdTCPServer' ||
                                selectedComp.type === 'TIdHTTPServer' ||
                                selectedComp.type === 'TIdUDPServer' ||
                                selectedComp.type === 'TIdIPMCastClient'
                                ? 'DefaultPort'
                                : 'Port',
                              <input
                                type="number"
                                disabled={isRunning}
                                value={selectedComp.port ?? 80}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    port: Number(e.target.value) || 0,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {(selectedComp.type === 'TIdFTP' ||
                            selectedComp.type === 'TIdSMTP' ||
                            selectedComp.type === 'TIdPOP3' ||
                            selectedComp.type === 'TIdIMAP4' ||
                            selectedComp.type === 'TIdNNTP' ||
                            selectedComp.type === 'TIdIRC' ||
                            selectedComp.type === 'TIdRexec' ||
                            selectedComp.type === 'TIdRSH') &&
                            renderRow(
                              'Username',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.serverName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    serverName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TIdHTTPServer' &&
                            renderRow(
                              'ServerSoftware',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.serverName ?? 'Indy/9.0'}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    serverName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}

                          {selectedComp.type === 'TIdFTP' &&
                            renderRow(
                              'Passive',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={selectedComp.autoEdit ?? true}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      autoEdit: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.autoEdit ?? true ? 'True' : 'False'}</span>
                              </label>
                            )}

                          {selectedComp.type === 'TIdHTTP' &&
                            renderRow(
                              'AllowCookies',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={selectedComp.autoEdit ?? true}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      autoEdit: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.autoEdit ?? true ? 'True' : 'False'}</span>
                              </label>
                            )}

                          {isTcpIndyClient &&
                            renderRow(
                              'Connected',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.connected)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      connected: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.connected ? 'True' : 'False'}</span>
                              </label>
                            )}

                          {(selectedComp.type === 'TClientSocket' ||
                            selectedComp.type === 'TServerSocket' ||
                            selectedComp.type === 'TWebDispatcher' ||
                            selectedComp.type === 'TXMLDocument' ||
                            selectedComp.type === 'TIdTCPServer' ||
                            selectedComp.type === 'TIdHTTPServer' ||
                            selectedComp.type === 'TIdUDPServer' ||
                            selectedComp.type === 'TIdAntiFreeze' ||
                            isUdpOrRawIndyClient) &&
                            renderRow(
                              'Active',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.active)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      active: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.active ? 'True' : 'False'}</span>
                              </label>
                            )}

                          {selectedComp.type === 'TIdAntiFreeze' && (
                            <>
                              {renderRow(
                                'IdleTimeOut',
                                <input
                                  type="number"
                                  disabled={isRunning}
                                  value={selectedComp.interval ?? 250}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      interval: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'OnlyWhenIdle',
                                <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    disabled={isRunning}
                                    checked={selectedComp.autoEdit ?? true}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        autoEdit: e.target.checked,
                                      })
                                    }
                                    className="accent-ide-accent"
                                  />
                                  <span>{selectedComp.autoEdit ?? true ? 'True' : 'False'}</span>
                                </label>
                              )}
                            </>
                          )}

                          {(selectedComp.type === 'TPageProducer' ||
                            selectedComp.type === 'TXMLDocument') && (
                            <>
                              {renderRow(
                                selectedComp.type === 'TPageProducer' ? 'HTMLFile' : 'FileName',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.fileName ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      fileName: e.target.value,
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                selectedComp.type === 'TPageProducer' ? 'HTMLDoc' : 'XML',
                                <textarea
                                  rows={3}
                                  disabled={isRunning}
                                  value={(selectedComp.lines ?? []).join('\n')}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      lines: e.target.value.split('\n'),
                                    })
                                  }
                                  className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none font-mono"
                                />
                              )}
                            </>
                          )}

                          {selectedComp.type === 'TWebDispatcher' &&
                            renderRow(
                              'Actions',
                              <textarea
                                rows={3}
                                disabled={isRunning}
                                value={(selectedComp.items ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    items: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none font-mono"
                              />
                            )}
                        </>
                      )}
                    </>
                    );
                  })()}

                  {(selectedComp.type === 'THTTPRIO' ||
                    selectedComp.type === 'THTTPReqResp' ||
                    selectedComp.type === 'TOPToSoapDomConvert' ||
                    selectedComp.type === 'THTTPSoapDispatcher' ||
                    selectedComp.type === 'THTTPSoapPascalInvoker' ||
                    selectedComp.type === 'TWSDLHTMLPublish' ||
                    selectedComp.type === 'TSoapConnection') && (
                    <>
                      {renderGroupHeader('WebServices')}
                      {!collapsedGroups['WebServices'] && (
                        <>
                          {selectedComp.type === 'THTTPRIO' &&
                            renderRow(
                              'WSDLLocation',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.wsdlLocation ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    wsdlLocation: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {selectedComp.type === 'THTTPRIO' &&
                            renderRow(
                              'Service',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.service ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    service: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {selectedComp.type === 'THTTPRIO' &&
                            renderRow(
                              'Port',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.childName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    childName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {(selectedComp.type === 'THTTPRIO' ||
                            selectedComp.type === 'THTTPReqResp' ||
                            selectedComp.type === 'TSoapConnection' ||
                            selectedComp.type === 'TWSDLHTMLPublish' ||
                            selectedComp.type === 'THTTPSoapDispatcher') &&
                            renderRow(
                              selectedComp.type === 'TWSDLHTMLPublish'
                                ? 'TargetNamespace'
                                : selectedComp.type === 'THTTPSoapDispatcher'
                                ? 'WebDispatch'
                                : 'URL',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.url ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { url: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {selectedComp.type === 'THTTPReqResp' &&
                            renderRow(
                              'SoapAction',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.soapAction ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    soapAction: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {selectedComp.type === 'THTTPReqResp' &&
                            renderRow(
                              'UserName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.serverName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    serverName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {selectedComp.type === 'THTTPReqResp' &&
                            renderRow(
                              'UseUTF8InHeader',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={selectedComp.autoEdit ?? true}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      autoEdit: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.autoEdit ?? true ? 'True' : 'False'}</span>
                              </label>
                            )}
                          {(selectedComp.type === 'TOPToSoapDomConvert' ||
                            selectedComp.type === 'TSoapConnection') &&
                            renderRow(
                              selectedComp.type === 'TSoapConnection' ? 'SOAPServerIID' : 'Encoding',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.driverName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    driverName: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {(selectedComp.type === 'THTTPSoapDispatcher' ||
                            selectedComp.type === 'THTTPSoapPascalInvoker') &&
                            renderRow(
                              selectedComp.type === 'THTTPSoapDispatcher'
                                ? 'Dispatcher'
                                : 'Converter',
                              <select
                                disabled={isRunning}
                                value={selectedComp.connectionName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    connectionName: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhum)</option>
                                {project.components
                                  .filter((c) =>
                                    selectedComp.type === 'THTTPSoapDispatcher'
                                      ? c.type === 'THTTPSoapPascalInvoker'
                                      : c.type === 'TOPToSoapDomConvert'
                                  )
                                  .map((target) => (
                                    <option key={target.id} value={target.name}>
                                      {target.name} ({target.type})
                                    </option>
                                  ))}
                              </select>
                            )}
                          {selectedComp.type === 'TSoapConnection' &&
                            renderRow(
                              'Connected',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.connected)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      connected: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.connected ? 'True' : 'False'}</span>
                              </label>
                            )}
                          {(selectedComp.type === 'TOPToSoapDomConvert' ||
                            selectedComp.type === 'THTTPSoapDispatcher' ||
                            selectedComp.type === 'THTTPSoapPascalInvoker' ||
                            selectedComp.type === 'TWSDLHTMLPublish') &&
                            renderRow(
                              'Active',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.active)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      active: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.active ? 'True' : 'False'}</span>
                              </label>
                            )}
                        </>
                      )}
                    </>
                  )}

                  {(selectedComp.type === 'TQuickRep' ||
                    selectedComp.type.startsWith('TQR') ||
                    selectedComp.type.startsWith('TRv')) && (
                    <>
                      {renderGroupHeader('Rave / QReport')}
                      {!collapsedGroups['Rave / QReport'] && (
                        <>
                          {(selectedComp.type === 'TRvProject' ||
                            selectedComp.type === 'TRvNDRWriter' ||
                            selectedComp.type === 'TRvRenderPDF' ||
                            selectedComp.type === 'TRvRenderHTML' ||
                            selectedComp.type === 'TRvRenderRTF' ||
                            selectedComp.type === 'TRvRenderText') &&
                            renderRow(
                              selectedComp.type === 'TRvProject'
                                ? 'ProjectFile'
                                : selectedComp.type === 'TRvNDRWriter'
                                ? 'FileName'
                                : 'OutputFileName',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.fileName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { fileName: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {selectedComp.type === 'TRvProject' &&
                            renderRow(
                              'Engine',
                              <select
                                disabled={isRunning}
                                value={selectedComp.connectionName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    connectionName: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhum)</option>
                                {project.components
                                  .filter((c) => c.type === 'TRvSystem')
                                  .map((sys) => (
                                    <option key={sys.id} value={sys.name}>
                                      {sys.name} (TRvSystem)
                                    </option>
                                  ))}
                              </select>
                            )}
                          {(selectedComp.type === 'TRvSystem' ||
                            selectedComp.type === 'TRvNDRWriter' ||
                            selectedComp.type === 'TQuickRep' ||
                            selectedComp.type === 'TQRCompositeReport') &&
                            renderRow(
                              selectedComp.type === 'TRvSystem'
                                ? 'TitlePreview'
                                : selectedComp.type === 'TRvNDRWriter'
                                ? 'Title'
                                : 'ReportTitle',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.title ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { title: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {selectedComp.type === 'TRvSystem' && (
                            <>
                              {renderRow(
                                'TitleSetup',
                                <input
                                  type="text"
                                  disabled={isRunning}
                                  value={selectedComp.caption ?? ''}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, { caption: e.target.value })
                                  }
                                  className={INPUT_CLASS}
                                />
                              )}
                              {renderRow(
                                'DefaultDest',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.gaugeKind ?? 'rdPreview'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      gaugeKind: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="rdPreview">rdPreview</option>
                                  <option value="rdPrinter">rdPrinter</option>
                                  <option value="rdFile">rdFile</option>
                                </select>
                              )}
                            </>
                          )}
                          {(selectedComp.type === 'TRvDataSetConnection' ||
                            selectedComp.type === 'TQuickRep' ||
                            selectedComp.type === 'TQRSubDetail' ||
                            selectedComp.type === 'TQRDBText') &&
                            renderRow(
                              'DataSet',
                              <select
                                disabled={isRunning}
                                value={selectedComp.dataSet ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { dataSet: e.target.value })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhum)</option>
                                {project.components
                                  .filter(
                                    (c) =>
                                      c.type === 'TIBTable' ||
                                      c.type === 'TIBQuery' ||
                                      c.type === 'TIBDataSet' ||
                                      c.type === 'TClientDataSet' ||
                                      c.type === 'TSQLDataSet' ||
                                      c.type === 'TSQLQuery' ||
                                      c.type === 'TSQLTable' ||
                                      c.type === 'TTable' ||
                                      c.type === 'TQuery' ||
                                      c.type === 'TADODataSet' ||
                                      c.type === 'TADOTable' ||
                                      c.type === 'TADOQuery'
                                  )
                                  .map((ds) => (
                                    <option key={ds.id} value={ds.name}>
                                      {ds.name} ({ds.type})
                                    </option>
                                  ))}
                              </select>
                            )}
                          {selectedComp.type === 'TQRDBText' &&
                            renderRow(
                              'DataField',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.dataField ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    dataField: e.target.value,
                                  })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {selectedComp.type === 'TQRSubDetail' &&
                            renderRow(
                              'Master',
                              <select
                                disabled={isRunning}
                                value={selectedComp.connectionName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    connectionName: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhum)</option>
                                {project.components
                                  .filter(
                                    (c) => c.type === 'TQuickRep' || c.type === 'TQRSubDetail'
                                  )
                                  .map((m) => (
                                    <option key={m.id} value={m.name}>
                                      {m.name} ({m.type})
                                    </option>
                                  ))}
                              </select>
                            )}
                          {(selectedComp.type === 'TQRBand' ||
                            selectedComp.type === 'TQRSubDetail') &&
                            renderRow(
                              'BandType',
                              <select
                                disabled={isRunning}
                                value={selectedComp.gaugeKind ?? 'rbDetail'}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    gaugeKind: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="rbTitle">rbTitle</option>
                                <option value="rbPageHeader">rbPageHeader</option>
                                <option value="rbColumnHeader">rbColumnHeader</option>
                                <option value="rbDetail">rbDetail</option>
                                <option value="rbSubDetail">rbSubDetail</option>
                                <option value="rbPageFooter">rbPageFooter</option>
                                <option value="rbSummary">rbSummary</option>
                                <option value="rbGroupHeader">rbGroupHeader</option>
                                <option value="rbGroupFooter">rbGroupFooter</option>
                              </select>
                            )}
                          {selectedComp.type === 'TQuickRep' && (
                            <>
                              {renderRow(
                                'Units',
                                <select
                                  disabled={isRunning}
                                  value={selectedComp.gaugeKind ?? 'mm'}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      gaugeKind: e.target.value,
                                    })
                                  }
                                  className={`${INPUT_CLASS} cursor-pointer`}
                                >
                                  <option value="mm">mm</option>
                                  <option value="Inches">Inches</option>
                                  <option value="Characters">Characters</option>
                                  <option value="Native">Native</option>
                                </select>
                              )}
                              {renderRow(
                                'ShowProgress',
                                <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                  <input
                                    type="checkbox"
                                    disabled={isRunning}
                                    checked={selectedComp.showText ?? true}
                                    onChange={(e) =>
                                      onUpdateComponent(selectedComp.id, {
                                        showText: e.target.checked,
                                      })
                                    }
                                    className="accent-ide-accent"
                                  />
                                  <span>{selectedComp.showText ?? true ? 'True' : 'False'}</span>
                                </label>
                              )}
                            </>
                          )}
                          {(selectedComp.type === 'TQRGroup' ||
                            selectedComp.type === 'TQRExpr') &&
                            renderRow(
                              'Expression',
                              <input
                                type="text"
                                disabled={isRunning}
                                value={selectedComp.text ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, { text: e.target.value })
                                }
                                className={INPUT_CLASS}
                              />
                            )}
                          {selectedComp.type === 'TQRGroup' &&
                            renderRow(
                              'FooterBand',
                              <select
                                disabled={isRunning}
                                value={selectedComp.connectionName ?? ''}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    connectionName: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="">(nenhum)</option>
                                {project.components
                                  .filter((c) => c.type === 'TQRBand')
                                  .map((b) => (
                                    <option key={b.id} value={b.name}>
                                      {b.name} (TQRBand)
                                    </option>
                                  ))}
                              </select>
                            )}
                          {selectedComp.type === 'TQRSysData' &&
                            renderRow(
                              'Data',
                              <select
                                disabled={isRunning}
                                value={selectedComp.gaugeKind ?? 'qrsPageNumber'}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    gaugeKind: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="qrsPageNumber">qrsPageNumber</option>
                                <option value="qrsDate">qrsDate</option>
                                <option value="qrsTime">qrsTime</option>
                                <option value="qrsDateTime">qrsDateTime</option>
                                <option value="qrsReportTitle">qrsReportTitle</option>
                                <option value="qrsDetailCount">qrsDetailCount</option>
                                <option value="qrsDetailNo">qrsDetailNo</option>
                              </select>
                            )}
                          {selectedComp.type === 'TQRShape' &&
                            renderRow(
                              'Shape',
                              <select
                                disabled={isRunning}
                                value={selectedComp.gaugeKind ?? 'qrsRectangle'}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    gaugeKind: e.target.value,
                                  })
                                }
                                className={`${INPUT_CLASS} cursor-pointer`}
                              >
                                <option value="qrsRectangle">qrsRectangle</option>
                                <option value="qrsCircle">qrsCircle</option>
                                <option value="qrsVertLine">qrsVertLine</option>
                                <option value="qrsHorLine">qrsHorLine</option>
                                <option value="qrsTopAndBottom">qrsTopAndBottom</option>
                              </select>
                            )}
                          {selectedComp.type === 'TQRImage' &&
                            renderRow(
                              'Stretch',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.showText)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      showText: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.showText ? 'True' : 'False'}</span>
                              </label>
                            )}
                          {(selectedComp.type === 'TQRPreview' ||
                            selectedComp.type === 'TRvRenderPreview') &&
                            renderRow(
                              selectedComp.type === 'TQRPreview' ? 'Zoom' : 'ZoomFactor',
                              <NumericDraftInput
                                key={`comp-zoom-${selectedComp.id}-${selectedComp.position ?? 100}`}
                                value={selectedComp.position ?? 100}
                                disabled={isRunning}
                                min={10}
                                max={400}
                                fallback={100}
                                onCommit={(num) =>
                                  onUpdateComponent(selectedComp.id, { position: num })
                                }
                              />
                            )}
                          {selectedComp.type === 'TQRCompositeReport' &&
                            renderRow(
                              'Reports',
                              <textarea
                                rows={3}
                                disabled={isRunning}
                                value={(selectedComp.items ?? []).join('\n')}
                                onChange={(e) =>
                                  onUpdateComponent(selectedComp.id, {
                                    items: e.target.value.split('\n'),
                                  })
                                }
                                className="w-full text-[11px] bg-ide-surface border border-ide-border rounded-[2px] p-1 text-ide-text focus:border-ide-accent focus:outline-none"
                              />
                            )}
                          {(selectedComp.type === 'TRvProject' ||
                            selectedComp.type === 'TRvCustomConnection' ||
                            selectedComp.type === 'TRvDataSetConnection' ||
                            selectedComp.type.startsWith('TRvRender') ||
                            selectedComp.type === 'TQRTextFilter' ||
                            selectedComp.type === 'TQRCSVFilter' ||
                            selectedComp.type === 'TQRHTMLFilter') &&
                            renderRow(
                              'Active',
                              <label className="inline-flex items-center gap-1.5 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  disabled={isRunning}
                                  checked={Boolean(selectedComp.active)}
                                  onChange={(e) =>
                                    onUpdateComponent(selectedComp.id, {
                                      active: e.target.checked,
                                    })
                                  }
                                  className="accent-ide-accent"
                                />
                                <span>{selectedComp.active ? 'True' : 'False'}</span>
                              </label>
                            )}
                        </>
                      )}
                    </>
                  )}
                </>
              )}
            </tbody>
          </table>
        ) : (
          <div className="p-2.5 space-y-2">
            {!selectedComp ? (
              <p className="text-xs text-ide-muted leading-relaxed">
                Selecione um componente no formulário (ex.:{' '}
                <span className="font-mono text-ide-text">TButton</span>,{' '}
                <span className="font-mono text-ide-text">TEdit</span>,{' '}
                <span className="font-mono text-ide-text">TTimer</span>) para vincular ou editar seus
                handlers Object Pascal.
              </p>
            ) : (
              <div className="space-y-1.5">
                {(
                  [
                    { key: 'OnClick', label: 'OnClick' },
                    { key: 'OnChange', label: 'OnChange' },
                    { key: 'OnDblClick', label: 'OnDblClick' },
                    ...(selectedComp.type === 'TTimer'
                      ? [{ key: 'OnTimer', label: 'OnTimer' }]
                      : []),
                    ...(selectedComp.type === 'TDataSource'
                      ? [
                          { key: 'OnDataChange', label: 'OnDataChange' },
                          { key: 'OnStateChange', label: 'OnStateChange' },
                        ]
                      : []),
                    ...(selectedComp.type === 'TIBDatabase' ||
                    selectedComp.type === 'TSQLConnection' ||
                    selectedComp.type === 'TDatabase' ||
                    selectedComp.type === 'TADOConnection' ||
                    selectedComp.type === 'TRDSConnection' ||
                    selectedComp.type === 'TDCOMConnection' ||
                    selectedComp.type === 'TSocketConnection' ||
                    selectedComp.type === 'TWebConnection' ||
                    selectedComp.type === 'TConnectionBroker' ||
                    selectedComp.type === 'TSharedConnection' ||
                    selectedComp.type === 'TLocalConnection' ||
                    selectedComp.type === 'TSoapConnection' ||
                    selectedComp.type === 'TClientSocket' ||
                    (selectedComp.type.startsWith('TId') &&
                      selectedComp.type !== 'TIdHTTP' &&
                      selectedComp.type !== 'TIdTCPServer' &&
                      selectedComp.type !== 'TIdHTTPServer' &&
                      selectedComp.type !== 'TIdUDPServer' &&
                      selectedComp.type !== 'TIdAntiFreeze' &&
                      selectedComp.type !== 'TIdUDPClient' &&
                      selectedComp.type !== 'TIdDayTimeUDP' &&
                      selectedComp.type !== 'TIdDNSResolver' &&
                      selectedComp.type !== 'TIdEchoUDP' &&
                      selectedComp.type !== 'TIdIcmpClient' &&
                      selectedComp.type !== 'TIdIPMCastClient' &&
                      selectedComp.type !== 'TIdQOTDUDP' &&
                      selectedComp.type !== 'TIdSNMP' &&
                      selectedComp.type !== 'TIdSNTP' &&
                      selectedComp.type !== 'TIdSysLog' &&
                      selectedComp.type !== 'TIdTimeUDP' &&
                      selectedComp.type !== 'TIdTrivialFTP')
                      ? [{ key: 'BeforeConnect', label: 'BeforeConnect' }]
                      : []),
                    ...(selectedComp.type === 'TDatabase' ||
                    selectedComp.type === 'TADOConnection' ||
                    selectedComp.type === 'TRDSConnection' ||
                    selectedComp.type === 'TDCOMConnection' ||
                    selectedComp.type === 'TSocketConnection' ||
                    selectedComp.type === 'TWebConnection' ||
                    selectedComp.type === 'TConnectionBroker' ||
                    selectedComp.type === 'TSharedConnection' ||
                    selectedComp.type === 'TLocalConnection' ||
                    selectedComp.type === 'TSoapConnection' ||
                    selectedComp.type === 'TClientSocket' ||
                    (selectedComp.type.startsWith('TId') &&
                      selectedComp.type !== 'TIdHTTP' &&
                      selectedComp.type !== 'TIdTCPServer' &&
                      selectedComp.type !== 'TIdHTTPServer' &&
                      selectedComp.type !== 'TIdUDPServer' &&
                      selectedComp.type !== 'TIdAntiFreeze' &&
                      selectedComp.type !== 'TIdUDPClient' &&
                      selectedComp.type !== 'TIdDayTimeUDP' &&
                      selectedComp.type !== 'TIdDNSResolver' &&
                      selectedComp.type !== 'TIdEchoUDP' &&
                      selectedComp.type !== 'TIdIcmpClient' &&
                      selectedComp.type !== 'TIdIPMCastClient' &&
                      selectedComp.type !== 'TIdQOTDUDP' &&
                      selectedComp.type !== 'TIdSNMP' &&
                      selectedComp.type !== 'TIdSNTP' &&
                      selectedComp.type !== 'TIdSysLog' &&
                      selectedComp.type !== 'TIdTimeUDP' &&
                      selectedComp.type !== 'TIdTrivialFTP')
                      ? [
                          { key: 'AfterConnect', label: 'AfterConnect' },
                          { key: 'BeforeDisconnect', label: 'BeforeDisconnect' },
                        ]
                      : []),
                    ...(selectedComp.type === 'TIBTable' ||
                    selectedComp.type === 'TIBQuery' ||
                    selectedComp.type === 'TIBDataSet' ||
                    selectedComp.type === 'TClientDataSet' ||
                    selectedComp.type === 'TSQLDataSet' ||
                    selectedComp.type === 'TSQLQuery' ||
                    selectedComp.type === 'TSQLStoredProc' ||
                    selectedComp.type === 'TSQLTable' ||
                    selectedComp.type === 'TTable' ||
                    selectedComp.type === 'TQuery' ||
                    selectedComp.type === 'TStoredProc' ||
                    selectedComp.type === 'TNestedTable' ||
                    selectedComp.type === 'TADODataSet' ||
                    selectedComp.type === 'TADOTable' ||
                    selectedComp.type === 'TADOQuery' ||
                    selectedComp.type === 'TADOStoredProc'
                      ? [{ key: 'AfterOpen', label: 'AfterOpen' }]
                      : []),
                    ...(selectedComp.type.endsWith('Dialog')
                      ? [
                          { key: 'OnShow', label: 'OnShow' },
                          { key: 'OnClose', label: 'OnClose' },
                          ...(selectedComp.type === 'TFontDialog'
                            ? [{ key: 'OnApply', label: 'OnApply' }]
                            : []),
                          ...(selectedComp.type === 'TFindDialog' ||
                          selectedComp.type === 'TReplaceDialog'
                            ? [{ key: 'OnFind', label: 'OnFind' }]
                            : []),
                          ...(selectedComp.type === 'TReplaceDialog'
                            ? [{ key: 'OnReplace', label: 'OnReplace' }]
                            : []),
                        ]
                      : []),
                  ] as { key: keyof VclComponent['events']; label: string }[]
                ).map((ev) => {
                  const bound = selectedComp.events[ev.key];
                  return (
                    <div
                      key={ev.key}
                      className="flex items-center justify-between gap-2 p-2 border border-ide-border rounded-[2px] bg-ide-elevated/40"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-ide-text">{ev.label}</div>
                        <div
                          className={`text-[11px] font-mono truncate ${
                            bound ? 'text-ide-accent' : 'text-ide-muted'
                          }`}
                        >
                          {bound || '(não vinculado)'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => onBindOrJumpEvent(selectedComp.id, ev.key)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-ide-surface border border-ide-border rounded-[2px] hover:border-ide-accent hover:text-ide-accent text-ide-text transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <Code2 className="w-3 h-3" />
                        <span>{bound ? 'Editar' : 'Gerar'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Caixa de descrição inferior clássica do Object Inspector */}
      <div className="px-2 py-1 bg-ide-elevated border-t border-ide-border text-[10px] shrink-0">
        <div className="font-semibold text-ide-text truncate">
          {tab === 'properties'
            ? focusedProp
            : selectedComp
            ? `${selectedComp.name}: ${selectedComp.type}`
            : `${project.formName}: ${project.formClass}`}
        </div>
        <div className="text-ide-muted leading-tight line-clamp-2">
          {tab === 'properties'
            ? PROPERTY_HINTS[focusedProp] ??
              `${selectedComp ? selectedComp.name : project.formName} (${
                selectedComp ? selectedComp.type : project.formClass
              })`
            : 'Duplo clique no Form ou clique em Gerar/Editar para abrir o handler Pascal'}
        </div>
      </div>
    </aside>
  );
}
