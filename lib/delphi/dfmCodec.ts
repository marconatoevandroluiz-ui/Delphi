import { COMPONENT_REGISTRY, KNOWN_VCL_TYPE_SET } from './componentRegistry';
import type { DelphiProject, VclComponent, VclComponentType } from './types';

const KNOWN_VCL_TYPES = KNOWN_VCL_TYPE_SET;

export function delphiColorToHex(color: string | undefined, fallback = '#D4D0C8'): string {
  if (!color) return fallback;
  const normalized = color.trim();
  if (normalized.startsWith('#')) return normalized;
  const map: Record<string, string> = {
    clBtnFace: '#D4D0C8',
    clWindow: '#FFFFFF',
    clWhite: '#FFFFFF',
    clBlack: '#000000',
    clSilver: '#C0C0C0',
    clGray: '#808080',
    clRed: '#DC2626',
    clMaroon: '#7F1D1D',
    clNavy: '#1E3A8A',
    clBlue: '#2563EB',
    clGreen: '#15803D',
    clLime: '#22C55E',
    clYellow: '#EAB308',
    clTeal: '#0F766E',
    clInfoBk: '#FEF9C3',
    clMenu: '#D4D0C8',
    clCream: '#FFFBEB',
    clSkyBlue: '#BAE6FD',
  };
  if (map[normalized]) return map[normalized];
  if (normalized.startsWith('$00')) {
    // Delphi $00BBGGRR
    const hex = normalized.slice(3);
    if (hex.length === 6) {
      const bb = hex.slice(0, 2);
      const gg = hex.slice(2, 4);
      const rr = hex.slice(4, 6);
      return `#${rr}${gg}${bb}`;
    }
  }
  return fallback;
}

export function hexToDelphiColor(hex: string | undefined): string {
  if (!hex) return 'clBtnFace';
  const upper = hex.toUpperCase();
  const reverse: Record<string, string> = {
    '#D4D0C8': 'clBtnFace',
    '#FFFFFF': 'clWindow',
    '#000000': 'clBlack',
    '#C0C0C0': 'clSilver',
    '#808080': 'clGray',
    '#1E3A8A': 'clNavy',
    '#2563EB': 'clBlue',
    '#DC2626': 'clRed',
    '#15803D': 'clGreen',
  };
  if (reverse[upper]) return reverse[upper];
  if (upper.startsWith('#') && upper.length === 7) {
    const rr = upper.slice(1, 3);
    const gg = upper.slice(3, 5);
    const bb = upper.slice(5, 7);
    return `$00${bb}${gg}${rr}`;
  }
  return 'clBtnFace';
}

function unquoteDelphiString(raw: string): string {
  // Handle Delphi string literals like 'Hello''s' + #13#10 + 'World'
  const s = raw.trim();
  let result = '';
  let inStr = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "'") {
      if (inStr && s[i + 1] === "'") {
        result += "'";
        i++;
      } else {
        inStr = !inStr;
      }
    } else if (inStr) {
      result += ch;
    } else if (ch === '#') {
      let num = '';
      let j = i + 1;
      while (j < s.length && /[0-9]/.test(s[j])) {
        num += s[j];
        j++;
      }
      if (num) {
        result += String.fromCharCode(Number(num));
        i = j - 1;
      }
    }
  }
  return result;
}

export function parseTextDfm(dfmText: string): {
  formName: string;
  formClass: string;
  formCaption: string;
  formWidth: number;
  formHeight: number;
  formColor: string;
  components: VclComponent[];
} {
  const lines = dfmText.split(/\r?\n/);
  let formName = 'Form1';
  let formClass = 'TForm1';
  let formCaption = 'Form1';
  let formWidth = 560;
  let formHeight = 380;
  let formColor = '#D4D0C8';
  const components: VclComponent[] = [];

  interface Frame {
    isRoot: boolean;
    comp?: Partial<VclComponent>;
    id: string;
  }

  const stack: Frame[] = [];
  let inListProp: string | null = null;
  let listItems: string[] = [];
  let inCollection = false;
  let collectionItemDepth = 0;
  let tabOrderCounter = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    let line = lines[idx].trim();
    if (!line) continue;

    // Ignorar blocos de coleção (Columns = < item ... end >) sem corromper a pilha de objetos
    if (inCollection) {
      if (/^item\b/i.test(line)) {
        collectionItemDepth++;
      } else if (/^end\b/i.test(line)) {
        collectionItemDepth = Math.max(0, collectionItemDepth - 1);
        if (line.endsWith('>') && collectionItemDepth === 0) {
          inCollection = false;
        }
      } else if (line.endsWith('>') && collectionItemDepth === 0) {
        inCollection = false;
      }
      continue;
    }

    if (inListProp) {
      if (line.endsWith(')')) {
        const beforeParen = line.slice(0, -1).trim();
        if (beforeParen.startsWith("'") || beforeParen.startsWith('#')) {
          listItems.push(unquoteDelphiString(beforeParen));
        }
        const top = stack[stack.length - 1];
        if (top && !top.isRoot && top.comp) {
          if (
            inListProp === 'Items.Strings' ||
            inListProp === 'Tabs.Strings' ||
            inListProp === 'Pages.Strings' ||
            inListProp === 'Sections.Strings' ||
            inListProp === 'Actions.Strings' ||
            inListProp === 'Reports.Strings'
          ) {
            top.comp.items = [...listItems];
          }
          if (
            inListProp === 'Lines.Strings' ||
            inListProp === 'HTMLDoc.Strings' ||
            inListProp === 'XML.Strings'
          ) {
            top.comp.lines = [...listItems];
          }
          if (
            inListProp === 'SQL.Strings' ||
            inListProp === 'SelectSQL.Strings' ||
            inListProp === 'Code.Strings'
          ) {
            top.comp.sql = [...listItems];
          }
        }
        inListProp = null;
        listItems = [];
      } else if (line.startsWith("'") || line.startsWith('#')) {
        listItems.push(unquoteDelphiString(line));
      }
      continue;
    }

    const objMatch = line.match(/^(?:object|inherited|inline)\s+([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)/i);
    if (objMatch) {
      const objName = objMatch[1];
      const objClass = objMatch[2];
      if (stack.length === 0) {
        formName = objName;
        formClass = objClass;
        stack.push({ isRoot: true, id: 'root' });
      } else {
        const parentFrame = stack[stack.length - 1];
        const parentId = parentFrame.isRoot ? null : parentFrame.id;
        const mappedType: VclComponentType = KNOWN_VCL_TYPES.has(objClass)
          ? (objClass as VclComponentType)
          : 'TPanel';
        const id = `comp_${objName}_${components.length + 1}`;
        const newComp: VclComponent = {
          id,
          name: objName,
          type: mappedType,
          parentId,
          left: 16,
          top: 16,
          width: 100,
          height: 28,
          enabled: true,
          visible: true,
          tabOrder: tabOrderCounter++,
          events: {},
        };
        // Inserir em pré-ordem (pai antes dos filhos)
        components.push(newComp);
        stack.push({
          isRoot: false,
          id,
          comp: newComp,
        });
      }
      continue;
    }

    if (/^end$/i.test(line)) {
      stack.pop();
      continue;
    }

    // Continuação de string multi-linha ('abc' + \n 'def')
    while (line.endsWith('+') && idx + 1 < lines.length) {
      idx++;
      line = line + ' ' + lines[idx].trim();
    }

    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();

    if (val === '(') {
      inListProp = key;
      listItems = [];
      continue;
    }

    if (val === '<') {
      inCollection = true;
      collectionItemDepth = 0;
      continue;
    }
    if (val === '<>') {
      continue;
    }

    const current = stack[stack.length - 1];
    if (!current) continue;

    if (current.isRoot) {
      if (key === 'Caption') formCaption = unquoteDelphiString(val);
      if (key === 'Width' || key === 'ClientWidth') formWidth = Math.max(120, Number(val) || 560);
      if (key === 'Height' || key === 'ClientHeight') formHeight = Math.max(120, Number(val) || 380);
      if (key === 'Color') formColor = delphiColorToHex(val, '#D4D0C8');
    } else if (current.comp) {
      const c = current.comp;
      switch (key) {
        case 'Left':
          c.left = Number(val) || 0;
          break;
        case 'Top':
          c.top = Number(val) || 0;
          break;
        case 'Width':
          c.width = Math.max(16, Number(val) || 80);
          break;
        case 'Height':
          c.height = Math.max(16, Number(val) || 24);
          break;
        case 'Caption':
        case 'TitleSetup':
          c.caption = unquoteDelphiString(val);
          break;
        case 'Text':
        case 'Expression':
          c.text = unquoteDelphiString(val);
          break;
        case 'Color':
          c.color = delphiColorToHex(val, '#FFFFFF');
          break;
        case 'Enabled':
          c.enabled = val.toLowerCase() === 'true';
          break;
        case 'Visible':
          c.visible = val.toLowerCase() === 'true';
          break;
        case 'Checked':
          c.checked = val.toLowerCase() === 'true';
          break;
        case 'ReadOnly':
          c.readOnly = val.toLowerCase() === 'true';
          break;
        case 'Max':
          c.max = Number(val) || 100;
          break;
        case 'Min':
          c.min = Number(val) || 0;
          break;
        case 'Position':
        case 'Zoom':
        case 'ZoomFactor':
          c.position = Number(val) || 0;
          break;
        case 'Interval':
        case 'IdleTimeOut':
          c.interval = Number(val) || 1000;
          break;
        case 'DatabaseName':
          c.databaseName = unquoteDelphiString(val);
          break;
        case 'ConnectionName':
          c.connectionName = unquoteDelphiString(val);
          break;
        case 'DriverName':
          c.driverName = unquoteDelphiString(val);
          break;
        case 'SQLConnection':
          c.sqlConnection = val.trim();
          break;
        case 'StoredProcName':
        case 'ProcedureName':
          c.storedProcName = unquoteDelphiString(val);
          break;
        case 'ConnectionString':
          c.connectionString = unquoteDelphiString(val);
          break;
        case 'CommandType':
          c.commandType = val.trim();
          break;
        case 'CommandText':
          c.sql = unquoteDelphiString(val).split('\n');
          break;
        case 'TableName':
          c.tableName = unquoteDelphiString(val);
          break;
        case 'Connected':
          c.connected = val.toLowerCase() === 'true';
          break;
        case 'Active':
          c.active = val.toLowerCase() === 'true';
          break;
        case 'DataSet':
          c.dataSet = val.trim();
          break;
        case 'AutoEdit':
        case 'Passive':
        case 'AllowCookies':
        case 'OnlyWhenIdle':
        case 'UseUTF8InHeader':
          c.autoEdit = val.toLowerCase() === 'true';
          break;
        case 'ProviderName':
          c.providerName = unquoteDelphiString(val);
          break;
        case 'FileName':
        case 'SourceXmlFile':
        case 'XMLDataFile':
        case 'HTMLFile':
        case 'ProjectFile':
        case 'OutputFileName':
          c.fileName = unquoteDelphiString(val);
          break;
        case 'Title':
          if (c.type === 'TChartfx') {
            c.caption = unquoteDelphiString(val);
          } else {
            c.title = unquoteDelphiString(val);
          }
          break;
        case 'TitlePreview':
        case 'ReportTitle':
          c.title = unquoteDelphiString(val);
          break;
        case 'Filter':
          c.filter = unquoteDelphiString(val);
          break;
        case 'DefaultExt':
          c.defaultExt = unquoteDelphiString(val);
          break;
        case 'InitialDir':
        case 'Directory':
        case 'Path':
          c.initialDir = unquoteDelphiString(val);
          break;
        case 'Mask':
          c.mask = unquoteDelphiString(val);
          break;
        case 'Drive':
          c.drive = unquoteDelphiString(val).slice(0, 1).toUpperCase();
          break;
        case 'DdeService':
          c.ddeService = unquoteDelphiString(val);
          break;
        case 'DdeTopic':
          c.ddeTopic = unquoteDelphiString(val);
          break;
        case 'DdeItem':
          c.ddeItem = unquoteDelphiString(val);
          break;
        case 'Progress':
        case 'Value':
          c.position = Number(val) || 0;
          break;
        case 'MinValue':
          c.min = Number(val) || 0;
          break;
        case 'MaxValue':
          c.max = Number(val) || 100;
          break;
        case 'Kind':
        case 'DefaultDest':
        case 'BandType':
        case 'Units':
        case 'Data':
        case 'Shape':
          c.gaugeKind = val.trim();
          break;
        case 'ForeColor':
          c.foreColor = delphiColorToHex(val, '#0A246A');
          break;
        case 'BackColor':
          c.color = delphiColorToHex(val, '#FFFFFF');
          break;
        case 'ShowText':
          c.showText = val.toLowerCase() === 'true';
          break;
        case 'ForegroundIndex':
          c.foregroundIndex = Number(val) || 0;
          break;
        case 'BackgroundIndex':
          c.backgroundIndex = Number(val) || 15;
          break;
        case 'GridOrdering':
          c.gridOrdering = val.trim();
          break;
        case 'Increment':
          c.increment = Math.max(1, Number(val) || 1);
          break;
        case 'CalendarDate':
          c.calendarDate = unquoteDelphiString(val);
          break;
        case 'Root':
          c.rootFolder = unquoteDelphiString(val);
          break;
        case 'WatchSubTree':
          c.watchSubTree = val.toLowerCase() === 'true';
          break;
        case 'TitleText':
        case 'GraphTitle':
        case 'uiMode':
          c.caption = unquoteDelphiString(val);
          break;
        case 'ChartType':
        case 'GraphType':
          c.gaugeKind = val.trim();
          break;
        case 'Movie':
          c.url = unquoteDelphiString(val);
          break;
        case 'src':
          c.fileName = unquoteDelphiString(val);
          break;
        case 'Language':
        case 'Encoding':
        case 'SOAPServerIID':
          c.driverName = unquoteDelphiString(val);
          break;
        case 'Playing':
        case 'AllowUI':
          c.active = val.toLowerCase() === 'true';
          break;
        case 'ShowGridLines':
        case 'ShowToolbar':
        case 'Loop':
        case 'AddressBar':
        case 'ShowProgress':
        case 'Stretch':
        case 'ShowSetup':
          c.showText = val.toLowerCase() === 'true';
          break;
        case 'FindText':
          c.findText = unquoteDelphiString(val);
          break;
        case 'ReplaceText':
          c.replaceText = unquoteDelphiString(val);
          break;
        case 'ServerName':
        case 'Username':
        case 'UserName':
        case 'ServerSoftware':
          c.serverName = unquoteDelphiString(val);
          break;
        case 'Host':
        case 'Address':
        case 'MulticastGroup':
          c.host = unquoteDelphiString(val);
          break;
        case 'Port':
          if (c.type === 'THTTPRIO') {
            c.childName = unquoteDelphiString(val);
          } else {
            c.port = Number(val) || 211;
          }
          break;
        case 'DefaultPort':
          c.port = Number(val) || 211;
          break;
        case 'URL':
        case 'LocationURL':
        case 'TargetNamespace':
        case 'WebDispatch':
          c.url = unquoteDelphiString(val);
          break;
        case 'WSDLLocation':
          c.wsdlLocation = unquoteDelphiString(val);
          break;
        case 'Service':
          c.service = unquoteDelphiString(val);
          break;
        case 'SoapAction':
          c.soapAction = unquoteDelphiString(val);
          break;
        case 'ComputerName':
          c.computerName = unquoteDelphiString(val);
          break;
        case 'ObjectBroker':
          c.objectBroker = val.trim();
          break;
        case 'Connection':
        case 'ParentConnection':
        case 'DdeConv':
        case 'ServerConv':
        case 'Dispatcher':
        case 'Converter':
        case 'Engine':
        case 'Master':
        case 'FooterBand':
          c.connectionName = val.trim();
          break;
        case 'ChildName':
          c.childName = unquoteDelphiString(val);
          break;
        case 'AliasName':
          c.aliasName = unquoteDelphiString(val);
          break;
        case 'SessionName':
          c.sessionName = unquoteDelphiString(val);
          break;
        case 'Source':
          c.dataSet = val.trim();
          break;
        case 'Destination':
          c.destination = val.trim();
          break;
        case 'Mode':
          c.batchMode = val.trim();
          break;
        case 'DataSource':
          c.dataSource = val.trim();
          break;
        case 'DataField':
        case 'DataSetField':
          c.dataField = unquoteDelphiString(val);
          break;
        case 'TabOrder':
          c.tabOrder = Number(val) || 0;
          break;
        case 'ItemIndex':
        case 'TabIndex':
        case 'PageIndex':
          c.itemIndex = Number(val);
          break;
        case 'Font.Size':
          c.font = { name: c.font?.name || 'MS Sans Serif', size: Number(val) || 8, color: c.font?.color || '#000000', ...c.font };
          c.font.size = Number(val) || 8;
          break;
        case 'Font.Height': {
          const px = Math.abs(Number(val) || 11);
          const pt = Math.max(6, Math.round((px * 72) / 96));
          c.font = { name: c.font?.name || 'MS Sans Serif', size: pt, color: c.font?.color || '#000000', ...c.font };
          c.font.size = pt;
          break;
        }
        case 'Font.Color':
          c.font = { name: c.font?.name || 'MS Sans Serif', size: c.font?.size || 8, color: delphiColorToHex(val, '#000000') };
          break;
        case 'OnClick':
          c.events = { ...c.events, OnClick: val };
          break;
        case 'OnChange':
          c.events = { ...c.events, OnChange: val };
          break;
        case 'OnDblClick':
          c.events = { ...c.events, OnDblClick: val };
          break;
        case 'OnTimer':
          c.events = { ...c.events, OnTimer: val };
          break;
        case 'AfterOpen':
          c.events = { ...c.events, AfterOpen: val };
          break;
        case 'OnShow':
          c.events = { ...c.events, OnShow: val };
          break;
        case 'OnClose':
          c.events = { ...c.events, OnClose: val };
          break;
        case 'OnFind':
          c.events = { ...c.events, OnFind: val };
          break;
        case 'OnReplace':
          c.events = { ...c.events, OnReplace: val };
          break;
        case 'OnApply':
          c.events = { ...c.events, OnApply: val };
          break;
        case 'BeforeConnect':
          c.events = { ...c.events, BeforeConnect: val };
          break;
        case 'AfterConnect':
          c.events = { ...c.events, AfterConnect: val };
          break;
        case 'BeforeDisconnect':
          c.events = { ...c.events, BeforeDisconnect: val };
          break;
        case 'OnDataChange':
          c.events = { ...c.events, OnDataChange: val };
          break;
        case 'OnStateChange':
          c.events = { ...c.events, OnStateChange: val };
          break;
      }
    }
  }

  return { formName, formClass, formCaption, formWidth, formHeight, formColor, components };
}

/**
 * Real Binary TPF0 DFM Decoder (Delphi 4-7 Binary Resource Stream)
 * TPF0 signature = 0x54 0x50 0x46 0x30
 */
function decodeExtended80(bytes: Uint8Array, offset: number): number {
  // IEEE 754 80-bit extended (little-endian): 8 bytes significand + 2 bytes sign/exponent
  const view = new DataView(bytes.buffer, bytes.byteOffset + offset, 10);
  const low = view.getUint32(0, true);
  const high = view.getUint32(4, true);
  const expSign = view.getUint16(8, true);
  const sign = (expSign & 0x8000) !== 0 ? -1 : 1;
  const exp = expSign & 0x7fff;
  if (exp === 0 && low === 0 && high === 0) return 0;
  if (exp === 0x7fff) return sign * Infinity;
  const mantissa = high * 4294967296 + low;
  const val = sign * mantissa * Math.pow(2, exp - 16383 - 63);
  return Number.isFinite(val) ? Number(val.toPrecision(12)) : 0;
}

export function decodeBinaryTpf0(
  bytes: Uint8Array,
  startOffset: number
): { dfmText: string; bytesConsumed: number; truncated: boolean } | null {
  if (
    startOffset + 6 >= bytes.length ||
    bytes[startOffset] !== 0x54 ||
    bytes[startOffset + 1] !== 0x50 ||
    bytes[startOffset + 2] !== 0x46 ||
    bytes[startOffset + 3] !== 0x30
  ) {
    return null;
  }

  let pos = startOffset + 4;
  const maxPos = bytes.length;
  let truncated = false;
  const decoder = new TextDecoder('latin1');
  const utf8Decoder = new TextDecoder('utf-8', { fatal: false });
  const utf16Decoder = new TextDecoder('utf-16le', { fatal: false });
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const lines: string[] = [];

  const readShortStr = (): string | null => {
    if (pos >= maxPos) {
      truncated = true;
      return null;
    }
    const len = bytes[pos++];
    if (pos + len > maxPos) {
      truncated = true;
      return null;
    }
    const str = decoder.decode(bytes.subarray(pos, pos + len));
    pos += len;
    return str;
  };

  const readInt32 = (): number => {
    if (pos + 4 > maxPos) {
      truncated = true;
      return 0;
    }
    const v = view.getInt32(pos, true);
    pos += 4;
    return v;
  };

  const escapeStr = (s: string): string => `'${s.replace(/'/g, "''")}'`;

  const readValue = (propName: string, indent: string): boolean => {
    if (pos >= maxPos) {
      truncated = true;
      return false;
    }
    const vaType = bytes[pos++];
    switch (vaType) {
      case 0: // vaNull
        lines.push(`${indent}${propName} = nil`);
        return true;
      case 1: {
        // vaList
        lines.push(`${indent}${propName} = (`);
        while (pos < maxPos && bytes[pos] !== 0) {
          const itemType = bytes[pos++];
          if (itemType === 6) {
            const s = readShortStr() ?? '';
            lines.push(`${indent}  ${escapeStr(s)}`);
          } else if (itemType === 12) {
            const len = readInt32();
            if (len < 0 || pos + len > maxPos) {
              truncated = true;
              break;
            }
            const s = decoder.decode(bytes.subarray(pos, pos + len));
            pos += len;
            lines.push(`${indent}  ${escapeStr(s)}`);
          } else if (itemType === 18) {
            const charCount = readInt32();
            const byteLen = Math.max(0, charCount * 2);
            if (pos + byteLen > maxPos) {
              truncated = true;
              break;
            }
            const s = utf16Decoder.decode(bytes.subarray(pos, pos + byteLen));
            pos += byteLen;
            lines.push(`${indent}  ${escapeStr(s)}`);
          } else if (itemType === 20) {
            const len = readInt32();
            if (len < 0 || pos + len > maxPos) {
              truncated = true;
              break;
            }
            const s = utf8Decoder.decode(bytes.subarray(pos, pos + len));
            pos += len;
            lines.push(`${indent}  ${escapeStr(s)}`);
          } else {
            break;
          }
        }
        if (pos < maxPos && bytes[pos] === 0) pos++;
        else if (pos >= maxPos) truncated = true;
        lines.push(`${indent})`);
        return true;
      }
      case 2: {
        // vaInt8
        if (pos >= maxPos) {
          truncated = true;
          return false;
        }
        const val = view.getInt8(pos);
        pos += 1;
        lines.push(`${indent}${propName} = ${val}`);
        return true;
      }
      case 3: {
        // vaInt16
        if (pos + 2 > maxPos) {
          truncated = true;
          return false;
        }
        const val = view.getInt16(pos, true);
        pos += 2;
        lines.push(`${indent}${propName} = ${val}`);
        return true;
      }
      case 4: {
        // vaInt32
        const val = readInt32();
        lines.push(`${indent}${propName} = ${val}`);
        return true;
      }
      case 5: {
        // vaExtended (10 bytes IEEE 80-bit)
        if (pos + 10 > maxPos) {
          truncated = true;
          return false;
        }
        const val = decodeExtended80(bytes, pos);
        pos += 10;
        lines.push(`${indent}${propName} = ${val}`);
        return true;
      }
      case 6: {
        // vaString
        const s = readShortStr() ?? '';
        lines.push(`${indent}${propName} = ${escapeStr(s)}`);
        return true;
      }
      case 7: {
        // vaIdent
        const s = readShortStr() ?? '';
        lines.push(`${indent}${propName} = ${s}`);
        return true;
      }
      case 8:
        lines.push(`${indent}${propName} = False`);
        return true;
      case 9:
        lines.push(`${indent}${propName} = True`);
        return true;
      case 10: {
        // vaBinary
        const len = readInt32();
        if (len < 0 || pos + len > maxPos) {
          truncated = true;
          pos = maxPos;
        } else {
          pos += len;
        }
        lines.push(`${indent}${propName} = {}`);
        return true;
      }
      case 11: {
        // vaSet
        const items: string[] = [];
        while (pos < maxPos) {
          const item = readShortStr();
          if (!item) break;
          items.push(item);
        }
        lines.push(`${indent}${propName} = [${items.join(', ')}]`);
        return true;
      }
      case 12: {
        // vaLString
        const len = readInt32();
        if (len < 0 || pos + len > maxPos) {
          truncated = true;
          return false;
        }
        const s = decoder.decode(bytes.subarray(pos, pos + len));
        pos += len;
        lines.push(`${indent}${propName} = ${escapeStr(s)}`);
        return true;
      }
      case 13:
        lines.push(`${indent}${propName} = nil`);
        return true;
      case 14: {
        // vaCollection: itens são listas de propriedades terminadas por 0, coleção termina com 0
        if (pos < maxPos && bytes[pos] === 0) {
          pos++;
          lines.push(`${indent}${propName} = <>`);
          return true;
        }
        lines.push(`${indent}${propName} = <`);
        let itemGuard = 0;
        while (pos < maxPos && bytes[pos] !== 0 && itemGuard < 512) {
          itemGuard++;
          // Prefixo opcional de índice do item (vaInt8/16/32)
          const maybeIdxType = bytes[pos];
          if (maybeIdxType === 2 && pos + 2 <= maxPos) pos += 2;
          else if (maybeIdxType === 3 && pos + 3 <= maxPos) pos += 3;
          else if (maybeIdxType === 4 && pos + 5 <= maxPos) pos += 5;

          lines.push(`${indent}  item`);
          let propGuard = 0;
          while (pos < maxPos && bytes[pos] !== 0 && propGuard < 256) {
            propGuard++;
            const itemProp = readShortStr();
            if (!itemProp) break;
            if (!readValue(itemProp, `${indent}    `)) break;
          }
          if (pos < maxPos && bytes[pos] === 0) pos++;
          else if (pos >= maxPos) truncated = true;
          lines.push(`${indent}  end`);
        }
        if (pos < maxPos && bytes[pos] === 0) pos++;
        else if (pos >= maxPos) truncated = true;
        lines.push(`${indent}>`);
        return true;
      }
      case 15: {
        // vaSingle (4 bytes IEEE float32)
        if (pos + 4 > maxPos) {
          truncated = true;
          return false;
        }
        const val = Number(view.getFloat32(pos, true).toPrecision(7));
        pos += 4;
        lines.push(`${indent}${propName} = ${val}`);
        return true;
      }
      case 16: {
        // vaCurrency (8 bytes int64 / 10000)
        if (pos + 8 > maxPos) {
          truncated = true;
          return false;
        }
        const raw = view.getBigInt64(pos, true);
        pos += 8;
        lines.push(`${indent}${propName} = ${Number(raw) / 10000}`);
        return true;
      }
      case 17: {
        // vaDate (8 bytes float64 TDateTime)
        if (pos + 8 > maxPos) {
          truncated = true;
          return false;
        }
        const val = view.getFloat64(pos, true);
        pos += 8;
        lines.push(`${indent}${propName} = ${Number.isFinite(val) ? val : 0}`);
        return true;
      }
      case 18: {
        // vaWString (UTF-16LE)
        const charCount = readInt32();
        const byteLen = Math.max(0, charCount * 2);
        if (pos + byteLen > maxPos) {
          truncated = true;
          return false;
        }
        const s = utf16Decoder.decode(bytes.subarray(pos, pos + byteLen));
        pos += byteLen;
        lines.push(`${indent}${propName} = ${escapeStr(s)}`);
        return true;
      }
      case 19: {
        // vaInt64
        if (pos + 8 > maxPos) {
          truncated = true;
          return false;
        }
        const val = view.getBigInt64(pos, true);
        pos += 8;
        lines.push(`${indent}${propName} = ${val.toString()}`);
        return true;
      }
      case 20: {
        // vaUTF8String
        const len = readInt32();
        if (len < 0 || pos + len > maxPos) {
          truncated = true;
          return false;
        }
        const s = utf8Decoder.decode(bytes.subarray(pos, pos + len));
        pos += len;
        lines.push(`${indent}${propName} = ${escapeStr(s)}`);
        return true;
      }
      default:
        return false;
    }
  };

  const readObject = (depth: number): boolean => {
    if (pos >= maxPos || depth > 16) {
      if (pos >= maxPos) truncated = true;
      return false;
    }
    const indent = '  '.repeat(depth);

    // Optional FilerFlags prefix (0xF0..0xFF)
    if ((bytes[pos] & 0xf0) === 0xf0) {
      const flags = bytes[pos++];
      if (flags & 0x02) {
        if (pos >= maxPos) {
          truncated = true;
          return false;
        }
        const valType = bytes[pos++];
        if (valType === 2) pos += 1;
        else if (valType === 3) pos += 2;
        else if (valType === 4) pos += 4;
      }
    }

    const className = readShortStr();
    const objName = readShortStr();
    if (!className || !objName || !/^[A-Za-z_]\w*$/.test(className) || !/^[A-Za-z_]\w*$/.test(objName)) {
      return false;
    }

    lines.push(`${indent}object ${objName}: ${className}`);

    // Properties loop
    let safety = 0;
    while (pos < maxPos && bytes[pos] !== 0 && safety < 512) {
      safety++;
      const propName = readShortStr();
      if (!propName || !/^[A-Za-z_.0-9]+$/.test(propName)) break;
      if (!readValue(propName, `${indent}  `)) break;
    }
    if (pos < maxPos && bytes[pos] === 0) pos++;
    else if (pos >= maxPos) truncated = true;

    // Children loop
    safety = 0;
    while (pos < maxPos && bytes[pos] !== 0 && safety < 256) {
      safety++;
      if (!readObject(depth + 1)) break;
    }
    if (pos < maxPos && bytes[pos] === 0) pos++;
    else if (pos >= maxPos) truncated = true;

    lines.push(`${indent}end`);
    return true;
  };

  const ok = readObject(0);
  if (!ok || lines.length < 3) return null;

  return {
    dfmText: lines.join('\n'),
    bytesConsumed: pos - startOffset,
    truncated,
  };
}

export function serializeToDfm(project: DelphiProject): string {
  const lines: string[] = [];
  lines.push(`object ${project.formName}: ${project.formClass}`);
  lines.push(`  Left = 240`);
  lines.push(`  Top = 140`);
  lines.push(`  Width = ${project.formWidth}`);
  lines.push(`  Height = ${project.formHeight}`);
  lines.push(`  Caption = '${project.formCaption.replace(/'/g, "''")}'`);
  lines.push(`  Color = ${hexToDelphiColor(project.formColor)}`);
  lines.push(`  Font.Charset = DEFAULT_CHARSET`);
  lines.push(`  Font.Color = clWindowText`);
  lines.push(`  Font.Height = -11`);
  lines.push(`  Font.Name = 'MS Sans Serif'`);
  lines.push(`  Font.Style = []`);
  lines.push(`  OldCreateOrder = False`);
  lines.push(`  PixelsPerInch = 96`);
  lines.push(`  TextHeight = 13`);

  const renderChildren = (parentId: string | null, indent: string) => {
    const children = project.components.filter((c) => c.parentId === parentId);
    for (const c of children) {
      lines.push(`${indent}object ${c.name}: ${c.type}`);
      lines.push(`${indent}  Left = ${Math.round(c.left)}`);
      lines.push(`${indent}  Top = ${Math.round(c.top)}`);
      const isNonVisual = Boolean(COMPONENT_REGISTRY[c.type]?.isNonVisual);
      if (!isNonVisual) {
        lines.push(`${indent}  Width = ${Math.round(c.width)}`);
        lines.push(`${indent}  Height = ${Math.round(c.height)}`);
      }
      if (c.caption !== undefined) {
        const captionKey =
          c.type === 'TVtChart'
            ? 'TitleText'
            : c.type === 'TGraph'
            ? 'GraphTitle'
            : c.type === 'TWindowsMediaPlayer'
            ? 'uiMode'
            : c.type === 'TChartfx'
            ? 'Title'
            : c.type === 'TRvSystem'
            ? 'TitleSetup'
            : 'Caption';
        lines.push(`${indent}  ${captionKey} = '${c.caption.replace(/'/g, "''")}'`);
      }
      if (c.text !== undefined) {
        const textKey =
          c.type === 'TQRGroup' || c.type === 'TQRExpr' ? 'Expression' : 'Text';
        lines.push(`${indent}  ${textKey} = '${c.text.replace(/'/g, "''")}'`);
      }
      if (c.color) {
        lines.push(`${indent}  Color = ${hexToDelphiColor(c.color)}`);
      }
      if (!c.enabled) lines.push(`${indent}  Enabled = False`);
      if (!c.visible) lines.push(`${indent}  Visible = False`);
      if (c.checked !== undefined) {
        lines.push(`${indent}  Checked = ${c.checked ? 'True' : 'False'}`);
      }
      if (c.min !== undefined) lines.push(`${indent}  Min = ${c.min}`);
      if (c.max !== undefined) lines.push(`${indent}  Max = ${c.max}`);
      if (c.position !== undefined) {
        const posKey =
          c.type === 'TQRPreview'
            ? 'Zoom'
            : c.type === 'TRvRenderPreview'
            ? 'ZoomFactor'
            : 'Position';
        lines.push(`${indent}  ${posKey} = ${c.position}`);
      }
      if (c.interval !== undefined) {
        const intervalKey = c.type === 'TIdAntiFreeze' ? 'IdleTimeOut' : 'Interval';
        lines.push(`${indent}  ${intervalKey} = ${c.interval}`);
      }
      if (c.databaseName !== undefined) {
        lines.push(`${indent}  DatabaseName = '${c.databaseName.replace(/'/g, "''")}'`);
      }
      if (c.connectionName !== undefined && c.connectionName !== '') {
        const connKey =
          c.type === 'TSharedConnection'
            ? 'ParentConnection'
            : c.type === 'TDDEClientItem'
            ? 'DdeConv'
            : c.type === 'TDDEServerItem'
            ? 'ServerConv'
            : c.type === 'THTTPSoapDispatcher'
            ? 'Dispatcher'
            : c.type === 'THTTPSoapPascalInvoker'
            ? 'Converter'
            : c.type === 'TRvProject'
            ? 'Engine'
            : c.type === 'TQRSubDetail'
            ? 'Master'
            : c.type === 'TQRGroup'
            ? 'FooterBand'
            : c.type === 'TConnectionBroker' || c.type.startsWith('TADO')
            ? 'Connection'
            : 'ConnectionName';
        if (connKey === 'ConnectionName') {
          lines.push(`${indent}  ConnectionName = '${c.connectionName.replace(/'/g, "''")}'`);
        } else {
          lines.push(`${indent}  ${connKey} = ${c.connectionName}`);
        }
      }
      if (c.connectionString !== undefined) {
        lines.push(`${indent}  ConnectionString = '${c.connectionString.replace(/'/g, "''")}'`);
      }
      if (c.commandType) {
        lines.push(`${indent}  CommandType = ${c.commandType}`);
      }
      if (c.driverName !== undefined) {
        const driverKey =
          c.type === 'TScriptControl'
            ? 'Language'
            : c.type === 'TOPToSoapDomConvert'
            ? 'Encoding'
            : c.type === 'TSoapConnection'
            ? 'SOAPServerIID'
            : 'DriverName';
        lines.push(`${indent}  ${driverKey} = '${c.driverName.replace(/'/g, "''")}'`);
      }
      if (c.sqlConnection) {
        lines.push(`${indent}  SQLConnection = ${c.sqlConnection}`);
      }
      if (c.storedProcName !== undefined) {
        const procKey = c.type === 'TADOStoredProc' ? 'ProcedureName' : 'StoredProcName';
        lines.push(`${indent}  ${procKey} = '${c.storedProcName.replace(/'/g, "''")}'`);
      }
      if (c.tableName !== undefined) {
        lines.push(`${indent}  TableName = '${c.tableName.replace(/'/g, "''")}'`);
      }
      if (c.connected !== undefined) {
        lines.push(`${indent}  Connected = ${c.connected ? 'True' : 'False'}`);
      }
      if (c.active !== undefined) {
        const activeKey =
          c.type === 'TWindowsMediaPlayer' || c.type === 'TShockwaveFlash'
            ? 'Playing'
            : c.type === 'TScriptControl'
            ? 'AllowUI'
            : 'Active';
        lines.push(`${indent}  ${activeKey} = ${c.active ? 'True' : 'False'}`);
      }
      if (c.dataSet) {
        lines.push(`${indent}  DataSet = ${c.dataSet}`);
      }
      if (c.autoEdit !== undefined) {
        const autoEditKey =
          c.type === 'TIdFTP'
            ? 'Passive'
            : c.type === 'TIdHTTP'
            ? 'AllowCookies'
            : c.type === 'TIdAntiFreeze'
            ? 'OnlyWhenIdle'
            : c.type === 'THTTPReqResp'
            ? 'UseUTF8InHeader'
            : 'AutoEdit';
        lines.push(`${indent}  ${autoEditKey} = ${c.autoEdit ? 'True' : 'False'}`);
      }
      if (c.providerName) {
        lines.push(`${indent}  ProviderName = '${c.providerName.replace(/'/g, "''")}'`);
      }
      if (c.fileName) {
        const fileKey =
          c.type === 'TXMLTransform'
            ? 'SourceXmlFile'
            : c.type === 'TXMLTransformProvider'
            ? 'XMLDataFile'
            : c.type === 'TAcroPDF'
            ? 'src'
            : c.type === 'TPageProducer'
            ? 'HTMLFile'
            : c.type === 'TRvProject'
            ? 'ProjectFile'
            : c.type === 'TRvRenderPDF' ||
              c.type === 'TRvRenderHTML' ||
              c.type === 'TRvRenderRTF' ||
              c.type === 'TRvRenderText'
            ? 'OutputFileName'
            : 'FileName';
        lines.push(`${indent}  ${fileKey} = '${c.fileName.replace(/'/g, "''")}'`);
      }
      if (c.title !== undefined) {
        const titleKey =
          c.type === 'TRvSystem'
            ? 'TitlePreview'
            : c.type === 'TQuickRep' || c.type === 'TQRCompositeReport'
            ? 'ReportTitle'
            : 'Title';
        lines.push(`${indent}  ${titleKey} = '${c.title.replace(/'/g, "''")}'`);
      }
      if (c.filter !== undefined) {
        lines.push(`${indent}  Filter = '${c.filter.replace(/'/g, "''")}'`);
      }
      if (c.defaultExt !== undefined) {
        lines.push(`${indent}  DefaultExt = '${c.defaultExt.replace(/'/g, "''")}'`);
      }
      if (c.initialDir !== undefined) {
        const dirKey =
          c.type === 'TFileListBox' ||
          c.type === 'TDirectoryListBox' ||
          c.type === 'TDirectoryOutline'
            ? 'Directory'
            : c.type === 'TShellTreeView' || c.type === 'TShellListView'
            ? 'Path'
            : 'InitialDir';
        lines.push(`${indent}  ${dirKey} = '${c.initialDir.replace(/'/g, "''")}'`);
      }
      if (c.mask !== undefined) {
        lines.push(`${indent}  Mask = '${c.mask.replace(/'/g, "''")}'`);
      }
      if (c.drive !== undefined) {
        lines.push(`${indent}  Drive = '${c.drive.replace(/'/g, "''")}'`);
      }
      if (c.ddeService !== undefined) {
        lines.push(`${indent}  DdeService = '${c.ddeService.replace(/'/g, "''")}'`);
      }
      if (c.ddeTopic !== undefined) {
        lines.push(`${indent}  DdeTopic = '${c.ddeTopic.replace(/'/g, "''")}'`);
      }
      if (c.ddeItem !== undefined) {
        lines.push(`${indent}  DdeItem = '${c.ddeItem.replace(/'/g, "''")}'`);
      }
      if (c.gaugeKind !== undefined) {
        const kindKey =
          c.type === 'TChartfx' || c.type === 'TVtChart'
            ? 'ChartType'
            : c.type === 'TGraph'
            ? 'GraphType'
            : c.type === 'TRvSystem'
            ? 'DefaultDest'
            : c.type === 'TQRBand' || c.type === 'TQRSubDetail'
            ? 'BandType'
            : c.type === 'TQuickRep'
            ? 'Units'
            : c.type === 'TQRSysData'
            ? 'Data'
            : c.type === 'TQRShape'
            ? 'Shape'
            : 'Kind';
        lines.push(`${indent}  ${kindKey} = ${c.gaugeKind}`);
      }
      if (c.foreColor !== undefined) {
        lines.push(`${indent}  ForeColor = ${hexToDelphiColor(c.foreColor)}`);
      }
      if (c.showText !== undefined) {
        const showKey =
          c.type === 'TF1Book'
            ? 'ShowGridLines'
            : c.type === 'TShockwaveFlash'
            ? 'Loop'
            : c.type === 'TAcroPDF'
            ? 'ShowToolbar'
            : c.type === 'TWebBrowser'
            ? 'AddressBar'
            : c.type === 'TQuickRep'
            ? 'ShowProgress'
            : c.type === 'TQRImage'
            ? 'Stretch'
            : c.type === 'TRvSystem'
            ? 'ShowSetup'
            : 'ShowText';
        lines.push(`${indent}  ${showKey} = ${c.showText ? 'True' : 'False'}`);
      }
      if (c.foregroundIndex !== undefined) {
        lines.push(`${indent}  ForegroundIndex = ${c.foregroundIndex}`);
      }
      if (c.backgroundIndex !== undefined) {
        lines.push(`${indent}  BackgroundIndex = ${c.backgroundIndex}`);
      }
      if (c.gridOrdering !== undefined) {
        lines.push(`${indent}  GridOrdering = ${c.gridOrdering}`);
      }
      if (c.increment !== undefined) {
        lines.push(`${indent}  Increment = ${c.increment}`);
      }
      if (c.calendarDate !== undefined) {
        lines.push(`${indent}  CalendarDate = '${c.calendarDate.replace(/'/g, "''")}'`);
      }
      if (c.rootFolder !== undefined) {
        lines.push(`${indent}  Root = '${c.rootFolder.replace(/'/g, "''")}'`);
      }
      if (c.watchSubTree !== undefined) {
        lines.push(`${indent}  WatchSubTree = ${c.watchSubTree ? 'True' : 'False'}`);
      }
      if (c.findText !== undefined) {
        lines.push(`${indent}  FindText = '${c.findText.replace(/'/g, "''")}'`);
      }
      if (c.replaceText !== undefined) {
        lines.push(`${indent}  ReplaceText = '${c.replaceText.replace(/'/g, "''")}'`);
      }
      if (c.computerName !== undefined) {
        lines.push(`${indent}  ComputerName = '${c.computerName.replace(/'/g, "''")}'`);
      }
      if (c.host !== undefined) {
        const hostKey = c.type === 'TIdIPMCastClient' ? 'MulticastGroup' : 'Host';
        lines.push(`${indent}  ${hostKey} = '${c.host.replace(/'/g, "''")}'`);
      }
      if (c.port !== undefined) {
        const portKey =
          c.type === 'TIdTCPServer' ||
          c.type === 'TIdHTTPServer' ||
          c.type === 'TIdUDPServer' ||
          c.type === 'TIdIPMCastClient'
            ? 'DefaultPort'
            : 'Port';
        lines.push(`${indent}  ${portKey} = ${c.port}`);
      }
      if (c.url !== undefined) {
        const urlKey =
          c.type === 'TShockwaveFlash'
            ? 'Movie'
            : c.type === 'TWebBrowser'
            ? 'LocationURL'
            : c.type === 'TWSDLHTMLPublish'
            ? 'TargetNamespace'
            : c.type === 'THTTPSoapDispatcher'
            ? 'WebDispatch'
            : 'URL';
        lines.push(`${indent}  ${urlKey} = '${c.url.replace(/'/g, "''")}'`);
      }
      if (c.wsdlLocation !== undefined) {
        lines.push(`${indent}  WSDLLocation = '${c.wsdlLocation.replace(/'/g, "''")}'`);
      }
      if (c.service !== undefined) {
        lines.push(`${indent}  Service = '${c.service.replace(/'/g, "''")}'`);
      }
      if (c.soapAction !== undefined) {
        lines.push(`${indent}  SoapAction = '${c.soapAction.replace(/'/g, "''")}'`);
      }
      if (c.serverName !== undefined) {
        const srvKey =
          c.type === 'THTTPReqResp'
            ? 'UserName'
            : c.type === 'TIdFTP' ||
              c.type === 'TIdSMTP' ||
              c.type === 'TIdPOP3' ||
              c.type === 'TIdIMAP4' ||
              c.type === 'TIdNNTP' ||
              c.type === 'TIdIRC' ||
              c.type === 'TIdRexec' ||
              c.type === 'TIdRSH'
            ? 'Username'
            : c.type === 'TIdHTTPServer'
            ? 'ServerSoftware'
            : 'ServerName';
        lines.push(`${indent}  ${srvKey} = '${c.serverName.replace(/'/g, "''")}'`);
      }
      if (c.objectBroker) {
        lines.push(`${indent}  ObjectBroker = ${c.objectBroker}`);
      }
      if (c.childName !== undefined) {
        const childKey = c.type === 'THTTPRIO' ? 'Port' : 'ChildName';
        lines.push(`${indent}  ${childKey} = '${c.childName.replace(/'/g, "''")}'`);
      }
      if (c.aliasName !== undefined) {
        lines.push(`${indent}  AliasName = '${c.aliasName.replace(/'/g, "''")}'`);
      }
      if (c.sessionName !== undefined) {
        lines.push(`${indent}  SessionName = '${c.sessionName.replace(/'/g, "''")}'`);
      }
      if (c.destination) {
        lines.push(`${indent}  Destination = ${c.destination}`);
      }
      if (c.batchMode) {
        lines.push(`${indent}  Mode = ${c.batchMode}`);
      }
      if (c.dataSource) {
        lines.push(`${indent}  DataSource = ${c.dataSource}`);
      }
      if (c.dataField) {
        const fieldKey = c.type === 'TNestedTable' ? 'DataSetField' : 'DataField';
        lines.push(`${indent}  ${fieldKey} = '${c.dataField.replace(/'/g, "''")}'`);
      }
      if (c.readOnly) {
        lines.push(`${indent}  ReadOnly = True`);
      }
      if (c.type !== 'TLabel' && !isNonVisual) {
        lines.push(`${indent}  TabOrder = ${c.tabOrder}`);
      }
      if (c.itemIndex !== undefined) {
        const idxKey =
          c.type === 'TTabSet'
            ? 'TabIndex'
            : c.type === 'TTabbedNotebook' || c.type === 'TNotebook'
            ? 'PageIndex'
            : 'ItemIndex';
        lines.push(`${indent}  ${idxKey} = ${c.itemIndex}`);
      }
      if (c.items && c.items.length > 0) {
        const listProp =
          c.type === 'TTabSet'
            ? 'Tabs.Strings'
            : c.type === 'TTabbedNotebook' || c.type === 'TNotebook'
            ? 'Pages.Strings'
            : c.type === 'THeader'
            ? 'Sections.Strings'
            : c.type === 'TWebDispatcher'
            ? 'Actions.Strings'
            : c.type === 'TQRCompositeReport'
            ? 'Reports.Strings'
            : 'Items.Strings';
        lines.push(`${indent}  ${listProp} = (`);
        for (const item of c.items) {
          lines.push(`${indent}    '${item.replace(/'/g, "''")}'`);
        }
        lines.push(`${indent}  )`);
      }
      if (c.lines && c.lines.length > 0) {
        const linesKey =
          c.type === 'TPageProducer'
            ? 'HTMLDoc.Strings'
            : c.type === 'TXMLDocument'
            ? 'XML.Strings'
            : 'Lines.Strings';
        lines.push(`${indent}  ${linesKey} = (`);
        for (const l of c.lines) {
          lines.push(`${indent}    '${l.replace(/'/g, "''")}'`);
        }
        lines.push(`${indent}  )`);
      }
      if (c.sql && c.sql.length > 0) {
        if (
          c.type === 'TSQLDataSet' ||
          c.type === 'TADOCommand' ||
          c.type === 'TADODataSet'
        ) {
          const encodedCmd = c.sql
            .map((s) => `'${s.replace(/'/g, "''")}'`)
            .join(' + #10 + ');
          lines.push(`${indent}  CommandText = ${encodedCmd}`);
        } else {
          const sqlListKey = c.type === 'TScriptControl' ? 'Code.Strings' : 'SQL.Strings';
          lines.push(`${indent}  ${sqlListKey} = (`);
          for (const s of c.sql) {
            lines.push(`${indent}    '${s.replace(/'/g, "''")}'`);
          }
          lines.push(`${indent}  )`);
        }
      }
      if (c.events.OnClick) lines.push(`${indent}  OnClick = ${c.events.OnClick}`);
      if (c.events.OnChange) lines.push(`${indent}  OnChange = ${c.events.OnChange}`);
      if (c.events.OnDblClick) lines.push(`${indent}  OnDblClick = ${c.events.OnDblClick}`);
      if (c.events.OnTimer) lines.push(`${indent}  OnTimer = ${c.events.OnTimer}`);
      if (c.events.OnShow) lines.push(`${indent}  OnShow = ${c.events.OnShow}`);
      if (c.events.OnClose) lines.push(`${indent}  OnClose = ${c.events.OnClose}`);
      if (c.events.OnFind) lines.push(`${indent}  OnFind = ${c.events.OnFind}`);
      if (c.events.OnReplace) lines.push(`${indent}  OnReplace = ${c.events.OnReplace}`);
      if (c.events.OnApply) lines.push(`${indent}  OnApply = ${c.events.OnApply}`);
      if (c.events.AfterOpen) lines.push(`${indent}  AfterOpen = ${c.events.AfterOpen}`);
      if (c.events.BeforeConnect) lines.push(`${indent}  BeforeConnect = ${c.events.BeforeConnect}`);
      if (c.events.AfterConnect) lines.push(`${indent}  AfterConnect = ${c.events.AfterConnect}`);
      if (c.events.BeforeDisconnect) lines.push(`${indent}  BeforeDisconnect = ${c.events.BeforeDisconnect}`);
      if (c.events.OnDataChange) lines.push(`${indent}  OnDataChange = ${c.events.OnDataChange}`);
      if (c.events.OnStateChange) lines.push(`${indent}  OnStateChange = ${c.events.OnStateChange}`);

      renderChildren(c.id, `${indent}  `);
      lines.push(`${indent}end`);
    }
  };

  renderChildren(null, '  ');
  lines.push('end');
  return lines.join('\n');
}

export interface SyncPascalOptions {
  rename?: { oldName: string; newName: string };
  deletedNames?: string[];
}

function replaceIdentifierOutsideStrings(
  source: string,
  oldName: string,
  newName: string
): string {
  // Substitui OldName.Prop por NewName.Prop apenas fora de strings '...' e comentários
  const escaped = oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const idRegex = new RegExp(`^\\b${escaped}\\b(?=\\s*\\.)`, 'i');
  let out = '';
  let i = 0;

  while (i < source.length) {
    const ch = source[i];
    if (ch === "'") {
      const start = i++;
      while (i < source.length) {
        if (source[i] === "'") {
          if (source[i + 1] === "'") i += 2;
          else {
            i++;
            break;
          }
        } else {
          i++;
        }
      }
      out += source.slice(start, i);
    } else if (ch === '{') {
      const end = source.indexOf('}', i + 1);
      if (end === -1) {
        out += source.slice(i);
        break;
      }
      out += source.slice(i, end + 1);
      i = end + 1;
    } else if (ch === '(' && source[i + 1] === '*') {
      const end = source.indexOf('*)', i + 2);
      if (end === -1) {
        out += source.slice(i);
        break;
      }
      out += source.slice(i, end + 2);
      i = end + 2;
    } else if (ch === '/' && source[i + 1] === '/') {
      const end = source.indexOf('\n', i + 2);
      if (end === -1) {
        out += source.slice(i);
        break;
      }
      out += source.slice(i, end);
      i = end;
    } else if (/[A-Za-z_]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(source[i - 1]))) {
      const match = idRegex.exec(source.slice(i));
      if (match) {
        out += newName;
        i += match[0].length;
      } else {
        out += ch;
        i++;
      }
    } else {
      out += ch;
      i++;
    }
  }
  return out;
}

function buildFullPascalTemplate(project: DelphiProject): string {
  const fieldsBlock = project.components
    .map((c) => `    ${c.name}: ${c.type};`)
    .join('\n');

  const eventDecls = new Set<string>();
  for (const c of project.components) {
    Object.values(c.events).forEach((fn) => {
      if (fn) eventDecls.add(fn);
    });
  }

  const methodDecls = Array.from(eventDecls)
    .map((fn) => `    procedure ${fn}(Sender: TObject);`)
    .join('\n');

  const implBlocks = Array.from(eventDecls)
    .map(
      (fn) =>
        `procedure ${project.formClass}.${fn}(Sender: TObject);\nbegin\n  ShowMessage('Evento ${fn} executado!');\nend;`
    )
    .join('\n\n');

  const hasInterBase = project.components.some((c) => c.type.startsWith('TIB'));
  const hasDbExpress = project.components.some(
    (c) => COMPONENT_REGISTRY[c.type]?.paletteCategory === 'dbExpress'
  );
  const hasDataAccess = project.components.some(
    (c) => COMPONENT_REGISTRY[c.type]?.paletteCategory === 'Data Access'
  );
  const hasDataControls = project.components.some(
    (c) => COMPONENT_REGISTRY[c.type]?.paletteCategory === 'Data Controls'
  );
  const hasDbGrid = project.components.some((c) => c.type === 'TDBGrid');
  const hasWin31 = project.components.some(
    (c) => COMPONENT_REGISTRY[c.type]?.paletteCategory === 'Win 3.1'
  );
  const extraUnits: string[] = [];
  if (hasWin31) {
    if (project.components.some((c) => c.type === 'TTabSet')) extraUnits.push('Tabs');
    if (project.components.some((c) => c.type === 'TOutline')) extraUnits.push('Outline');
    if (project.components.some((c) => c.type === 'TTabbedNotebook')) extraUnits.push('TabNotBk');
    if (
      project.components.some(
        (c) =>
          c.type === 'TFileListBox' ||
          c.type === 'TDirectoryListBox' ||
          c.type === 'TDriveComboBox' ||
          c.type === 'TFilterComboBox'
      )
    ) {
      extraUnits.push('FileCtrl');
    }
    if (project.components.some((c) => c.type.startsWith('TDDE'))) extraUnits.push('DdeMan');
  }
  const hasSamples = project.components.some(
    (c) => COMPONENT_REGISTRY[c.type]?.paletteCategory === 'Samples'
  );
  if (hasSamples) {
    if (project.components.some((c) => c.type === 'TGauge')) extraUnits.push('Gauges');
    if (project.components.some((c) => c.type === 'TColorGrid')) extraUnits.push('ColorGrd');
    if (project.components.some((c) => c.type === 'TSpinButton' || c.type === 'TSpinEdit')) {
      extraUnits.push('Spin');
    }
    if (project.components.some((c) => c.type === 'TDirectoryOutline')) extraUnits.push('DirOutln');
    if (project.components.some((c) => c.type === 'TCalendar')) extraUnits.push('Calendar');
    if (project.components.some((c) => c.type.startsWith('TShell'))) extraUnits.push('ShellCtrls');
  }
  const hasActiveX = project.components.some(
    (c) => COMPONENT_REGISTRY[c.type]?.paletteCategory === 'ActiveX'
  );
  if (hasActiveX) {
    extraUnits.push('OleCtrls');
    if (project.components.some((c) => c.type === 'TChartfx')) extraUnits.push('Chartfx');
    if (project.components.some((c) => c.type === 'TVtChart')) extraUnits.push('VCFI');
    if (project.components.some((c) => c.type === 'TF1Book')) extraUnits.push('VCF1');
    if (project.components.some((c) => c.type === 'TGraph')) extraUnits.push('Graph_TLB');
    if (project.components.some((c) => c.type === 'TWindowsMediaPlayer')) extraUnits.push('WMPLib_TLB');
    if (project.components.some((c) => c.type === 'TShockwaveFlash')) {
      extraUnits.push('ShockwaveFlashObjects_TLB');
    }
    if (project.components.some((c) => c.type === 'TAcroPDF')) extraUnits.push('AcroPDFLib_TLB');
    if (project.components.some((c) => c.type === 'TScriptControl')) {
      extraUnits.push('MSScriptControl_TLB');
    }
  }
  const hasInternetIndy = project.components.some((c) => {
    const cat = COMPONENT_REGISTRY[c.type]?.paletteCategory;
    return cat === 'Internet / Indy' || cat === 'Indy Clients';
  });
  if (hasInternetIndy) {
    if (project.components.some((c) => c.type === 'TWebBrowser')) {
      extraUnits.push('OleCtrls', 'SHDocVw');
    }
    if (
      project.components.some(
        (c) => c.type === 'TClientSocket' || c.type === 'TServerSocket'
      )
    ) {
      extraUnits.push('ScktComp');
    }
    if (
      project.components.some(
        (c) => c.type === 'TWebDispatcher' || c.type === 'TPageProducer'
      )
    ) {
      extraUnits.push('HTTPApp');
    }
    if (project.components.some((c) => c.type === 'TXMLDocument')) {
      extraUnits.push('xmldom', 'XMLIntf', 'XMLDoc');
    }
    if (project.components.some((c) => c.type.startsWith('TId'))) {
      extraUnits.push('IdBaseComponent', 'IdComponent');
      const tcpClientTypes = new Set([
        'TIdHTTP',
        'TIdFTP',
        'TIdSMTP',
        'TIdPOP3',
        'TIdTCPClient',
        'TIdDayTime',
        'TIdEcho',
        'TIdFinger',
        'TIdGopher',
        'TIdIdent',
        'TIdIMAP4',
        'TIdIRC',
        'TIdLPR',
        'TIdNNTP',
        'TIdQOTD',
        'TIdRexec',
        'TIdRSH',
        'TIdSNPP',
        'TIdTelnet',
        'TIdTime',
        'TIdWhois',
      ]);
      const udpTypes = new Set([
        'TIdUDPClient',
        'TIdUDPServer',
        'TIdDayTimeUDP',
        'TIdDNSResolver',
        'TIdEchoUDP',
        'TIdQOTDUDP',
        'TIdSNMP',
        'TIdSNTP',
        'TIdSysLog',
        'TIdTimeUDP',
        'TIdTrivialFTP',
      ]);
      if (project.components.some((c) => tcpClientTypes.has(c.type))) {
        extraUnits.push('IdTCPConnection', 'IdTCPClient');
      }
      if (project.components.some((c) => udpTypes.has(c.type))) {
        extraUnits.push('IdUDPBase');
      }
      if (project.components.some((c) => c.type === 'TIdIcmpClient')) {
        extraUnits.push('IdRawBase', 'IdRawClient');
      }
      if (project.components.some((c) => c.type === 'TIdIPMCastClient')) {
        extraUnits.push('IdIPMCastBase');
      }
      if (project.components.some((c) => c.type === 'TIdTCPServer')) {
        extraUnits.push('IdTCPServer');
      }
      if (project.components.some((c) => c.type === 'TIdHTTPServer')) {
        extraUnits.push('IdCustomHTTPServer', 'IdHTTPServer');
      }
      if (project.components.some((c) => c.type === 'TIdAntiFreeze')) {
        extraUnits.push('IdAntiFreezeBase', 'IdAntiFreeze');
      }
      for (const c of project.components) {
        if (!c.type.startsWith('TId')) continue;
        if (
          c.type === 'TIdTCPClient' ||
          c.type === 'TIdTCPServer' ||
          c.type === 'TIdHTTPServer' ||
          c.type === 'TIdAntiFreeze'
        ) {
          continue;
        }
        const unitName = COMPONENT_REGISTRY[c.type]?.unitName?.replace(/\.pas$/i, '');
        if (unitName && !extraUnits.includes(unitName)) {
          extraUnits.push(unitName);
        }
      }
    }
  }
  const hasWebServices = project.components.some(
    (c) => COMPONENT_REGISTRY[c.type]?.paletteCategory === 'WebServices'
  );
  if (hasWebServices) {
    const pushUnit = (u: string) => {
      if (!extraUnits.includes(u)) extraUnits.push(u);
    };
    if (project.components.some((c) => c.type === 'THTTPRIO')) {
      pushUnit('InvokeRegistry');
      pushUnit('Rio');
      pushUnit('SOAPHTTPClient');
    }
    if (project.components.some((c) => c.type === 'THTTPReqResp')) {
      pushUnit('SOAPHTTPTrans');
    }
    if (project.components.some((c) => c.type === 'TOPToSoapDomConvert')) {
      pushUnit('OPToSOAPDomConv');
    }
    if (project.components.some((c) => c.type === 'THTTPSoapDispatcher')) {
      pushUnit('SOAPHTTPDisp');
    }
    if (project.components.some((c) => c.type === 'THTTPSoapPascalInvoker')) {
      pushUnit('SOAPPasInv');
    }
    if (project.components.some((c) => c.type === 'TWSDLHTMLPublish')) {
      pushUnit('WSDLPub');
    }
    if (project.components.some((c) => c.type === 'TSoapConnection')) {
      pushUnit('SOAPConn');
    }
  }
  const hasRaveQReport = project.components.some(
    (c) => COMPONENT_REGISTRY[c.type]?.paletteCategory === 'Rave / QReport'
  );
  if (hasRaveQReport) {
    const pushUnit = (u: string) => {
      if (!extraUnits.includes(u)) extraUnits.push(u);
    };
    if (project.components.some((c) => c.type.startsWith('TRv'))) {
      pushUnit('RpDefine');
    }
    if (project.components.some((c) => c.type.startsWith('TRvRender'))) {
      pushUnit('RpRender');
    }
    for (const c of project.components) {
      if (COMPONENT_REGISTRY[c.type]?.paletteCategory !== 'Rave / QReport') continue;
      const unitName = COMPONENT_REGISTRY[c.type]?.unitName?.replace(/\.pas$/i, '');
      if (unitName) pushUnit(unitName);
    }
  }
  if (hasInterBase || hasDataAccess || hasDataControls || hasDbExpress) extraUnits.push('DB');
  if (hasDataAccess) extraUnits.push('DBClient', 'Provider', 'XMLTransform');
  if (hasDataControls) extraUnits.push('DBCtrls');
  if (hasDbGrid) extraUnits.push('DBGrids');
  if (hasDbExpress) extraUnits.push('SqlExpr');
  if (hasInterBase) {
    extraUnits.push(
      'IBCustomDataSet',
      'IBDatabase',
      'IBQuery',
      'IBTable',
      'IBSQL',
      'IBStoredProc',
      'IBUpdateSQL'
    );
  }
  const usesList = `  Windows, Messages, SysUtils, Variants, Classes, Graphics, Controls, Forms,\n  Dialogs, StdCtrls, ExtCtrls, ComCtrls, Buttons, Grids${
    extraUnits.length > 0 ? `,\n  ${extraUnits.join(', ')}` : ''
  };`;

  return `unit ${project.unitName};

interface

uses
${usesList}

type
  ${project.formClass} = class(TForm)
${fieldsBlock ? fieldsBlock + '\n' : ''}${methodDecls ? methodDecls + '\n' : ''}  private
    { Private declarations }
  public
    { Public declarations }
  end;

var
  ${project.formName}: ${project.formClass};

implementation

{$R *.dfm}

${implBlocks ? implBlocks + '\n\n' : ''}end.`;
}

export function syncPascalSourceWithForm(
  project: DelphiProject,
  options?: SyncPascalOptions
): string {
  const src = project.pascalSource;
  if (!src || !src.trim()) {
    return buildFullPascalTemplate(project);
  }

  const classHeaderRegex = new RegExp(
    `(^[ \\t]*${project.formClass.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*=\\s*class\\s*\\(\\s*TForm\\s*\\)[ \\t]*\\r?\\n)([\\s\\S]*?)(\\n[ \\t]*end;)`,
    'im'
  );
  const implMatch = /\bimplementation\b/i.exec(src);
  const finalEndMatch = /\bend\.\s*$/i.exec(src);
  const classMatch = classHeaderRegex.exec(src);

  if (!classMatch || !implMatch || !finalEndMatch) {
    return buildFullPascalTemplate(project);
  }

  let working = src;

  // 1. Renomeação incremental: apenas campo na seção published e referências Nome.Prop no código
  if (options?.rename && options.rename.oldName !== options.rename.newName) {
    const { oldName, newName } = options.rename;
    const escapedOld = oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const fieldRenameRegex = new RegExp(
      `^([ \\t]*)${escapedOld}(\\s*:\\s*[A-Za-z_]\\w*\\s*;)`,
      'im'
    );
    working = replaceIdentifierOutsideStrings(working, oldName, newName);
    working = working.replace(fieldRenameRegex, `$1${newName}$2`);
  }

  // Reavaliar seção da classe após possível renomeação
  const nextClassMatch = classHeaderRegex.exec(working);
  if (!nextClassMatch) {
    return buildFullPascalTemplate(project);
  }

  const classHeader = nextClassMatch[1];
  const classBody = nextClassMatch[2];
  const classEnd = nextClassMatch[3];
  const classBodyStart = nextClassMatch.index + classHeader.length;
  const classBodyEnd = classBodyStart + classBody.length;

  const bodyLines = classBody.split(/\r?\n/);
  const activeNamesLower = new Set(project.components.map((c) => c.name.toLowerCase()));
  const deletedLower = new Set((options?.deletedNames ?? []).map((n) => n.toLowerCase()));

  // Identifica o bloco published inicial (antes de private/protected/public/published)
  let sectionBoundaryIdx = bodyLines.findIndex((line) =>
    /^\s*(private|protected|public|published)\b/i.test(line)
  );
  if (sectionBoundaryIdx === -1) sectionBoundaryIdx = bodyLines.length;

  const keptLines: string[] = [];
  const declaredFieldNames = new Set<string>();
  const declaredMethods = new Set<string>();
  let lastFieldLineIdx = -1;

  for (let idx = 0; idx < bodyLines.length; idx++) {
    const line = bodyLines[idx];
    if (idx < sectionBoundaryIdx) {
      const fieldMatch = /^\s*([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)\s*;\s*$/.exec(line);
      if (fieldMatch) {
        const fNameLower = fieldMatch[1].toLowerCase();
        const fType = fieldMatch[2];
        const shouldRemove =
          deletedLower.has(fNameLower) ||
          (KNOWN_VCL_TYPES.has(fType) && !activeNamesLower.has(fNameLower));
        if (shouldRemove) {
          continue;
        }
        declaredFieldNames.add(fNameLower);
        lastFieldLineIdx = keptLines.length;
      }

      const procDeclMatch = /^\s*procedure\s+([A-Za-z_]\w*)\s*(?:\([^)]*\))?\s*;/i.exec(line);
      if (procDeclMatch) {
        declaredMethods.add(procDeclMatch[1].toLowerCase());
      }
    } else {
      const procDeclMatch = /^\s*procedure\s+([A-Za-z_]\w*)\s*(?:\([^)]*\))?\s*;/i.exec(line);
      if (procDeclMatch) {
        declaredMethods.add(procDeclMatch[1].toLowerCase());
      }
    }
    keptLines.push(line);
  }

  // Inserir apenas campos novos no topo (após último campo existente)
  const newFieldLines = project.components
    .filter((c) => !declaredFieldNames.has(c.name.toLowerCase()))
    .map((c) => `    ${c.name}: ${c.type};`);

  if (newFieldLines.length > 0) {
    const insertAt = lastFieldLineIdx >= 0 ? lastFieldLineIdx + 1 : 0;
    keptLines.splice(insertAt, 0, ...newFieldLines);
  }

  // Coletar handlers declarados nos componentes
  const eventDecls: string[] = [];
  const seenEvents = new Set<string>();
  for (const c of project.components) {
    for (const fn of Object.values(c.events)) {
      if (fn && !seenEvents.has(fn.toLowerCase())) {
        seenEvents.add(fn.toLowerCase());
        eventDecls.push(fn);
      }
    }
  }

  // Inserir apenas declarações de handlers novos antes de private/public/end
  const newMethodDecls = eventDecls
    .filter((fn) => !declaredMethods.has(fn.toLowerCase()))
    .map((fn) => `    procedure ${fn}(Sender: TObject);`);

  if (newMethodDecls.length > 0) {
    let boundary = keptLines.findIndex((line) =>
      /^\s*(private|protected|public|published)\b/i.test(line)
    );
    if (boundary === -1) boundary = keptLines.length;
    keptLines.splice(boundary, 0, ...newMethodDecls);
  }

  const updatedClassBody = keptLines.join('\n');
  working =
    working.slice(0, classBodyStart) + updatedClassBody + working.slice(classBodyEnd);

  // 2. Inserir esqueletos de handlers novos na seção implementation (sem apagar existentes)
  const nextImplMatch = /\bimplementation\b/i.exec(working);
  const nextFinalEndMatch = /\bend\.\s*$/i.exec(working);
  if (nextImplMatch && nextFinalEndMatch) {
    const implSection = working.slice(nextImplMatch.index, nextFinalEndMatch.index);
    const missingImpls = eventDecls.filter((fn) => {
      const escapedFn = fn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\bprocedure\\s+(?:\\w+\\.)?${escapedFn}\\b`, 'i');
      return !regex.test(implSection);
    });

    if (missingImpls.length > 0) {
      const skeletons = missingImpls
        .map(
          (fn) =>
            `procedure ${project.formClass}.${fn}(Sender: TObject);\nbegin\n  ShowMessage('Evento ${fn} executado!');\nend;`
        )
        .join('\n\n');
      const beforeEnd = working.slice(0, nextFinalEndMatch.index).replace(/\s*$/, '\n\n');
      const endDot = working.slice(nextFinalEndMatch.index);
      working = `${beforeEnd}${skeletons}\n\n${endDot}`;
    }
  }

  return working;
}
