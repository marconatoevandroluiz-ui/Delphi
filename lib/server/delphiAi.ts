import {
  FunctionDeclaration,
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type Part,
} from '@google/genai';
import { applyAiActionsToProject, type DelphiAiAction } from '../delphi/aiActions.ts';
import type { DelphiProject, VclComponentType } from '../delphi/types.ts';

export interface DelphiAiAttachment {
  name: string;
  mimeType: string;
  kind: 'text' | 'inlineData';
  content: string;
}

export interface DelphiAiMessage {
  role: 'user' | 'model';
  text: string;
  attachments?: DelphiAiAttachment[];
}

export interface DelphiAiContext {
  projectName?: string;
  unitName?: string;
  formName?: string;
  formClass?: string;
  selectedComponent?: string;
  componentsSummary?: string;
  pascalSource?: string;
  dfmPreview?: string;
}

export interface AskDelphi7ExpertOptions {
  projectSnapshot?: DelphiProject;
  allowFormControl?: boolean;
}

export interface AskDelphi7ExpertResult {
  answer: string;
  actions: DelphiAiAction[];
}

const ALLOWED_INLINE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

const DELPHI7_EXPERT_SYSTEM_INSTRUCTION = `Você é um engenheiro sênior especialista em Borland Delphi 7 (Object Pascal, VCL, DFM, RTL).

Suas especialidades cobrem todo o ecossistema Delphi 7:
- Object Pascal clássico do Delphi 7 (não use recursos de versões posteriores como generics, anonymous methods, inline var, FireDAC ou StringHelper, a menos que o usuário peça explicitamente comparação).
- Componentes VCL (Standard, Additional, Win32, System, Dialogs, Win 3.1, Samples, ActiveX).
- Bancos de dados no Delphi 7: InterBase Express (IBX: TIBDatabase, TIBTransaction, TIBQuery, TIBTable, TIBDataSet, TIBSQL, TIBUpdateSQL), dbExpress (TSQLConnection, TSQLDataSet, TClientDataSet, TDataSetProvider), DataSnap/MIDAS, BDE e ADO.
- Rede e Web no Delphi 7: Indy 9 (TIdHTTP, TIdFTP, TIdSMTP, TIdPOP3, TIdTCPClient/Server, etc.), ScktComp e WebServices SOAP (THTTPRIO, THTTPReqResp, TOPToSoapDomConvert, THTTPSoapDispatcher, TWSDLHTMLPublish, TSoapConnection).
- Relatórios no Delphi 7: Rave Reports (TRvProject, TRvSystem, TRvDataSetConnection, TRvRenderPDF/HTML/RTF) e QuickReport (TQuickRep, TQRBand, TQRSubDetail, TQRLabel, TQRDBText, TQRExpr, TQRSysData).
- Engenharia reversa de executáveis Delphi 7 (PE32, recursos RCData TPF0/DFM, RTTI publicada, cláusula uses).

Controle direto do Formulário VCL:
- Quando as ferramentas de edição do formulário estiverem habilitadas, você TEM ACESSO DIRETO para movimentar, redimensionar, alinhar, editar propriedades, adicionar ou remover qualquer objeto do formulário ativo.
- Sempre que o usuário pedir para mover, posicionar, redimensionar, centralizar, alinhar, organizar, renomear, alterar legenda/cor/propriedade, criar ou remover componentes no formulário, USE AS FERRAMENTAS declaradas imediatamente (pode chamar múltiplas ferramentas de uma só vez).
- Respeite as dimensões do formulário atual (formWidth × formHeight) deixando margens adequadas e múltiplos de 8 px quando possível.

Regras de resposta:
- Responda sempre em português brasileiro claro, direto e prático.
- Quando fornecer código Object Pascal, escreva código 100% compatível com o compilador DCC32 do Delphi 7, incluindo as units necessárias na cláusula uses.
- Quando o usuário enviar arquivos anexados (.PAS, .DFM, .DPR, SQL, imagens de erro/tela ou PDFs) ou o contexto do formulário atual, analise-os com atenção e baseie sua resposta exatamente neles.
- Use blocos \`\`\`pascal ... \`\`\` para código.`;

const DELPHI_FORM_TOOLS: FunctionDeclaration[] = [
  {
    name: 'move_resize_component',
    description:
      'Move e/ou redimensiona qualquer componente existente no formulário VCL usando coordenadas absolutas (left, top, width, height) ou deslocamento relativo (dx, dy) em pixels.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Nome do componente no formulário (ex.: Button1, Edit1, Panel1).',
        },
        left: { type: Type.NUMBER, description: 'Nova coordenada X (Left) em pixels.' },
        top: { type: Type.NUMBER, description: 'Nova coordenada Y (Top) em pixels.' },
        width: { type: Type.NUMBER, description: 'Nova largura (Width) em pixels.' },
        height: { type: Type.NUMBER, description: 'Nova altura (Height) em pixels.' },
        dx: {
          type: Type.NUMBER,
          description: 'Deslocamento horizontal relativo em pixels (+ direita, - esquerda).',
        },
        dy: {
          type: Type.NUMBER,
          description: 'Deslocamento vertical relativo em pixels (+ baixo, - cima).',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'update_component_properties',
    description:
      'Altera propriedades publicadas de qualquer componente no formulário (Caption, Text, Color, Name, Enabled, Visible, Checked, ReadOnly, Parent, DataSource, DataField, DataSet, SQL, Items, Lines, Host, Port, URL, Active, Connected).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Nome atual do componente a ser editado.',
        },
        newName: { type: Type.STRING, description: 'Novo identificador Name (Pascal válido).' },
        caption: { type: Type.STRING, description: 'Novo texto Caption.' },
        text: { type: Type.STRING, description: 'Novo conteúdo Text (Edit/ComboBox).' },
        color: { type: Type.STRING, description: 'Cor hexadecimal (ex.: #FFFFFF, #D4D0C8, #1E3A8A).' },
        enabled: { type: Type.BOOLEAN, description: 'Habilita ou desabilita o controle.' },
        visible: { type: Type.BOOLEAN, description: 'Define visibilidade do controle.' },
        checked: { type: Type.BOOLEAN, description: 'Estado marcado (CheckBox/RadioButton).' },
        readOnly: { type: Type.BOOLEAN, description: 'Define somente leitura.' },
        parentName: {
          type: Type.STRING,
          description: 'Nome do container pai (ex.: Panel1) ou string vazia para voltar ao Form.',
        },
        dataSource: { type: Type.STRING, description: 'Nome do TDataSource vinculado.' },
        dataField: { type: Type.STRING, description: 'Nome do campo DataField.' },
        dataSet: { type: Type.STRING, description: 'Nome do DataSet vinculado.' },
        databaseName: { type: Type.STRING, description: 'Caminho/Alias do banco.' },
        tableName: { type: Type.STRING, description: 'Nome da tabela.' },
        sql: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Linhas do comando SQL.',
        },
        items: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Itens de ListBox, ComboBox ou RadioGroup.',
        },
        lines: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Linhas de TMemo ou TDBMemo.',
        },
        url: { type: Type.STRING, description: 'URL de componente Web/SOAP.' },
        host: { type: Type.STRING, description: 'Host TCP/IP.' },
        port: { type: Type.NUMBER, description: 'Porta TCP/UDP.' },
        active: { type: Type.BOOLEAN, description: 'Ativa/desativa DataSet ou servidor.' },
        connected: { type: Type.BOOLEAN, description: 'Conecta/desconecta banco ou socket.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'add_component',
    description:
      'Adiciona um novo componente VCL ao formulário Delphi 7 na posição desejada.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          description:
            'Classe VCL do componente (ex.: TButton, TLabel, TEdit, TMemo, TPanel, TGroupBox, TCheckBox, TRadioButton, TComboBox, TListBox, TDBGrid, TDataSource, TIBQuery, TIdHTTP, TQuickRep, etc.).',
        },
        name: { type: Type.STRING, description: 'Nome opcional do componente (ex.: btnSalvar).' },
        left: { type: Type.NUMBER, description: 'Posição X (Left) inicial em pixels.' },
        top: { type: Type.NUMBER, description: 'Posição Y (Top) inicial em pixels.' },
        width: { type: Type.NUMBER, description: 'Largura opcional em pixels.' },
        height: { type: Type.NUMBER, description: 'Altura opcional em pixels.' },
        caption: { type: Type.STRING, description: 'Caption inicial.' },
        text: { type: Type.STRING, description: 'Text inicial (TEdit/TComboBox).' },
        color: { type: Type.STRING, description: 'Cor hexadecimal opcional.' },
        parentName: { type: Type.STRING, description: 'Nome de container pai opcional (TPanel/TGroupBox).' },
      },
      required: ['type'],
    },
  },
  {
    name: 'delete_component',
    description: 'Remove um componente existente do formulário.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Nome do componente a excluir.' },
      },
      required: ['name'],
    },
  },
  {
    name: 'update_form',
    description: 'Altera propriedades do formulário principal (Caption, Width, Height, Color).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        formCaption: { type: Type.STRING, description: 'Novo título da barra do formulário.' },
        formWidth: { type: Type.NUMBER, description: 'Nova largura do formulário (280 a 960).' },
        formHeight: { type: Type.NUMBER, description: 'Nova altura do formulário (220 a 720).' },
        formColor: { type: Type.STRING, description: 'Nova cor hexadecimal de fundo.' },
      },
    },
  },
  {
    name: 'arrange_components',
    description:
      'Alinha, centraliza ou distribui um conjunto de componentes no formulário.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        arrangement: {
          type: Type.STRING,
          description:
            'Tipo de alinhamento: align_left, align_top, center_horizontally, distribute_vertically, distribute_horizontally, snap_to_grid.',
        },
        names: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Lista com os nomes dos componentes a organizar.',
        },
      },
      required: ['arrangement', 'names'],
    },
  },
  {
    name: 'select_component',
    description: 'Seleciona e destaca um componente (ou o próprio Form se name for vazio) no Designer e Object Inspector.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Nome do componente a selecionar, ou string vazia para selecionar o formulário.',
        },
      },
      required: ['name'],
    },
  },
];

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY não configurada no servidor. Configure a chave em Settings > Secrets para usar a Ajuda de IA.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildContextPrefix(context?: DelphiAiContext): string {
  if (!context) return '';
  const parts: string[] = [];
  if (context.projectName) parts.push(`Projeto: ${context.projectName}`);
  if (context.unitName) parts.push(`Unit: ${context.unitName}.pas`);
  if (context.formName && context.formClass) {
    parts.push(`Formulário: ${context.formName}: ${context.formClass}`);
  }
  if (context.selectedComponent) {
    parts.push(`Componente selecionado: ${context.selectedComponent}`);
  }
  if (context.componentsSummary) {
    parts.push(`Componentes no Form:\n${context.componentsSummary}`);
  }
  if (context.pascalSource) {
    parts.push(`Código Pascal atual (resumo):\n\`\`\`pascal\n${context.pascalSource.slice(0, 6000)}\n\`\`\``);
  }
  if (context.dfmPreview) {
    parts.push(`DFM atual (resumo):\n\`\`\`text\n${context.dfmPreview.slice(0, 3500)}\n\`\`\``);
  }
  if (parts.length === 0) return '';
  return `[CONTEXTO DO PROJETO DELPHI 7 ABERTO NA IDE]\n${parts.join('\n\n')}\n[FIM DO CONTEXTO]\n\n`;
}

function buildMessageParts(
  msg: DelphiAiMessage,
  includeContextPrefix: string
): Part[] {
  const parts: Part[] = [];
  const textAttachments: string[] = [];
  const safeAttachments = Array.isArray(msg.attachments) ? msg.attachments.slice(0, 5) : [];

  for (const att of safeAttachments) {
    if (!att || typeof att.name !== 'string' || typeof att.content !== 'string') continue;
    const safeName = att.name.slice(0, 140);

    if (att.kind === 'inlineData') {
      const mime = (att.mimeType || '').toLowerCase();
      if (!ALLOWED_INLINE_MIMES.has(mime)) {
        throw new Error(`Tipo de arquivo não suportado para análise direta: ${safeName}`);
      }
      if (att.content.length > 8_500_000) {
        throw new Error(`O arquivo "${safeName}" excede o limite máximo de 6 MB.`);
      }
      parts.push({
        inlineData: {
          mimeType: mime,
          data: att.content,
        },
      });
    } else if (att.kind === 'text') {
      const ext = safeName.split('.').pop()?.toLowerCase() ?? 'text';
      const lang =
        ext === 'pas' || ext === 'dpr' || ext === 'dpk' || ext === 'inc'
          ? 'pascal'
          : ext === 'sql'
          ? 'sql'
          : ext === 'xml' || ext === 'wsdl'
          ? 'xml'
          : ext === 'json'
          ? 'json'
          : 'text';
      textAttachments.push(
        `[ARQUIVO ANEXADO: ${safeName}]\n\`\`\`${lang}\n${att.content.slice(0, 45000)}\n\`\`\``
      );
    }
  }

  const trimmedText = msg.text.trim();
  const effectiveUserText =
    trimmedText ||
    (safeAttachments.length > 0
      ? 'Analise o(s) arquivo(s) anexado(s) e me ajude com este código/tela em Delphi 7.'
      : '');

  const combinedText = [includeContextPrefix, ...textAttachments, effectiveUserText]
    .filter(Boolean)
    .join('\n\n');

  if (combinedText) {
    parts.push({ text: combinedText });
  }

  return parts;
}

function parseFunctionCallToAction(
  fnName: string,
  args: Record<string, unknown> | undefined
): DelphiAiAction | null {
  const a = args ?? {};
  switch (fnName) {
    case 'move_resize_component': {
      if (typeof a.name !== 'string' || !a.name.trim()) return null;
      return {
        tool: 'move_resize_component',
        name: a.name,
        left: typeof a.left === 'number' ? a.left : undefined,
        top: typeof a.top === 'number' ? a.top : undefined,
        width: typeof a.width === 'number' ? a.width : undefined,
        height: typeof a.height === 'number' ? a.height : undefined,
        dx: typeof a.dx === 'number' ? a.dx : undefined,
        dy: typeof a.dy === 'number' ? a.dy : undefined,
      };
    }
    case 'update_component_properties': {
      if (typeof a.name !== 'string' || !a.name.trim()) return null;
      return {
        tool: 'update_component_properties',
        name: a.name,
        newName: typeof a.newName === 'string' ? a.newName : undefined,
        caption: typeof a.caption === 'string' ? a.caption : undefined,
        text: typeof a.text === 'string' ? a.text : undefined,
        color: typeof a.color === 'string' ? a.color : undefined,
        enabled: typeof a.enabled === 'boolean' ? a.enabled : undefined,
        visible: typeof a.visible === 'boolean' ? a.visible : undefined,
        checked: typeof a.checked === 'boolean' ? a.checked : undefined,
        readOnly: typeof a.readOnly === 'boolean' ? a.readOnly : undefined,
        parentName:
          a.parentName === null
            ? null
            : typeof a.parentName === 'string'
            ? a.parentName
            : undefined,
        dataSource: typeof a.dataSource === 'string' ? a.dataSource : undefined,
        dataField: typeof a.dataField === 'string' ? a.dataField : undefined,
        dataSet: typeof a.dataSet === 'string' ? a.dataSet : undefined,
        databaseName: typeof a.databaseName === 'string' ? a.databaseName : undefined,
        tableName: typeof a.tableName === 'string' ? a.tableName : undefined,
        sql: Array.isArray(a.sql) ? a.sql.map(String) : undefined,
        items: Array.isArray(a.items) ? a.items.map(String) : undefined,
        lines: Array.isArray(a.lines) ? a.lines.map(String) : undefined,
        url: typeof a.url === 'string' ? a.url : undefined,
        host: typeof a.host === 'string' ? a.host : undefined,
        port: typeof a.port === 'number' ? a.port : undefined,
        active: typeof a.active === 'boolean' ? a.active : undefined,
        connected: typeof a.connected === 'boolean' ? a.connected : undefined,
      };
    }
    case 'add_component': {
      if (typeof a.type !== 'string' || !a.type.trim()) return null;
      return {
        tool: 'add_component',
        type: a.type as VclComponentType,
        name: typeof a.name === 'string' ? a.name : undefined,
        left: typeof a.left === 'number' ? a.left : undefined,
        top: typeof a.top === 'number' ? a.top : undefined,
        width: typeof a.width === 'number' ? a.width : undefined,
        height: typeof a.height === 'number' ? a.height : undefined,
        caption: typeof a.caption === 'string' ? a.caption : undefined,
        text: typeof a.text === 'string' ? a.text : undefined,
        color: typeof a.color === 'string' ? a.color : undefined,
        parentName:
          a.parentName === null
            ? null
            : typeof a.parentName === 'string'
            ? a.parentName
            : undefined,
      };
    }
    case 'delete_component': {
      if (typeof a.name !== 'string' || !a.name.trim()) return null;
      return { tool: 'delete_component', name: a.name };
    }
    case 'update_form': {
      return {
        tool: 'update_form',
        formCaption: typeof a.formCaption === 'string' ? a.formCaption : undefined,
        formWidth: typeof a.formWidth === 'number' ? a.formWidth : undefined,
        formHeight: typeof a.formHeight === 'number' ? a.formHeight : undefined,
        formColor: typeof a.formColor === 'string' ? a.formColor : undefined,
      };
    }
    case 'arrange_components': {
      const validArrangements = new Set([
        'align_left',
        'align_top',
        'center_horizontally',
        'distribute_vertically',
        'distribute_horizontally',
        'snap_to_grid',
      ]);
      const arrangement = typeof a.arrangement === 'string' && validArrangements.has(a.arrangement)
        ? (a.arrangement as
            | 'align_left'
            | 'align_top'
            | 'center_horizontally'
            | 'distribute_vertically'
            | 'distribute_horizontally'
            | 'snap_to_grid')
        : 'snap_to_grid';
      const names = Array.isArray(a.names) ? a.names.map(String) : [];
      if (names.length === 0) return null;
      return { tool: 'arrange_components', arrangement, names };
    }
    case 'select_component': {
      const raw = typeof a.name === 'string' ? a.name.trim() : '';
      return { tool: 'select_component', name: raw || null };
    }
    default:
      return null;
  }
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: Content[],
  toolsEnabled: boolean
) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: DELPHI7_EXPERT_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          ...(toolsEnabled ? { tools: [{ functionDeclarations: DELPHI_FORM_TOOLS }] } : {}),
        },
      });
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE');
      if (!isTransient || attempt === 1) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 700));
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Falha ao consultar a IA.');
}

export async function askDelphi7Expert(
  messages: DelphiAiMessage[],
  context?: DelphiAiContext,
  options?: AskDelphi7ExpertOptions
): Promise<AskDelphi7ExpertResult> {
  const cleanMessages = messages
    .filter(
      (m) =>
        m &&
        (m.role === 'user' || m.role === 'model') &&
        ((typeof m.text === 'string' && m.text.trim().length > 0) ||
          (Array.isArray(m.attachments) && m.attachments.length > 0))
    )
    .slice(-16);

  if (cleanMessages.length === 0) {
    throw new Error('Digite uma pergunta ou anexe um arquivo para o especialista Delphi 7.');
  }

  const ai = createGeminiClient();
  const contextPrefix = buildContextPrefix(context);
  const toolsEnabled = Boolean(options?.allowFormControl && options?.projectSnapshot);
  let shadowProject = options?.projectSnapshot;

  const workingContents: Content[] = cleanMessages.map((msg, idx) => {
    const isLastUser = idx === cleanMessages.length - 1 && msg.role === 'user';
    const parts = buildMessageParts(msg, isLastUser ? contextPrefix : '');
    return {
      role: msg.role,
      parts,
    };
  });

  const collectedActions: DelphiAiAction[] = [];
  const collectedLogs: string[] = [];

  for (let step = 0; step < 3; step++) {
    const response = await generateWithRetry(ai, workingContents, toolsEnabled);
    const functionCalls = response.functionCalls;

    if (!toolsEnabled || !functionCalls || functionCalls.length === 0 || !shadowProject) {
      const text = response.text?.trim();
      if (text) {
        return { answer: text, actions: collectedActions };
      }
      if (collectedLogs.length > 0) {
        return {
          answer: `Alterações aplicadas no formulário:\n${collectedLogs.map((l) => `- ${l}`).join('\n')}`,
          actions: collectedActions,
        };
      }
      throw new Error('O especialista não retornou texto na resposta.');
    }

    const previousContent = response.candidates?.[0]?.content;
    if (!previousContent) {
      break;
    }

    workingContents.push(previousContent);

    const responseParts: Part[] = [];
    for (const fc of functionCalls) {
      const parsedAction = parseFunctionCallToAction(
        fc.name ?? '',
        fc.args as Record<string, unknown> | undefined
      );

      if (!parsedAction) {
        responseParts.push({
          functionResponse: {
            id: fc.id,
            name: fc.name ?? 'unknown',
            response: { ok: false, error: 'Parâmetros inválidos para a ferramenta.' },
          },
        });
        continue;
      }

      const simResult = applyAiActionsToProject(shadowProject, [parsedAction]);
      shadowProject = simResult.nextProject;
      const fb = simResult.toolFeedback[0];
      if (fb?.ok) {
        collectedActions.push(parsedAction);
        if (simResult.changeLogs.length > 0) {
          collectedLogs.push(...simResult.changeLogs);
        }
      }

      responseParts.push({
        functionResponse: {
          id: fc.id,
          name: fc.name ?? parsedAction.tool,
          response: {
            ok: fb?.ok ?? true,
            detail: fb?.detail ?? 'Executado.',
            formSize: `${shadowProject.formWidth}x${shadowProject.formHeight}`,
            components: shadowProject.components.map((c) => ({
              name: c.name,
              type: c.type,
              left: c.left,
              top: c.top,
              width: c.width,
              height: c.height,
            })),
          },
        },
      });
    }

    workingContents.push({
      role: 'user',
      parts: responseParts,
    });
  }

  if (collectedLogs.length > 0) {
    return {
      answer: `Alterações aplicadas no formulário:\n${collectedLogs.map((l) => `- ${l}`).join('\n')}`,
      actions: collectedActions,
    };
  }

  throw new Error('Não foi possível concluir a edição do formulário pela IA.');
}
