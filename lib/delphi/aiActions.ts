import { COMPONENT_REGISTRY, KNOWN_VCL_TYPE_SET, createDefaultComponent } from './componentRegistry';
import { syncPascalSourceWithForm } from './dfmCodec';
import type { DelphiProject, VclComponent, VclComponentType } from './types';

export type DelphiAiAction =
  | {
      tool: 'move_resize_component';
      name: string;
      left?: number;
      top?: number;
      width?: number;
      height?: number;
      dx?: number;
      dy?: number;
    }
  | {
      tool: 'update_component_properties';
      name: string;
      newName?: string;
      caption?: string;
      text?: string;
      color?: string;
      enabled?: boolean;
      visible?: boolean;
      checked?: boolean;
      readOnly?: boolean;
      parentName?: string | null;
      dataSource?: string;
      dataField?: string;
      dataSet?: string;
      databaseName?: string;
      tableName?: string;
      sql?: string[];
      items?: string[];
      lines?: string[];
      url?: string;
      host?: string;
      port?: number;
      active?: boolean;
      connected?: boolean;
    }
  | {
      tool: 'add_component';
      type: VclComponentType;
      name?: string;
      left?: number;
      top?: number;
      width?: number;
      height?: number;
      caption?: string;
      text?: string;
      color?: string;
      parentName?: string | null;
    }
  | {
      tool: 'delete_component';
      name: string;
    }
  | {
      tool: 'update_form';
      formCaption?: string;
      formWidth?: number;
      formHeight?: number;
      formColor?: string;
    }
  | {
      tool: 'arrange_components';
      arrangement:
        | 'align_left'
        | 'align_top'
        | 'center_horizontally'
        | 'distribute_vertically'
        | 'distribute_horizontally'
        | 'snap_to_grid';
      names: string[];
    }
  | {
      tool: 'select_component';
      name: string | null;
    };

function findComponent(components: VclComponent[], identifier: string): VclComponent | undefined {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return undefined;
  return (
    components.find((c) => c.id.toLowerCase() === clean) ??
    components.find((c) => c.name.toLowerCase() === clean)
  );
}

function clampCoord(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function resolveVclType(rawType: string): VclComponentType | null {
  const trimmed = rawType.trim();
  if (KNOWN_VCL_TYPE_SET.has(trimmed)) {
    return trimmed as VclComponentType;
  }
  const lower = trimmed.toLowerCase();
  for (const key of KNOWN_VCL_TYPE_SET) {
    if (key.toLowerCase() === lower) {
      return key as VclComponentType;
    }
  }
  const withPrefix = `t${lower}`;
  for (const key of KNOWN_VCL_TYPE_SET) {
    if (key.toLowerCase() === withPrefix) {
      return key as VclComponentType;
    }
  }
  return null;
}

export interface ApplyAiActionsResult {
  nextProject: DelphiProject;
  selectedId?: string | null;
  changeLogs: string[];
  toolFeedback: { tool: string; ok: boolean; detail: string }[];
}

export function applyAiActionsToProject(
  project: DelphiProject,
  actions: DelphiAiAction[]
): ApplyAiActionsResult {
  let current: DelphiProject = {
    ...project,
    components: project.components.map((c) => ({
      ...c,
      items: c.items ? [...c.items] : undefined,
      lines: c.lines ? [...c.lines] : undefined,
      sql: c.sql ? [...c.sql] : undefined,
      events: { ...c.events },
    })),
  };

  let nextSelectedId: string | null | undefined = undefined;
  const changeLogs: string[] = [];
  const toolFeedback: { tool: string; ok: boolean; detail: string }[] = [];
  const renames: { oldName: string; newName: string }[] = [];
  const deletedNames: string[] = [];
  let structuralChange = false;

  for (const action of actions) {
    switch (action.tool) {
      case 'move_resize_component': {
        const target = findComponent(current.components, action.name);
        if (!target) {
          toolFeedback.push({
            tool: action.tool,
            ok: false,
            detail: `Componente "${action.name}" não encontrado no formulário.`,
          });
          break;
        }
        const nextLeft =
          typeof action.left === 'number'
            ? clampCoord(action.left, 0, 1200)
            : typeof action.dx === 'number'
            ? clampCoord(target.left + action.dx, 0, 1200)
            : target.left;
        const nextTop =
          typeof action.top === 'number'
            ? clampCoord(action.top, 0, 1000)
            : typeof action.dy === 'number'
            ? clampCoord(target.top + action.dy, 0, 1000)
            : target.top;
        const nextWidth =
          typeof action.width === 'number'
            ? clampCoord(action.width, 16, 960)
            : target.width;
        const nextHeight =
          typeof action.height === 'number'
            ? clampCoord(action.height, 16, 720)
            : target.height;

        current.components = current.components.map((c) =>
          c.id === target.id
            ? { ...c, left: nextLeft, top: nextTop, width: nextWidth, height: nextHeight }
            : c
        );
        nextSelectedId = target.id;
        const msg = `${target.name} movido/ajustado para (${nextLeft}, ${nextTop}, ${nextWidth}×${nextHeight})`;
        changeLogs.push(msg);
        toolFeedback.push({ tool: action.tool, ok: true, detail: msg });
        break;
      }

      case 'update_component_properties': {
        const target = findComponent(current.components, action.name);
        if (!target) {
          toolFeedback.push({
            tool: action.tool,
            ok: false,
            detail: `Componente "${action.name}" não encontrado no formulário.`,
          });
          break;
        }
        const patch: Partial<VclComponent> = {};
        const editedProps: string[] = [];

        if (typeof action.newName === 'string' && action.newName.trim()) {
          const candidate = action.newName.trim().replace(/[^A-Za-z0-9_]/g, '');
          const collision = current.components.some(
            (c) => c.id !== target.id && c.name.toLowerCase() === candidate.toLowerCase()
          );
          if (candidate && /^[A-Za-z_][A-Za-z0-9_]*$/.test(candidate) && !collision) {
            patch.name = candidate;
            renames.push({ oldName: target.name, newName: candidate });
            structuralChange = true;
            editedProps.push(`Name=${candidate}`);
          }
        }
        if (typeof action.caption === 'string') {
          patch.caption = action.caption;
          editedProps.push(`Caption='${action.caption}'`);
        }
        if (typeof action.text === 'string') {
          patch.text = action.text;
          editedProps.push(`Text='${action.text}'`);
        }
        if (typeof action.color === 'string' && action.color.trim()) {
          patch.color = action.color.trim();
          editedProps.push(`Color=${patch.color}`);
        }
        if (typeof action.enabled === 'boolean') {
          patch.enabled = action.enabled;
          editedProps.push(`Enabled=${action.enabled}`);
        }
        if (typeof action.visible === 'boolean') {
          patch.visible = action.visible;
          editedProps.push(`Visible=${action.visible}`);
        }
        if (typeof action.checked === 'boolean') {
          patch.checked = action.checked;
          editedProps.push(`Checked=${action.checked}`);
        }
        if (typeof action.readOnly === 'boolean') {
          patch.readOnly = action.readOnly;
          editedProps.push(`ReadOnly=${action.readOnly}`);
        }
        if (action.parentName !== undefined) {
          if (
            action.parentName === null ||
            action.parentName === '' ||
            action.parentName.toLowerCase() === current.formName.toLowerCase()
          ) {
            patch.parentId = null;
            editedProps.push(`Parent=${current.formName}`);
          } else {
            const parentComp = findComponent(current.components, action.parentName);
            if (parentComp && parentComp.id !== target.id) {
              patch.parentId = parentComp.id;
              editedProps.push(`Parent=${parentComp.name}`);
            }
          }
        }
        if (typeof action.dataSource === 'string') {
          patch.dataSource = action.dataSource;
          editedProps.push(`DataSource=${action.dataSource}`);
        }
        if (typeof action.dataField === 'string') {
          patch.dataField = action.dataField;
          editedProps.push(`DataField=${action.dataField}`);
        }
        if (typeof action.dataSet === 'string') {
          patch.dataSet = action.dataSet;
          editedProps.push(`DataSet=${action.dataSet}`);
        }
        if (typeof action.databaseName === 'string') {
          patch.databaseName = action.databaseName;
          editedProps.push(`DatabaseName=${action.databaseName}`);
        }
        if (typeof action.tableName === 'string') {
          patch.tableName = action.tableName;
          editedProps.push(`TableName=${action.tableName}`);
        }
        if (Array.isArray(action.sql)) {
          patch.sql = action.sql.map((s) => String(s));
          editedProps.push('SQL');
        }
        if (Array.isArray(action.items)) {
          patch.items = action.items.map((s) => String(s));
          editedProps.push('Items');
        }
        if (Array.isArray(action.lines)) {
          patch.lines = action.lines.map((s) => String(s));
          editedProps.push('Lines');
        }
        if (typeof action.url === 'string') {
          patch.url = action.url;
          editedProps.push(`URL=${action.url}`);
        }
        if (typeof action.host === 'string') {
          patch.host = action.host;
          editedProps.push(`Host=${action.host}`);
        }
        if (typeof action.port === 'number' && Number.isFinite(action.port)) {
          patch.port = Math.max(1, Math.min(65535, Math.round(action.port)));
          editedProps.push(`Port=${patch.port}`);
        }
        if (typeof action.active === 'boolean') {
          patch.active = action.active;
          editedProps.push(`Active=${action.active}`);
        }
        if (typeof action.connected === 'boolean') {
          patch.connected = action.connected;
          editedProps.push(`Connected=${action.connected}`);
        }

        current.components = current.components.map((c) =>
          c.id === target.id ? { ...c, ...patch } : c
        );
        nextSelectedId = target.id;
        const msg = `${target.name} atualizado (${editedProps.join(', ') || 'sem alterações'})`;
        changeLogs.push(msg);
        toolFeedback.push({ tool: action.tool, ok: true, detail: msg });
        break;
      }

      case 'add_component': {
        const resolvedType = resolveVclType(action.type);
        if (!resolvedType || resolvedType === 'TForm') {
          toolFeedback.push({
            tool: action.tool,
            ok: false,
            detail: `Tipo VCL "${action.type}" não reconhecido.`,
          });
          break;
        }
        const x = typeof action.left === 'number' ? clampCoord(action.left, 0, 1000) : 24;
        const y = typeof action.top === 'number' ? clampCoord(action.top, 0, 800) : 24;
        const created = createDefaultComponent(resolvedType, current.components, x, y);
        const def = COMPONENT_REGISTRY[resolvedType];

        if (typeof action.name === 'string' && action.name.trim()) {
          const cleanName = action.name.trim().replace(/[^A-Za-z0-9_]/g, '');
          const exists = current.components.some(
            (c) => c.name.toLowerCase() === cleanName.toLowerCase()
          );
          if (cleanName && /^[A-Za-z_][A-Za-z0-9_]*$/.test(cleanName) && !exists) {
            created.name = cleanName;
          }
        }
        if (typeof action.width === 'number') {
          created.width = clampCoord(action.width, 16, 960);
        } else {
          created.width = created.width ?? def.defaultWidth;
        }
        if (typeof action.height === 'number') {
          created.height = clampCoord(action.height, 16, 720);
        } else {
          created.height = created.height ?? def.defaultHeight;
        }
        if (typeof action.caption === 'string') created.caption = action.caption;
        if (typeof action.text === 'string') created.text = action.text;
        if (typeof action.color === 'string' && action.color.trim()) {
          created.color = action.color.trim();
        }
        if (typeof action.parentName === 'string' && action.parentName.trim()) {
          const parentComp = findComponent(current.components, action.parentName);
          if (parentComp) created.parentId = parentComp.id;
        }

        current.components.push(created);
        structuralChange = true;
        nextSelectedId = created.id;
        const msg = `${created.name}: ${created.type} adicionado em (${created.left}, ${created.top})`;
        changeLogs.push(msg);
        toolFeedback.push({ tool: action.tool, ok: true, detail: msg });
        break;
      }

      case 'delete_component': {
        const target = findComponent(current.components, action.name);
        if (!target) {
          toolFeedback.push({
            tool: action.tool,
            ok: false,
            detail: `Componente "${action.name}" não encontrado para exclusão.`,
          });
          break;
        }
        current.components = current.components.filter((c) => c.id !== target.id);
        deletedNames.push(target.name);
        structuralChange = true;
        if (nextSelectedId === target.id) nextSelectedId = null;
        const msg = `${target.name} (${target.type}) removido do formulário`;
        changeLogs.push(msg);
        toolFeedback.push({ tool: action.tool, ok: true, detail: msg });
        break;
      }

      case 'update_form': {
        const changed: string[] = [];
        if (typeof action.formCaption === 'string') {
          current.formCaption = action.formCaption;
          changed.push(`Caption='${action.formCaption}'`);
        }
        if (typeof action.formWidth === 'number') {
          current.formWidth = clampCoord(action.formWidth, 280, 960);
          changed.push(`Width=${current.formWidth}`);
        }
        if (typeof action.formHeight === 'number') {
          current.formHeight = clampCoord(action.formHeight, 220, 720);
          changed.push(`Height=${current.formHeight}`);
        }
        if (typeof action.formColor === 'string' && action.formColor.trim()) {
          current.formColor = action.formColor.trim();
          changed.push(`Color=${current.formColor}`);
        }
        structuralChange = true;
        const msg = `${current.formName} atualizado (${changed.join(', ')})`;
        changeLogs.push(msg);
        toolFeedback.push({ tool: action.tool, ok: true, detail: msg });
        break;
      }

      case 'arrange_components': {
        const resolved = action.names
          .map((n) => findComponent(current.components, n))
          .filter((c): c is VclComponent => Boolean(c));

        if (resolved.length === 0) {
          toolFeedback.push({
            tool: action.tool,
            ok: false,
            detail: 'Nenhum componente válido informado para alinhamento.',
          });
          break;
        }

        const idOrder = resolved.map((c) => c.id);
        const byId = new Map<string, Partial<VclComponent>>();

        switch (action.arrangement) {
          case 'align_left': {
            const minLeft = Math.min(...resolved.map((c) => c.left));
            for (const c of resolved) byId.set(c.id, { left: minLeft });
            break;
          }
          case 'align_top': {
            const minTop = Math.min(...resolved.map((c) => c.top));
            for (const c of resolved) byId.set(c.id, { top: minTop });
            break;
          }
          case 'center_horizontally': {
            for (const c of resolved) {
              const centered = Math.max(0, Math.round((current.formWidth - c.width) / 2));
              byId.set(c.id, { left: centered });
            }
            break;
          }
          case 'snap_to_grid': {
            for (const c of resolved) {
              byId.set(c.id, {
                left: Math.round(c.left / 8) * 8,
                top: Math.round(c.top / 8) * 8,
                width: Math.max(16, Math.round(c.width / 8) * 8),
                height: Math.max(16, Math.round(c.height / 8) * 8),
              });
            }
            break;
          }
          case 'distribute_vertically': {
            const sorted = [...resolved].sort((a, b) => a.top - b.top);
            let cursorTop = sorted[0].top;
            for (const c of sorted) {
              byId.set(c.id, { top: cursorTop });
              cursorTop += c.height + 10;
            }
            break;
          }
          case 'distribute_horizontally': {
            const sorted = [...resolved].sort((a, b) => a.left - b.left);
            let cursorLeft = sorted[0].left;
            for (const c of sorted) {
              byId.set(c.id, { left: cursorLeft });
              cursorLeft += c.width + 10;
            }
            break;
          }
        }

        current.components = current.components.map((c) => {
          const patch = byId.get(c.id);
          return patch ? { ...c, ...patch } : c;
        });
        nextSelectedId = idOrder[0];
        const msg = `${resolved.length} componente(s) organizados (${action.arrangement})`;
        changeLogs.push(msg);
        toolFeedback.push({ tool: action.tool, ok: true, detail: msg });
        break;
      }

      case 'select_component': {
        if (action.name === null || action.name.toLowerCase() === current.formName.toLowerCase()) {
          nextSelectedId = null;
          toolFeedback.push({ tool: action.tool, ok: true, detail: `Formulário ${current.formName} selecionado.` });
        } else {
          const target = findComponent(current.components, action.name);
          if (target) {
            nextSelectedId = target.id;
            toolFeedback.push({ tool: action.tool, ok: true, detail: `${target.name} selecionado.` });
          } else {
            toolFeedback.push({ tool: action.tool, ok: false, detail: `Componente "${action.name}" não encontrado.` });
          }
        }
        break;
      }
    }
  }

  for (const r of renames) {
    current.pascalSource = syncPascalSourceWithForm(current, { rename: r });
  }
  if (deletedNames.length > 0) {
    current.pascalSource = syncPascalSourceWithForm(current, { deletedNames });
  } else if (structuralChange && renames.length === 0) {
    current.pascalSource = syncPascalSourceWithForm(current);
  }

  return {
    nextProject: current,
    selectedId: nextSelectedId,
    changeLogs,
    toolFeedback,
  };
}
