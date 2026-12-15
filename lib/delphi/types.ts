export type VclComponentType =
  | 'TForm'
  | 'TButton'
  | 'TBitBtn'
  | 'TSpeedButton'
  | 'TLabel'
  | 'TEdit'
  | 'TMemo'
  | 'TCheckBox'
  | 'TRadioButton'
  | 'TListBox'
  | 'TComboBox'
  | 'TPanel'
  | 'TGroupBox'
  | 'TProgressBar'
  | 'TStringGrid'
  | 'TTimer'
  | 'TDataSource'
  | 'TClientDataSet'
  | 'TDataSetProvider'
  | 'TXMLTransform'
  | 'TXMLTransformProvider'
  | 'TXMLTransformClient'
  | 'TDBGrid'
  | 'TDBNavigator'
  | 'TDBText'
  | 'TDBEdit'
  | 'TDBMemo'
  | 'TDBCheckBox'
  | 'TDBListBox'
  | 'TDBComboBox'
  | 'TDBLookupComboBox'
  | 'TDBRadioGroup'
  | 'TSQLConnection'
  | 'TSQLDataSet'
  | 'TSQLQuery'
  | 'TSQLStoredProc'
  | 'TSQLTable'
  | 'TSQLMonitor'
  | 'TOpenDialog'
  | 'TSaveDialog'
  | 'TOpenPictureDialog'
  | 'TSavePictureDialog'
  | 'TFontDialog'
  | 'TColorDialog'
  | 'TPrintDialog'
  | 'TPrinterSetupDialog'
  | 'TFindDialog'
  | 'TReplaceDialog'
  | 'TDCOMConnection'
  | 'TSocketConnection'
  | 'TSimpleObjectBroker'
  | 'TWebConnection'
  | 'TConnectionBroker'
  | 'TSharedConnection'
  | 'TLocalConnection'
  | 'TTable'
  | 'TQuery'
  | 'TStoredProc'
  | 'TDatabase'
  | 'TSession'
  | 'TBatchMove'
  | 'TUpdateSQL'
  | 'TNestedTable'
  | 'TADOConnection'
  | 'TADOCommand'
  | 'TADODataSet'
  | 'TADOTable'
  | 'TADOQuery'
  | 'TADOStoredProc'
  | 'TRDSConnection'
  | 'TTabSet'
  | 'TOutline'
  | 'TTabbedNotebook'
  | 'TNotebook'
  | 'THeader'
  | 'TFileListBox'
  | 'TDirectoryListBox'
  | 'TDriveComboBox'
  | 'TFilterComboBox'
  | 'TDDEClientConv'
  | 'TDDEClientItem'
  | 'TDDEServerConv'
  | 'TDDEServerItem'
  | 'TGauge'
  | 'TColorGrid'
  | 'TSpinButton'
  | 'TSpinEdit'
  | 'TDirectoryOutline'
  | 'TCalendar'
  | 'TShellTreeView'
  | 'TShellComboBox'
  | 'TShellListView'
  | 'TShellChangeNotifier'
  | 'TChartfx'
  | 'TVtChart'
  | 'TF1Book'
  | 'TGraph'
  | 'TWindowsMediaPlayer'
  | 'TShockwaveFlash'
  | 'TAcroPDF'
  | 'TScriptControl'
  | 'TWebBrowser'
  | 'TClientSocket'
  | 'TServerSocket'
  | 'TWebDispatcher'
  | 'TPageProducer'
  | 'TXMLDocument'
  | 'TIdHTTP'
  | 'TIdFTP'
  | 'TIdSMTP'
  | 'TIdPOP3'
  | 'TIdTCPClient'
  | 'TIdTCPServer'
  | 'TIdHTTPServer'
  | 'TIdUDPClient'
  | 'TIdUDPServer'
  | 'TIdAntiFreeze'
  | 'TIdDayTime'
  | 'TIdDayTimeUDP'
  | 'TIdDNSResolver'
  | 'TIdEcho'
  | 'TIdEchoUDP'
  | 'TIdFinger'
  | 'TIdGopher'
  | 'TIdIcmpClient'
  | 'TIdIdent'
  | 'TIdIMAP4'
  | 'TIdIPMCastClient'
  | 'TIdIRC'
  | 'TIdLPR'
  | 'TIdNNTP'
  | 'TIdQOTD'
  | 'TIdQOTDUDP'
  | 'TIdRexec'
  | 'TIdRSH'
  | 'TIdSNMP'
  | 'TIdSNPP'
  | 'TIdSNTP'
  | 'TIdSysLog'
  | 'TIdTelnet'
  | 'TIdTime'
  | 'TIdTimeUDP'
  | 'TIdTrivialFTP'
  | 'TIdWhois'
  | 'THTTPRIO'
  | 'THTTPReqResp'
  | 'TOPToSoapDomConvert'
  | 'THTTPSoapDispatcher'
  | 'THTTPSoapPascalInvoker'
  | 'TWSDLHTMLPublish'
  | 'TSoapConnection'
  | 'TIBDatabase'
  | 'TIBTransaction'
  | 'TIBTable'
  | 'TIBQuery'
  | 'TIBDataSet'
  | 'TIBSQL'
  | 'TIBStoredProc'
  | 'TIBUpdateSQL'
  | 'TRvProject'
  | 'TRvSystem'
  | 'TRvNDRWriter'
  | 'TRvCustomConnection'
  | 'TRvDataSetConnection'
  | 'TRvRenderPreview'
  | 'TRvRenderPrinter'
  | 'TRvRenderPDF'
  | 'TRvRenderHTML'
  | 'TRvRenderRTF'
  | 'TRvRenderText'
  | 'TQuickRep'
  | 'TQRSubDetail'
  | 'TQRBand'
  | 'TQRGroup'
  | 'TQRLabel'
  | 'TQRDBText'
  | 'TQRExpr'
  | 'TQRSysData'
  | 'TQRShape'
  | 'TQRImage'
  | 'TQRPreview'
  | 'TQRCompositeReport'
  | 'TQRTextFilter'
  | 'TQRCSVFilter'
  | 'TQRHTMLFilter';

export type PaletteCategory =
  | 'Standard'
  | 'Additional'
  | 'Win32'
  | 'System'
  | 'Dialogs'
  | 'Win 3.1'
  | 'Samples'
  | 'ActiveX'
  | 'Internet / Indy'
  | 'Indy Clients'
  | 'WebServices'
  | 'Data Access'
  | 'Data Controls'
  | 'dbExpress'
  | 'DataSnap'
  | 'BDE'
  | 'ADO'
  | 'InterBase'
  | 'Rave / QReport';

export interface VclFontConfig {
  name: string;
  size: number;
  color: string;
  bold?: boolean;
  italic?: boolean;
}

export interface VclComponent {
  id: string;
  name: string;
  type: VclComponentType;
  parentId: string | null;
  left: number;
  top: number;
  width: number;
  height: number;
  caption?: string;
  text?: string;
  color?: string;
  enabled: boolean;
  visible: boolean;
  checked?: boolean;
  items?: string[];
  lines?: string[];
  itemIndex?: number;
  max?: number;
  min?: number;
  position?: number;
  interval?: number;
  tag?: number;
  readOnly?: boolean;
  tabOrder: number;
  databaseName?: string;
  tableName?: string;
  sql?: string[];
  connected?: boolean;
  active?: boolean;
  dataSet?: string;
  autoEdit?: boolean;
  providerName?: string;
  fileName?: string;
  dataSource?: string;
  dataField?: string;
  connectionName?: string;
  driverName?: string;
  sqlConnection?: string;
  storedProcName?: string;
  title?: string;
  filter?: string;
  defaultExt?: string;
  initialDir?: string;
  findText?: string;
  replaceText?: string;
  serverName?: string;
  host?: string;
  port?: number;
  url?: string;
  computerName?: string;
  objectBroker?: string;
  childName?: string;
  aliasName?: string;
  sessionName?: string;
  destination?: string;
  batchMode?: string;
  connectionString?: string;
  commandType?: string;
  mask?: string;
  drive?: string;
  ddeService?: string;
  ddeTopic?: string;
  ddeItem?: string;
  gaugeKind?: string;
  foreColor?: string;
  showText?: boolean;
  foregroundIndex?: number;
  backgroundIndex?: number;
  gridOrdering?: string;
  increment?: number;
  calendarDate?: string;
  rootFolder?: string;
  watchSubTree?: boolean;
  wsdlLocation?: string;
  service?: string;
  soapAction?: string;
  font?: VclFontConfig;
  events: {
    OnClick?: string;
    OnChange?: string;
    OnDblClick?: string;
    OnCreate?: string;
    OnTimer?: string;
    OnShow?: string;
    OnClose?: string;
    OnFind?: string;
    OnReplace?: string;
    OnApply?: string;
    AfterOpen?: string;
    BeforeConnect?: string;
    AfterConnect?: string;
    BeforeDisconnect?: string;
    OnDataChange?: string;
    OnStateChange?: string;
  };
}

export interface DelphiProject {
  id: string;
  projectName: string;
  unitName: string;
  formName: string;
  formClass: string;
  formCaption: string;
  formWidth: number;
  formHeight: number;
  formColor: string;
  components: VclComponent[];
  pascalSource: string;
}

export type ReaStageStatus = 'pass' | 'partial' | 'unknown' | 'truncated';

export interface ReaStageRecord {
  id: string;
  stage: string;
  label: string;
  status: ReaStageStatus;
  summary: string;
  evidenceCount: number;
  evidenceRefs: string[];
  obligations: string[];
}

export interface PeSectionInfo {
  name: string;
  virtualAddress: string;
  virtualSize: number;
  rawOffset: string;
  rawSize: number;
  characteristics: string[];
  role: string;
}

export interface RttiClassEntry {
  className: string;
  parentClass: string;
  unitName: string;
  offset: string;
  methodsCount: number | null;
  properties: string[];
  verified: boolean;
  detectionSource?: 'dfm' | 'heuristic' | 'preset';
}

export interface ExtractedDfmResource {
  name: string;
  offset: string;
  format: 'TPF0 Binary' | 'DFM Text';
  sizeBytes: number;
  dfmText: string;
  rootFormClass: string;
  componentCount: number;
}

export interface ReaAnalysisReport {
  targetName: string;
  targetType: 'PE32 Executable' | 'BPL Package' | 'DFM Form Resource' | 'Object Pascal Unit';
  fileSizeBytes: number;
  sha256: string;
  isIllustrativeExample?: boolean;
  compilerSignature: string;
  architecture: string;
  imageBase: string;
  entryPointRva: string;
  isBorlandDelphi7: boolean;
  classificationNotes: string;
  limits: {
    maxBytesScanned: number;
    maxStringsExtracted: number;
    truncated: boolean;
  };
  stages: ReaStageRecord[];
  sections: PeSectionInfo[];
  rttiClasses: RttiClassEntry[];
  imports: { dll: string; symbols: string[] }[];
  stringsSample: { offset: string; value: string; category: 'VCL' | 'Win32' | 'UI' | 'RTL' }[];
  extractedForms: ExtractedDfmResource[];
  hexPreview: { offset: string; hex: string; ascii: string }[];
  unknowns: string[];
}
