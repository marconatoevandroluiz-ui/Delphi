'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlignLeft,
  ArrowRightLeft,
  BarChart3,
  Bell,
  Braces,
  Calendar,
  CheckSquare,
  ChevronsUpDown,
  CircleDot,
  Clock,
  Columns,
  Cpu,
  Database,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  FolderOpen,
  FolderSync,
  FolderTree,
  Gauge,
  GitCommitHorizontal,
  Globe,
  HardDrive,
  Image,
  ImagePlus,
  Inbox,
  Layers,
  LayoutGrid,
  LayoutPanelTop,
  Link2,
  List,
  Mail,
  MousePointer,
  Network,
  Palette,
  PieChart,
  PlayCircle,
  Plug,
  Printer,
  Radio,
  RefreshCw,
  Replace,
  Save,
  Search,
  Send,
  Server,
  Settings2,
  Share2,
  SlidersHorizontal,
  Snowflake,
  Square,
  Table,
  Terminal,
  Type,
  Waypoints,
  X,
} from 'lucide-react';
import { PALETTE_CATEGORIES } from '@/lib/delphi/componentRegistry';
import type { DelphiProject, PaletteCategory, VclComponentType } from '@/lib/delphi/types';

interface PaletteItem {
  type: VclComponentType;
  shortLabel: string;
  description: string;
  category: PaletteCategory;
  icon: React.ReactNode;
}

const PALETTE_ITEMS: PaletteItem[] = [
  { type: 'TLabel', shortLabel: 'Label', description: 'Rótulo de texto estático (TLabel)', category: 'Standard', icon: <Type className="w-4 h-4" /> },
  { type: 'TEdit', shortLabel: 'Edit', description: 'Caixa de entrada de texto simples (TEdit)', category: 'Standard', icon: <AlignLeft className="w-4 h-4" /> },
  { type: 'TMemo', shortLabel: 'Memo', description: 'Editor de texto multi-linha (TMemo)', category: 'Standard', icon: <Columns className="w-4 h-4" /> },
  { type: 'TButton', shortLabel: 'Button', description: 'Botão de ação padrão VCL (TButton)', category: 'Standard', icon: <Square className="w-4 h-4" /> },
  { type: 'TCheckBox', shortLabel: 'CheckBox', description: 'Caixa de seleção booleana (TCheckBox)', category: 'Standard', icon: <CheckSquare className="w-4 h-4" /> },
  { type: 'TRadioButton', shortLabel: 'Radio', description: 'Botão de opção exclusiva (TRadioButton)', category: 'Standard', icon: <CircleDot className="w-4 h-4" /> },
  { type: 'TListBox', shortLabel: 'ListBox', description: 'Lista selecionável de itens (TListBox)', category: 'Standard', icon: <List className="w-4 h-4" /> },
  { type: 'TComboBox', shortLabel: 'ComboBox', description: 'Caixa suspensa de opções (TComboBox)', category: 'Standard', icon: <LayoutPanelTop className="w-4 h-4" /> },
  { type: 'TPanel', shortLabel: 'Panel', description: 'Painel container com borda bevel (TPanel)', category: 'Standard', icon: <Square className="w-4 h-4" /> },
  { type: 'TGroupBox', shortLabel: 'GroupBox', description: 'Agrupador visual com legenda (TGroupBox)', category: 'Standard', icon: <Square className="w-4 h-4" /> },
  { type: 'TBitBtn', shortLabel: 'BitBtn', description: 'Botão com ícone/glifo modal (TBitBtn)', category: 'Additional', icon: <Square className="w-4 h-4" /> },
  { type: 'TSpeedButton', shortLabel: 'SpeedBtn', description: 'Botão rápido de barra de ferramentas (TSpeedButton)', category: 'Additional', icon: <MousePointer className="w-4 h-4" /> },
  { type: 'TStringGrid', shortLabel: 'StringGrid', description: 'Grade tabular de strings (TStringGrid)', category: 'Additional', icon: <Table className="w-4 h-4" /> },
  { type: 'TProgressBar', shortLabel: 'Progress', description: 'Barra de progresso Win32 (TProgressBar)', category: 'Win32', icon: <Gauge className="w-4 h-4" /> },
  { type: 'TTimer', shortLabel: 'Timer', description: 'Temporizador assíncrono OnTimer (TTimer)', category: 'System', icon: <Clock className="w-4 h-4" /> },
  { type: 'TOpenDialog', shortLabel: 'OpenDlg', description: 'Diálogo de abertura de arquivo (TOpenDialog)', category: 'Dialogs', icon: <FolderOpen className="w-4 h-4" /> },
  { type: 'TSaveDialog', shortLabel: 'SaveDlg', description: 'Diálogo para salvar arquivo (TSaveDialog)', category: 'Dialogs', icon: <Save className="w-4 h-4" /> },
  { type: 'TOpenPictureDialog', shortLabel: 'OpenPic', description: 'Diálogo de abertura de imagem (TOpenPictureDialog)', category: 'Dialogs', icon: <Image className="w-4 h-4" /> },
  { type: 'TSavePictureDialog', shortLabel: 'SavePic', description: 'Diálogo para salvar imagem (TSavePictureDialog)', category: 'Dialogs', icon: <ImagePlus className="w-4 h-4" /> },
  { type: 'TFontDialog', shortLabel: 'FontDlg', description: 'Diálogo de seleção de fonte (TFontDialog)', category: 'Dialogs', icon: <Type className="w-4 h-4" /> },
  { type: 'TColorDialog', shortLabel: 'ColorDlg', description: 'Diálogo de seleção de cor (TColorDialog)', category: 'Dialogs', icon: <Palette className="w-4 h-4" /> },
  { type: 'TPrintDialog', shortLabel: 'PrintDlg', description: 'Diálogo de impressão (TPrintDialog)', category: 'Dialogs', icon: <Printer className="w-4 h-4" /> },
  { type: 'TPrinterSetupDialog', shortLabel: 'PrnSetup', description: 'Configuração de impressora (TPrinterSetupDialog)', category: 'Dialogs', icon: <Settings2 className="w-4 h-4" /> },
  { type: 'TFindDialog', shortLabel: 'FindDlg', description: 'Diálogo localizar texto (TFindDialog)', category: 'Dialogs', icon: <Search className="w-4 h-4" /> },
  { type: 'TReplaceDialog', shortLabel: 'Replace', description: 'Diálogo localizar e substituir (TReplaceDialog)', category: 'Dialogs', icon: <Replace className="w-4 h-4" /> },
  { type: 'TTabSet', shortLabel: 'TabSet', description: 'Barra de abas Win 3.1 inferior/superior (TTabSet)', category: 'Win 3.1', icon: <LayoutPanelTop className="w-4 h-4" /> },
  { type: 'TOutline', shortLabel: 'Outline', description: 'Árvore hierárquica de itens (TOutline)', category: 'Win 3.1', icon: <FolderTree className="w-4 h-4" /> },
  { type: 'TTabbedNotebook', shortLabel: 'TabbedNb', description: 'Contêiner multi-páginas com abas (TTabbedNotebook)', category: 'Win 3.1', icon: <Layers className="w-4 h-4" /> },
  { type: 'TNotebook', shortLabel: 'Notebook', description: 'Contêiner de páginas sem abas visíveis (TNotebook)', category: 'Win 3.1', icon: <Square className="w-4 h-4" /> },
  { type: 'THeader', shortLabel: 'Header', description: 'Cabeçalho de colunas redimensionáveis (THeader)', category: 'Win 3.1', icon: <Columns className="w-4 h-4" /> },
  { type: 'TFileListBox', shortLabel: 'FileList', description: 'Lista de arquivos do diretório (TFileListBox)', category: 'Win 3.1', icon: <List className="w-4 h-4" /> },
  { type: 'TDirectoryListBox', shortLabel: 'DirList', description: 'Árvore de diretórios do disco (TDirectoryListBox)', category: 'Win 3.1', icon: <FolderOpen className="w-4 h-4" /> },
  { type: 'TDriveComboBox', shortLabel: 'DriveCbx', description: 'Seletor de unidade de disco (TDriveComboBox)', category: 'Win 3.1', icon: <HardDrive className="w-4 h-4" /> },
  { type: 'TFilterComboBox', shortLabel: 'FilterCbx', description: 'Seletor de filtro de extensão (TFilterComboBox)', category: 'Win 3.1', icon: <SlidersHorizontal className="w-4 h-4" /> },
  { type: 'TDDEClientConv', shortLabel: 'DDECliCnv', description: 'Conversação DDE cliente (TDDEClientConv)', category: 'Win 3.1', icon: <Plug className="w-4 h-4" /> },
  { type: 'TDDEClientItem', shortLabel: 'DDECliItm', description: 'Item de dados DDE cliente (TDDEClientItem)', category: 'Win 3.1', icon: <Link2 className="w-4 h-4" /> },
  { type: 'TDDEServerConv', shortLabel: 'DDESrvCnv', description: 'Conversação DDE servidor (TDDEServerConv)', category: 'Win 3.1', icon: <Server className="w-4 h-4" /> },
  { type: 'TDDEServerItem', shortLabel: 'DDESrvItm', description: 'Item de dados DDE servidor (TDDEServerItem)', category: 'Win 3.1', icon: <ArrowRightLeft className="w-4 h-4" /> },
  { type: 'TGauge', shortLabel: 'Gauge', description: 'Indicador visual de progresso/pizza/agulha (TGauge)', category: 'Samples', icon: <Gauge className="w-4 h-4" /> },
  { type: 'TColorGrid', shortLabel: 'ColorGrid', description: 'Grade de seleção de 16 cores VGA (TColorGrid)', category: 'Samples', icon: <LayoutGrid className="w-4 h-4" /> },
  { type: 'TSpinButton', shortLabel: 'SpinBtn', description: 'Botões incrementais cima/baixo (TSpinButton)', category: 'Samples', icon: <ChevronsUpDown className="w-4 h-4" /> },
  { type: 'TSpinEdit', shortLabel: 'SpinEdit', description: 'Caixa numérica com botões Spin (TSpinEdit)', category: 'Samples', icon: <SlidersHorizontal className="w-4 h-4" /> },
  { type: 'TDirectoryOutline', shortLabel: 'DirOutln', description: 'Árvore hierárquica de diretórios (TDirectoryOutline)', category: 'Samples', icon: <FolderTree className="w-4 h-4" /> },
  { type: 'TCalendar', shortLabel: 'Calendar', description: 'Grade de calendário mensal interativo (TCalendar)', category: 'Samples', icon: <Calendar className="w-4 h-4" /> },
  { type: 'TShellTreeView', shortLabel: 'ShellTree', description: 'Árvore de pastas do Windows Shell (TShellTreeView)', category: 'Samples', icon: <FolderTree className="w-4 h-4" /> },
  { type: 'TShellComboBox', shortLabel: 'ShellCbx', description: 'Seletor de pastas do Windows Shell (TShellComboBox)', category: 'Samples', icon: <LayoutPanelTop className="w-4 h-4" /> },
  { type: 'TShellListView', shortLabel: 'ShellList', description: 'Lista de arquivos do Windows Shell (TShellListView)', category: 'Samples', icon: <List className="w-4 h-4" /> },
  { type: 'TShellChangeNotifier', shortLabel: 'ShellNotif', description: 'Monitor de alterações em pastas do Shell (TShellChangeNotifier)', category: 'Samples', icon: <Bell className="w-4 h-4" /> },
  { type: 'TChartfx', shortLabel: 'Chartfx', description: 'Gráfico ActiveX Chart FX (TChartfx)', category: 'ActiveX', icon: <BarChart3 className="w-4 h-4" /> },
  { type: 'TVtChart', shortLabel: 'VtChart', description: 'Gráfico ActiveX First Impression 2D/3D (TVtChart)', category: 'ActiveX', icon: <PieChart className="w-4 h-4" /> },
  { type: 'TF1Book', shortLabel: 'F1Book', description: 'Planilha ActiveX Formula One (TF1Book)', category: 'ActiveX', icon: <Table className="w-4 h-4" /> },
  { type: 'TGraph', shortLabel: 'Graph', description: 'Gráfico ActiveX Graphics Server (TGraph)', category: 'ActiveX', icon: <Activity className="w-4 h-4" /> },
  { type: 'TWindowsMediaPlayer', shortLabel: 'MediaPly', description: 'Windows Media Player ActiveX (TWindowsMediaPlayer)', category: 'ActiveX', icon: <PlayCircle className="w-4 h-4" /> },
  { type: 'TShockwaveFlash', shortLabel: 'Flash', description: 'Shockwave Flash ActiveX Player (TShockwaveFlash)', category: 'ActiveX', icon: <Film className="w-4 h-4" /> },
  { type: 'TAcroPDF', shortLabel: 'AcroPDF', description: 'Leitor Adobe PDF ActiveX (TAcroPDF)', category: 'ActiveX', icon: <FileText className="w-4 h-4" /> },
  { type: 'TScriptControl', shortLabel: 'ScriptCtrl', description: 'Microsoft Script Control COM/ActiveX (TScriptControl)', category: 'ActiveX', icon: <FileCode2 className="w-4 h-4" /> },
  { type: 'TWebBrowser', shortLabel: 'WebBrowser', description: 'Navegador Web embutido IE/SHDocVw (TWebBrowser)', category: 'Internet / Indy', icon: <Globe className="w-4 h-4" /> },
  { type: 'TClientSocket', shortLabel: 'ClientSock', description: 'Socket TCP cliente VCL ScktComp (TClientSocket)', category: 'Internet / Indy', icon: <Plug className="w-4 h-4" /> },
  { type: 'TServerSocket', shortLabel: 'ServerSock', description: 'Socket TCP servidor VCL ScktComp (TServerSocket)', category: 'Internet / Indy', icon: <Server className="w-4 h-4" /> },
  { type: 'TWebDispatcher', shortLabel: 'WebDisp', description: 'Despachante HTTP WebBroker (TWebDispatcher)', category: 'Internet / Indy', icon: <Waypoints className="w-4 h-4" /> },
  { type: 'TPageProducer', shortLabel: 'PageProd', description: 'Gerador de templates HTML WebBroker (TPageProducer)', category: 'Internet / Indy', icon: <FileText className="w-4 h-4" /> },
  { type: 'TXMLDocument', shortLabel: 'XMLDoc', description: 'Parser/DOM XML nativo Delphi (TXMLDocument)', category: 'Internet / Indy', icon: <FileCode2 className="w-4 h-4" /> },
  { type: 'TIdTCPClient', shortLabel: 'IdTCPCli', description: 'Cliente TCP bruto Indy (TIdTCPClient)', category: 'Indy Clients', icon: <Network className="w-4 h-4" /> },
  { type: 'TIdUDPClient', shortLabel: 'IdUDPCli', description: 'Cliente UDP datagrama Indy (TIdUDPClient)', category: 'Indy Clients', icon: <Radio className="w-4 h-4" /> },
  { type: 'TIdDayTime', shortLabel: 'IdDayTime', description: 'Cliente Daytime TCP RFC 867 Indy (TIdDayTime)', category: 'Indy Clients', icon: <Clock className="w-4 h-4" /> },
  { type: 'TIdDayTimeUDP', shortLabel: 'IdDayTimU', description: 'Cliente Daytime UDP Indy (TIdDayTimeUDP)', category: 'Indy Clients', icon: <Clock className="w-4 h-4" /> },
  { type: 'TIdDNSResolver', shortLabel: 'IdDNSRes', description: 'Resolvedor de consultas DNS Indy (TIdDNSResolver)', category: 'Indy Clients', icon: <Search className="w-4 h-4" /> },
  { type: 'TIdEcho', shortLabel: 'IdEcho', description: 'Cliente Echo TCP Indy (TIdEcho)', category: 'Indy Clients', icon: <Activity className="w-4 h-4" /> },
  { type: 'TIdEchoUDP', shortLabel: 'IdEchoUDP', description: 'Cliente Echo UDP Indy (TIdEchoUDP)', category: 'Indy Clients', icon: <Activity className="w-4 h-4" /> },
  { type: 'TIdFinger', shortLabel: 'IdFinger', description: 'Cliente protocolo Finger Indy (TIdFinger)', category: 'Indy Clients', icon: <Search className="w-4 h-4" /> },
  { type: 'TIdFTP', shortLabel: 'IdFTP', description: 'Cliente FTP Indy (TIdFTP)', category: 'Indy Clients', icon: <FolderSync className="w-4 h-4" /> },
  { type: 'TIdGopher', shortLabel: 'IdGopher', description: 'Cliente protocolo Gopher Indy (TIdGopher)', category: 'Indy Clients', icon: <Globe className="w-4 h-4" /> },
  { type: 'TIdHTTP', shortLabel: 'IdHTTP', description: 'Cliente HTTP/HTTPS Indy (TIdHTTP)', category: 'Indy Clients', icon: <Globe className="w-4 h-4" /> },
  { type: 'TIdIcmpClient', shortLabel: 'IdICMP', description: 'Cliente ICMP Ping Indy (TIdIcmpClient)', category: 'Indy Clients', icon: <Activity className="w-4 h-4" /> },
  { type: 'TIdIdent', shortLabel: 'IdIdent', description: 'Cliente protocolo Ident Indy (TIdIdent)', category: 'Indy Clients', icon: <Plug className="w-4 h-4" /> },
  { type: 'TIdIMAP4', shortLabel: 'IdIMAP4', description: 'Cliente de e-mail IMAP4 Indy (TIdIMAP4)', category: 'Indy Clients', icon: <Inbox className="w-4 h-4" /> },
  { type: 'TIdIPMCastClient', shortLabel: 'IdIPMCast', description: 'Cliente IP Multicast Indy (TIdIPMCastClient)', category: 'Indy Clients', icon: <Radio className="w-4 h-4" /> },
  { type: 'TIdIRC', shortLabel: 'IdIRC', description: 'Cliente de chat IRC Indy (TIdIRC)', category: 'Indy Clients', icon: <Mail className="w-4 h-4" /> },
  { type: 'TIdLPR', shortLabel: 'IdLPR', description: 'Cliente de impressão remota LPR Indy (TIdLPR)', category: 'Indy Clients', icon: <Printer className="w-4 h-4" /> },
  { type: 'TIdNNTP', shortLabel: 'IdNNTP', description: 'Cliente de notícias Usenet NNTP Indy (TIdNNTP)', category: 'Indy Clients', icon: <FileText className="w-4 h-4" /> },
  { type: 'TIdPOP3', shortLabel: 'IdPOP3', description: 'Cliente de recebimento POP3 Indy (TIdPOP3)', category: 'Indy Clients', icon: <Inbox className="w-4 h-4" /> },
  { type: 'TIdQOTD', shortLabel: 'IdQOTD', description: 'Cliente Quote of the Day TCP Indy (TIdQOTD)', category: 'Indy Clients', icon: <FileText className="w-4 h-4" /> },
  { type: 'TIdQOTDUDP', shortLabel: 'IdQOTDUDP', description: 'Cliente Quote of the Day UDP Indy (TIdQOTDUDP)', category: 'Indy Clients', icon: <FileText className="w-4 h-4" /> },
  { type: 'TIdRexec', shortLabel: 'IdRexec', description: 'Cliente Remote Execution (rexec) Indy (TIdRexec)', category: 'Indy Clients', icon: <Terminal className="w-4 h-4" /> },
  { type: 'TIdRSH', shortLabel: 'IdRSH', description: 'Cliente Remote Shell (rsh) Indy (TIdRSH)', category: 'Indy Clients', icon: <Terminal className="w-4 h-4" /> },
  { type: 'TIdSMTP', shortLabel: 'IdSMTP', description: 'Cliente de envio de e-mail SMTP Indy (TIdSMTP)', category: 'Indy Clients', icon: <Send className="w-4 h-4" /> },
  { type: 'TIdSNMP', shortLabel: 'IdSNMP', description: 'Cliente gerenciamento SNMP Indy (TIdSNMP)', category: 'Indy Clients', icon: <Settings2 className="w-4 h-4" /> },
  { type: 'TIdSNPP', shortLabel: 'IdSNPP', description: 'Cliente protocolo SNPP Indy (TIdSNPP)', category: 'Indy Clients', icon: <Send className="w-4 h-4" /> },
  { type: 'TIdSNTP', shortLabel: 'IdSNTP', description: 'Cliente de sincronização de hora SNTP/NTP Indy (TIdSNTP)', category: 'Indy Clients', icon: <Clock className="w-4 h-4" /> },
  { type: 'TIdSysLog', shortLabel: 'IdSysLog', description: 'Cliente de log Syslog UDP Indy (TIdSysLog)', category: 'Indy Clients', icon: <FileText className="w-4 h-4" /> },
  { type: 'TIdTelnet', shortLabel: 'IdTelnet', description: 'Cliente terminal Telnet Indy (TIdTelnet)', category: 'Indy Clients', icon: <Terminal className="w-4 h-4" /> },
  { type: 'TIdTime', shortLabel: 'IdTime', description: 'Cliente protocolo Time TCP Indy (TIdTime)', category: 'Indy Clients', icon: <Clock className="w-4 h-4" /> },
  { type: 'TIdTimeUDP', shortLabel: 'IdTimeUDP', description: 'Cliente protocolo Time UDP Indy (TIdTimeUDP)', category: 'Indy Clients', icon: <Clock className="w-4 h-4" /> },
  { type: 'TIdTrivialFTP', shortLabel: 'IdTFTP', description: 'Cliente Trivial FTP (TFTP) Indy (TIdTrivialFTP)', category: 'Indy Clients', icon: <FolderSync className="w-4 h-4" /> },
  { type: 'TIdWhois', shortLabel: 'IdWhois', description: 'Cliente consulta WHOIS Indy (TIdWhois)', category: 'Indy Clients', icon: <Search className="w-4 h-4" /> },
  { type: 'TIdTCPServer', shortLabel: 'IdTCPSrv', description: 'Servidor TCP multi-thread Indy (TIdTCPServer)', category: 'Internet / Indy', icon: <Server className="w-4 h-4" /> },
  { type: 'TIdHTTPServer', shortLabel: 'IdHTTPSrv', description: 'Servidor HTTP embutido Indy (TIdHTTPServer)', category: 'Internet / Indy', icon: <Mail className="w-4 h-4" /> },
  { type: 'TIdUDPServer', shortLabel: 'IdUDPSrv', description: 'Servidor UDP datagrama Indy (TIdUDPServer)', category: 'Internet / Indy', icon: <Radio className="w-4 h-4" /> },
  { type: 'TIdAntiFreeze', shortLabel: 'IdAntiFrz', description: 'Evita congelamento da UI em chamadas Indy (TIdAntiFreeze)', category: 'Internet / Indy', icon: <Snowflake className="w-4 h-4" /> },
  { type: 'THTTPRIO', shortLabel: 'HTTPRIO', description: 'Proxy cliente SOAP / WSDL remoto (THTTPRIO)', category: 'WebServices', icon: <Globe className="w-4 h-4" /> },
  { type: 'THTTPReqResp', shortLabel: 'HTTPReqRsp', description: 'Transporte HTTP Request/Response SOAP (THTTPReqResp)', category: 'WebServices', icon: <ArrowRightLeft className="w-4 h-4" /> },
  { type: 'TOPToSoapDomConvert', shortLabel: 'OPToSoap', description: 'Conversor Object Pascal para SOAP DOM (TOPToSoapDomConvert)', category: 'WebServices', icon: <Braces className="w-4 h-4" /> },
  { type: 'THTTPSoapDispatcher', shortLabel: 'SoapDisp', description: 'Despachante HTTP de requisições SOAP (THTTPSoapDispatcher)', category: 'WebServices', icon: <Waypoints className="w-4 h-4" /> },
  { type: 'THTTPSoapPascalInvoker', shortLabel: 'SoapInvk', description: 'Invocador de interfaces SOAP Pascal (THTTPSoapPascalInvoker)', category: 'WebServices', icon: <Cpu className="w-4 h-4" /> },
  { type: 'TWSDLHTMLPublish', shortLabel: 'WSDLPub', description: 'Publicador automático de documentação WSDL/HTML (TWSDLHTMLPublish)', category: 'WebServices', icon: <FileCode2 className="w-4 h-4" /> },
  { type: 'TSoapConnection', shortLabel: 'SoapConn', description: 'Conexão DataSnap sobre SOAP/HTTP (TSoapConnection)', category: 'WebServices', icon: <Plug className="w-4 h-4" /> },
  { type: 'TDataSource', shortLabel: 'DataSource', description: 'Liga controles visuais a um DataSet (TDataSource)', category: 'Data Access', icon: <Link2 className="w-4 h-4" /> },
  { type: 'TClientDataSet', shortLabel: 'ClientDS', description: 'DataSet em memória / pacote local (TClientDataSet)', category: 'Data Access', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { type: 'TDataSetProvider', shortLabel: 'DSProvider', description: 'Provedor de pacotes entre DataSet e ClientDataSet (TDataSetProvider)', category: 'Data Access', icon: <ArrowRightLeft className="w-4 h-4" /> },
  { type: 'TXMLTransform', shortLabel: 'XMLTrans', description: 'Conversor XML/Pacote de dados (TXMLTransform)', category: 'Data Access', icon: <FileCode2 className="w-4 h-4" /> },
  { type: 'TXMLTransformProvider', shortLabel: 'XMLProv', description: 'Provedor XML bidirecional (TXMLTransformProvider)', category: 'Data Access', icon: <FolderSync className="w-4 h-4" /> },
  { type: 'TXMLTransformClient', shortLabel: 'XMLClient', description: 'Cliente de transformação XML (TXMLTransformClient)', category: 'Data Access', icon: <Braces className="w-4 h-4" /> },
  { type: 'TDBGrid', shortLabel: 'DBGrid', description: 'Grade tabular ligada a DataSource (TDBGrid)', category: 'Data Controls', icon: <Table className="w-4 h-4" /> },
  { type: 'TDBNavigator', shortLabel: 'DBNav', description: 'Barra de navegação de registros (TDBNavigator)', category: 'Data Controls', icon: <SlidersHorizontal className="w-4 h-4" /> },
  { type: 'TDBText', shortLabel: 'DBText', description: 'Rótulo somente leitura ligado a campo (TDBText)', category: 'Data Controls', icon: <Type className="w-4 h-4" /> },
  { type: 'TDBEdit', shortLabel: 'DBEdit', description: 'Caixa de edição ligada a DataField (TDBEdit)', category: 'Data Controls', icon: <AlignLeft className="w-4 h-4" /> },
  { type: 'TDBMemo', shortLabel: 'DBMemo', description: 'Memo multi-linha ligado a campo (TDBMemo)', category: 'Data Controls', icon: <Columns className="w-4 h-4" /> },
  { type: 'TDBCheckBox', shortLabel: 'DBCheck', description: 'Caixa de seleção ligada a campo booleano (TDBCheckBox)', category: 'Data Controls', icon: <CheckSquare className="w-4 h-4" /> },
  { type: 'TDBListBox', shortLabel: 'DBListBox', description: 'Lista ligada a DataField (TDBListBox)', category: 'Data Controls', icon: <List className="w-4 h-4" /> },
  { type: 'TDBComboBox', shortLabel: 'DBCombo', description: 'Caixa suspensa ligada a campo (TDBComboBox)', category: 'Data Controls', icon: <LayoutPanelTop className="w-4 h-4" /> },
  { type: 'TDBLookupComboBox', shortLabel: 'DBLookup', description: 'Combo de pesquisa em tabela auxiliar (TDBLookupComboBox)', category: 'Data Controls', icon: <Search className="w-4 h-4" /> },
  { type: 'TDBRadioGroup', shortLabel: 'DBRadioGrp', description: 'Grupo de opções ligado a DataField (TDBRadioGroup)', category: 'Data Controls', icon: <CircleDot className="w-4 h-4" /> },
  { type: 'TSQLConnection', shortLabel: 'SQLConn', description: 'Conexão unidirecional dbExpress (TSQLConnection)', category: 'dbExpress', icon: <Plug className="w-4 h-4" /> },
  { type: 'TSQLDataSet', shortLabel: 'SQLDataSet', description: 'DataSet SQL genérico dbExpress (TSQLDataSet)', category: 'dbExpress', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { type: 'TSQLQuery', shortLabel: 'SQLQuery', description: 'Consulta SQL unidirecional dbExpress (TSQLQuery)', category: 'dbExpress', icon: <Database className="w-4 h-4" /> },
  { type: 'TSQLStoredProc', shortLabel: 'SQLProc', description: 'Stored Procedure dbExpress (TSQLStoredProc)', category: 'dbExpress', icon: <PlayCircle className="w-4 h-4" /> },
  { type: 'TSQLTable', shortLabel: 'SQLTable', description: 'Tabela dbExpress (TSQLTable)', category: 'dbExpress', icon: <Table className="w-4 h-4" /> },
  { type: 'TSQLMonitor', shortLabel: 'SQLMon', description: 'Monitor de rastreamento SQL dbExpress (TSQLMonitor)', category: 'dbExpress', icon: <Activity className="w-4 h-4" /> },
  { type: 'TDCOMConnection', shortLabel: 'DCOMConn', description: 'Conexão DCOM DataSnap/MIDAS (TDCOMConnection)', category: 'DataSnap', icon: <Server className="w-4 h-4" /> },
  { type: 'TSocketConnection', shortLabel: 'SocketConn', description: 'Conexão TCP/IP Socket DataSnap (TSocketConnection)', category: 'DataSnap', icon: <Network className="w-4 h-4" /> },
  { type: 'TSimpleObjectBroker', shortLabel: 'ObjBroker', description: 'Balanceador de servidores DataSnap (TSimpleObjectBroker)', category: 'DataSnap', icon: <Waypoints className="w-4 h-4" /> },
  { type: 'TWebConnection', shortLabel: 'WebConn', description: 'Conexão HTTP/ISAPI DataSnap (TWebConnection)', category: 'DataSnap', icon: <Globe className="w-4 h-4" /> },
  { type: 'TConnectionBroker', shortLabel: 'ConnBroker', description: 'Intermediário de conexão remota (TConnectionBroker)', category: 'DataSnap', icon: <Layers className="w-4 h-4" /> },
  { type: 'TSharedConnection', shortLabel: 'SharedConn', description: 'Compartilha conexão DataSnap pai (TSharedConnection)', category: 'DataSnap', icon: <Share2 className="w-4 h-4" /> },
  { type: 'TLocalConnection', shortLabel: 'LocalConn', description: 'Conexão local in-process DataSnap (TLocalConnection)', category: 'DataSnap', icon: <Cpu className="w-4 h-4" /> },
  { type: 'TTable', shortLabel: 'Table', description: 'Tabela Paradox/dBASE/SQL via BDE (TTable)', category: 'BDE', icon: <Table className="w-4 h-4" /> },
  { type: 'TQuery', shortLabel: 'Query', description: 'Consulta SQL via BDE (TQuery)', category: 'BDE', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { type: 'TStoredProc', shortLabel: 'StoredProc', description: 'Stored Procedure BDE (TStoredProc)', category: 'BDE', icon: <PlayCircle className="w-4 h-4" /> },
  { type: 'TDatabase', shortLabel: 'Database', description: 'Conexão de banco BDE (TDatabase)', category: 'BDE', icon: <HardDrive className="w-4 h-4" /> },
  { type: 'TSession', shortLabel: 'Session', description: 'Gerenciador de sessão BDE (TSession)', category: 'BDE', icon: <Settings2 className="w-4 h-4" /> },
  { type: 'TBatchMove', shortLabel: 'BatchMove', description: 'Migração/cópia em lote BDE (TBatchMove)', category: 'BDE', icon: <ArrowRightLeft className="w-4 h-4" /> },
  { type: 'TUpdateSQL', shortLabel: 'UpdateSQL', description: 'SQL de atualização em cache BDE (TUpdateSQL)', category: 'BDE', icon: <RefreshCw className="w-4 h-4" /> },
  { type: 'TNestedTable', shortLabel: 'NestedTbl', description: 'Tabela aninhada BDE (TNestedTable)', category: 'BDE', icon: <Columns className="w-4 h-4" /> },
  { type: 'TADOConnection', shortLabel: 'ADOConn', description: 'Conexão OLE DB / ODBC via ADO (TADOConnection)', category: 'ADO', icon: <Plug className="w-4 h-4" /> },
  { type: 'TADOCommand', shortLabel: 'ADOCmd', description: 'Comando SQL/DDL sem retorno ADO (TADOCommand)', category: 'ADO', icon: <Terminal className="w-4 h-4" /> },
  { type: 'TADODataSet', shortLabel: 'ADODataSet', description: 'DataSet ADO genérico (TADODataSet)', category: 'ADO', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { type: 'TADOTable', shortLabel: 'ADOTable', description: 'Tabela direta ADO (TADOTable)', category: 'ADO', icon: <Table className="w-4 h-4" /> },
  { type: 'TADOQuery', shortLabel: 'ADOQuery', description: 'Consulta SQL ADO (TADOQuery)', category: 'ADO', icon: <Database className="w-4 h-4" /> },
  { type: 'TADOStoredProc', shortLabel: 'ADOProc', description: 'Stored Procedure ADO (TADOStoredProc)', category: 'ADO', icon: <PlayCircle className="w-4 h-4" /> },
  { type: 'TRDSConnection', shortLabel: 'RDSConn', description: 'Conexão remota RDS DataSpace (TRDSConnection)', category: 'ADO', icon: <Globe className="w-4 h-4" /> },
  { type: 'TIBTable', shortLabel: 'IBTable', description: 'Tabela InterBase Express (TIBTable)', category: 'InterBase', icon: <Table className="w-4 h-4" /> },
  { type: 'TIBQuery', shortLabel: 'IBQuery', description: 'Consulta SQL InterBase Express (TIBQuery)', category: 'InterBase', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { type: 'TIBStoredProc', shortLabel: 'IBProc', description: 'Stored Procedure InterBase (TIBStoredProc)', category: 'InterBase', icon: <PlayCircle className="w-4 h-4" /> },
  { type: 'TIBDatabase', shortLabel: 'IBDb', description: 'Conexão com banco .GDB/.FDB (TIBDatabase)', category: 'InterBase', icon: <Database className="w-4 h-4" /> },
  { type: 'TIBTransaction', shortLabel: 'IBTrans', description: 'Controle de transação IBX (TIBTransaction)', category: 'InterBase', icon: <GitCommitHorizontal className="w-4 h-4" /> },
  { type: 'TIBUpdateSQL', shortLabel: 'IBUpd', description: 'SQL customizado de atualização (TIBUpdateSQL)', category: 'InterBase', icon: <RefreshCw className="w-4 h-4" /> },
  { type: 'TIBDataSet', shortLabel: 'IBDataSet', description: 'DataSet bidirecional IBX (TIBDataSet)', category: 'InterBase', icon: <Columns className="w-4 h-4" /> },
  { type: 'TIBSQL', shortLabel: 'IBSQL', description: 'Executor SQL leve unidirecional (TIBSQL)', category: 'InterBase', icon: <Terminal className="w-4 h-4" /> },
  { type: 'TRvProject', shortLabel: 'RvProject', description: 'Gerenciador de projetos .RAV do Rave Reports (TRvProject)', category: 'Rave / QReport', icon: <FileText className="w-4 h-4" /> },
  { type: 'TRvSystem', shortLabel: 'RvSystem', description: 'Sistema de visualização e impressão Rave Reports (TRvSystem)', category: 'Rave / QReport', icon: <Printer className="w-4 h-4" /> },
  { type: 'TRvNDRWriter', shortLabel: 'RvNDR', description: 'Gravador de relatórios em formato NDR Rave (TRvNDRWriter)', category: 'Rave / QReport', icon: <Save className="w-4 h-4" /> },
  { type: 'TRvCustomConnection', shortLabel: 'RvCustCon', description: 'Conexão customizada de dados para Rave Reports (TRvCustomConnection)', category: 'Rave / QReport', icon: <Link2 className="w-4 h-4" /> },
  { type: 'TRvDataSetConnection', shortLabel: 'RvDSCon', description: 'Liga DataSet/Query ao Rave Reports (TRvDataSetConnection)', category: 'Rave / QReport', icon: <Database className="w-4 h-4" /> },
  { type: 'TRvRenderPreview', shortLabel: 'RvPreview', description: 'Renderizador de pré-visualização em tela Rave (TRvRenderPreview)', category: 'Rave / QReport', icon: <Search className="w-4 h-4" /> },
  { type: 'TRvRenderPrinter', shortLabel: 'RvPrinter', description: 'Renderizador de impressão direta Rave (TRvRenderPrinter)', category: 'Rave / QReport', icon: <Printer className="w-4 h-4" /> },
  { type: 'TRvRenderPDF', shortLabel: 'RvPDF', description: 'Exportador de relatórios para PDF Rave (TRvRenderPDF)', category: 'Rave / QReport', icon: <FileText className="w-4 h-4" /> },
  { type: 'TRvRenderHTML', shortLabel: 'RvHTML', description: 'Exportador de relatórios para HTML Rave (TRvRenderHTML)', category: 'Rave / QReport', icon: <FileCode2 className="w-4 h-4" /> },
  { type: 'TRvRenderRTF', shortLabel: 'RvRTF', description: 'Exportador de relatórios para RTF Rave (TRvRenderRTF)', category: 'Rave / QReport', icon: <FileText className="w-4 h-4" /> },
  { type: 'TRvRenderText', shortLabel: 'RvText', description: 'Exportador de relatórios para texto puro Rave (TRvRenderText)', category: 'Rave / QReport', icon: <AlignLeft className="w-4 h-4" /> },
  { type: 'TQuickRep', shortLabel: 'QuickRep', description: 'Folha principal de relatório QuickReport (TQuickRep)', category: 'Rave / QReport', icon: <LayoutGrid className="w-4 h-4" /> },
  { type: 'TQRSubDetail', shortLabel: 'QRSubDet', description: 'Banda mestre-detalhe para sub-registros (TQRSubDetail)', category: 'Rave / QReport', icon: <Layers className="w-4 h-4" /> },
  { type: 'TQRBand', shortLabel: 'QRBand', description: 'Banda estrutural de cabeçalho/detalhe/rodapé (TQRBand)', category: 'Rave / QReport', icon: <LayoutPanelTop className="w-4 h-4" /> },
  { type: 'TQRGroup', shortLabel: 'QRGroup', description: 'Banda de agrupamento por expressão (TQRGroup)', category: 'Rave / QReport', icon: <Layers className="w-4 h-4" /> },
  { type: 'TQRLabel', shortLabel: 'QRLabel', description: 'Rótulo de texto estático no relatório (TQRLabel)', category: 'Rave / QReport', icon: <Type className="w-4 h-4" /> },
  { type: 'TQRDBText', shortLabel: 'QRDBText', description: 'Campo de banco de dados impresso no relatório (TQRDBText)', category: 'Rave / QReport', icon: <Database className="w-4 h-4" /> },
  { type: 'TQRExpr', shortLabel: 'QRExpr', description: 'Campo calculado com expressão SUM/COUNT/IF (TQRExpr)', category: 'Rave / QReport', icon: <Braces className="w-4 h-4" /> },
  { type: 'TQRSysData', shortLabel: 'QRSysData', description: 'Dado automático de sistema: página, data ou hora (TQRSysData)', category: 'Rave / QReport', icon: <Clock className="w-4 h-4" /> },
  { type: 'TQRShape', shortLabel: 'QRShape', description: 'Linha, retângulo ou círculo decorativo QuickReport (TQRShape)', category: 'Rave / QReport', icon: <Square className="w-4 h-4" /> },
  { type: 'TQRImage', shortLabel: 'QRImage', description: 'Logotipo ou imagem embutida no relatório (TQRImage)', category: 'Rave / QReport', icon: <Image className="w-4 h-4" /> },
  { type: 'TQRPreview', shortLabel: 'QRPreview', description: 'Área de visualização personalizada QuickReport (TQRPreview)', category: 'Rave / QReport', icon: <Search className="w-4 h-4" /> },
  { type: 'TQRCompositeReport', shortLabel: 'QRCompos', description: 'Agrupador de múltiplos relatórios QuickReport (TQRCompositeReport)', category: 'Rave / QReport', icon: <Layers className="w-4 h-4" /> },
  { type: 'TQRTextFilter', shortLabel: 'QRTxtFlt', description: 'Filtro de exportação TXT QuickReport (TQRTextFilter)', category: 'Rave / QReport', icon: <FileText className="w-4 h-4" /> },
  { type: 'TQRCSVFilter', shortLabel: 'QRCSVFlt', description: 'Filtro de exportação CSV QuickReport (TQRCSVFilter)', category: 'Rave / QReport', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { type: 'TQRHTMLFilter', shortLabel: 'QRHtmlFlt', description: 'Filtro de exportação HTML QuickReport (TQRHTMLFilter)', category: 'Rave / QReport', icon: <FileCode2 className="w-4 h-4" /> },
];

interface ComponentPaletteProps {
  activeProject?: DelphiProject;
  armedComponent: VclComponentType | null;
  onArmComponent: (type: VclComponentType | null) => void;
  onQuickAdd: (type: VclComponentType) => void;
  onSelectProject?: (project: DelphiProject) => void;
  onNewBlankProject?: () => void;
  onExportFiles?: () => void;
  onImportFiles?: (files: FileList) => void;
  onInsertInterBaseKit?: () => void;
  isRunning: boolean;
}

export default function ComponentPalette({
  armedComponent,
  onArmComponent,
  onQuickAdd,
  onInsertInterBaseKit,
  isRunning,
}: ComponentPaletteProps) {
  const [category, setCategory] = useState<PaletteCategory>('Standard');
  const [filterText, setFilterText] = useState('');

  const visibleItems = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (q) {
      return PALETTE_ITEMS.filter(
        (item) =>
          item.shortLabel.toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
      );
    }
    return PALETTE_ITEMS.filter((item) => item.category === category);
  }, [category, filterText]);

  return (
    <section
      aria-label="Tool Palette"
      className="bg-ide-elevated border-b border-ide-border shrink-0 select-none"
    >
      {/* Linha 1: Abas clássicas Delphi 7 + Busca rápida */}
      <div className="px-1.5 pt-px border-b border-ide-border flex items-center justify-between gap-1">
        <div
          role="tablist"
          aria-label="Categorias da paleta de componentes"
          className="flex items-center gap-0.5 overflow-x-auto min-w-0 flex-1"
        >
          {PALETTE_CATEGORIES.map((cat) => {
            const isActive = category === cat && !filterText.trim();
            return (
              <button
                key={cat}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => {
                  setCategory(cat);
                  setFilterText('');
                }}
                className={`px-1.5 py-px text-[10px] leading-tight rounded-t-[2px] border-t border-x transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-ide-surface border-ide-border text-ide-text font-semibold -mb-px'
                    : 'border-transparent text-ide-muted hover:text-ide-text hover:bg-ide-surface/50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 pb-px shrink-0">
          {armedComponent && (
            <span className="hidden lg:inline text-[10px] font-medium text-ide-accent whitespace-nowrap">
              <span className="font-mono">{armedComponent}</span>
            </span>
          )}

          <div className="relative flex items-center">
            <Search className="w-2.5 h-2.5 text-ide-muted absolute left-1.5 pointer-events-none" />
            <input
              type="text"
              aria-label="Buscar componente na paleta"
              placeholder="Buscar..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="w-24 sm:w-32 h-4 pl-5 pr-4 text-[10px] bg-ide-surface border border-ide-border rounded-[2px] text-ide-text placeholder:text-ide-muted focus:outline-none focus:border-ide-accent"
            />
            {filterText && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setFilterText('')}
                className="absolute right-1 text-ide-muted hover:text-ide-text cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Linha 2: Faixa horizontal ultra-compacta de componentes */}
      <div className="px-1.5 py-0.5 bg-ide-surface flex items-center gap-0.5 overflow-x-auto">
        <button
          type="button"
          disabled={isRunning}
          onClick={() => onArmComponent(null)}
          title="Modo Ponteiro: selecionar e mover componentes no formulário"
          className={`h-5 px-1.5 rounded-[2px] border flex items-center justify-center gap-1 shrink-0 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
            armedComponent === null
              ? 'bg-ide-accent text-ide-accent-fg border-ide-accent font-semibold'
              : 'bg-ide-elevated/70 border-ide-border text-ide-text hover:bg-ide-elevated'
          }`}
        >
          <MousePointer className="w-2.5 h-2.5" />
          <span className="text-[10px] leading-none">Ponteiro</span>
        </button>

        <div aria-hidden="true" className="h-3.5 w-px bg-ide-border shrink-0 mx-0.5" />

        {visibleItems.length === 0 ? (
          <span className="text-[10px] text-ide-muted px-2">
            Nenhum componente encontrado para &ldquo;{filterText}&rdquo;.
          </span>
        ) : (
          <div className="flex items-center gap-0.5">
            {visibleItems.map((item) => {
              const isArmed = armedComponent === item.type;
              return (
                <button
                  key={item.type}
                  type="button"
                  disabled={isRunning}
                  onClick={() => onArmComponent(isArmed ? null : item.type)}
                  onDoubleClick={() => onQuickAdd(item.type)}
                  title={`${item.description} — Clique para armar ou duplo clique para inserir no Form`}
                  className={`h-5 px-1.5 rounded-[2px] border flex items-center justify-center gap-1 shrink-0 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    isArmed
                      ? 'bg-ide-accent text-ide-accent-fg border-ide-accent font-semibold'
                      : 'bg-ide-elevated/60 border-ide-border text-ide-text hover:bg-ide-elevated hover:border-ide-border-strong'
                  }`}
                >
                  <span
                    className={`[&>svg]:w-2.5 [&>svg]:h-2.5 ${
                      isArmed ? 'text-ide-accent-fg' : 'text-ide-accent'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="text-[10px] font-mono leading-none whitespace-nowrap">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {category === 'InterBase' && !filterText.trim() && onInsertInterBaseKit && (
          <>
            <div aria-hidden="true" className="h-3.5 w-px bg-ide-border shrink-0 mx-0.5" />
            <button
              type="button"
              disabled={isRunning}
              onClick={onInsertInterBaseKit}
              title="Inserir no formulário atual os componentes de conexão InterBase (Banco, Local, Global, Nome do Banco, IBDatabase, IBTransaction, IBQuery)"
              className="h-5 px-1.5 rounded-[2px] border border-ide-blue/50 bg-ide-blue/10 hover:bg-ide-blue/20 text-ide-text flex items-center justify-center gap-1 shrink-0 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Database className="w-2.5 h-2.5 text-ide-blue" />
              <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                + Conexão IBX
              </span>
            </button>
          </>
        )}
      </div>
    </section>
  );
}
