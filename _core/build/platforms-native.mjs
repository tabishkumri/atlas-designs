// ==========================================================================
// Atlas Design native platform contracts and starter primitives.
// Called by _core/build/build.mjs after the web component contracts exist. Writes:
//   _external/platforms/{swift,kotlin,flutter,react-native}/contracts/<name>.json,
//   index.json and schema.json for every component;
//   primitives/ with six starter primitives per platform using only exported token names;
//   an updated MANIFEST.json with the native sections.
// Every generated file is validated here: token references resolve against the
// generated token exports, brackets balance in every code file, and every
// file is listed in its index or the manifest.
// ==========================================================================

const camel = (id) => String(id).split(/[.\-]/).map((s, i) => (i === 0 ? s : s[0].toUpperCase() + s.slice(1))).join('');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const PLATFORMS = [
  { id: 'swift', dir: 'swift', name: 'iOS (SwiftUI and UIKit)', short: 'SwiftUI', tokenFile: '_external/platforms/swift/AtlasTokens.swift', ext: '.swift' },
  { id: 'kotlin', dir: 'kotlin', name: 'Android (Jetpack Compose)', short: 'Jetpack Compose', tokenFile: '_external/platforms/kotlin/AtlasTokens.kt', ext: '.kt' },
  { id: 'flutter', dir: 'flutter', name: 'Flutter', short: 'Flutter', tokenFile: '_external/platforms/flutter/atlas_tokens.dart', ext: '.dart' },
  { id: 'react-native', dir: 'react-native', name: 'React Native', short: 'React Native', tokenFile: '_external/platforms/react-native/atlas-tokens.ts', ext: '.tsx' },
];
const PRIMITIVE_NAMES = ['Button', 'TextField', 'Card', 'Alert', 'Badge', 'Switch'];

const ROLE_FALLBACK = {
  swift: 'native control role plus .accessibilityLabel and .accessibilityValue',
  kotlin: 'native semantics role plus contentDescription and stateDescription',
  flutter: 'Semantics(label: ..., value: ...) on the native widget',
  'react-native': 'accessibilityLabel plus accessibilityRole where a matching role exists',
};

const ROLE_MAP = {
  swift: {
    button: '.isButton (accessibilityAddTraits)', link: '.isLink', img: '.isImage', image: '.isImage',
    heading: '.isHeader', header: '.isHeader', statictext: '.isStaticText', searchbox: '.isSearchField',
    textbox: 'native TextField or TextEditor with .accessibilityLabel', switch: '.isToggle plus native Toggle',
    checkbox: '.isToggle plus native Toggle', dialog: 'accessibilityViewIsModal plus .isModal',
    alertdialog: 'accessibilityViewIsModal plus .isModal', alert: 'AccessibilityNotification.Announcement',
    status: 'AccessibilityNotification.Announcement', tab: 'native TabView with .isSelected',
    tablist: 'native TabView', progressbar: 'native ProgressView with label and value', slider: 'native Slider',
    combobox: 'native Picker or Menu with .isButton', listbox: 'native Picker or List with labels',
    radio: '.isSelected plus native Picker', radiogroup: 'native Picker or grouped buttons with .isSelected',
    menu: 'native Menu with .isButton on its trigger', menuitem: '.isButton with accessibilityLabel',
    tooltip: '.accessibilityHint', separator: '.accessibilityHidden(true)', presentation: '.accessibilityHidden(true)',
    none: '.accessibilityHidden(true)', navigation: '.accessibilityLabel on the navigation container',
    banner: '.accessibilityLabel on the banner container', region: '.accessibilityLabel on the labelled group',
    table: 'native Table or List with row labels', grid: 'native List or Grid with cell labels',
  },
  kotlin: {
    button: 'Modifier.semantics { role = Role.Button }', link: 'Modifier.semantics { role = Role.Button } with clickable text styling',
    img: 'Modifier.semantics { role = Role.Image }', image: 'Modifier.semantics { role = Role.Image }',
    heading: 'Modifier.semantics { heading() }', header: 'Modifier.semantics { heading() }',
    textbox: 'native TextField with contentDescription and error()', searchbox: 'native TextField with contentDescription',
    switch: 'Modifier.semantics { role = Role.Switch } plus native Switch', checkbox: 'Modifier.semantics { role = Role.Checkbox } plus toggleable',
    dialog: 'Dialog with Modifier.semantics { paneTitle = ... }', alertdialog: 'Dialog with paneTitle and Role', 
    alert: 'Modifier.semantics { liveRegion = LiveRegionMode.Assertive }', status: 'Modifier.semantics { liveRegion = LiveRegionMode.Polite }',
    tab: 'Modifier.semantics { role = Role.Tab; selected = ... }', tablist: 'Modifier.selectableGroup()',
    progressbar: 'Modifier.semantics { progressBarRangeInfo = ProgressBarRangeInfo(...) }', slider: 'native Slider with semantics value',
    combobox: 'Modifier.semantics { role = Role.DropdownList }', listbox: 'LazyColumn with Modifier.semantics { role = Role.DropdownList }',
    radio: 'Modifier.semantics { role = Role.RadioButton } plus selectable', radiogroup: 'Modifier.selectableGroup()',
    menu: 'DropdownMenu with Modifier.semantics { role = Role.DropdownList }', menuitem: 'Modifier.semantics { role = Role.Button }',
    tooltip: 'Modifier.semantics { stateDescription = ... }', separator: 'Modifier.clearAndSetSemantics { }',
    presentation: 'Modifier.clearAndSetSemantics { }', none: 'Modifier.clearAndSetSemantics { }',
    navigation: 'Modifier.semantics { paneTitle = ... }', banner: 'Modifier.semantics { paneTitle = ... }',
    region: 'Modifier.semantics { paneTitle = ... }', table: 'LazyColumn with row semantics', grid: 'LazyVerticalGrid with cell semantics',
  },
  flutter: {
    button: 'Semantics(button: true, label: ...)', link: 'Semantics(link: true, label: ...)',
    img: 'Semantics(image: true, label: ...)', image: 'Semantics(image: true, label: ...)',
    heading: 'Semantics(header: true, label: ...)', header: 'Semantics(header: true, label: ...)',
    textbox: 'TextField with InputDecoration labelText and errorText', searchbox: 'TextField with labelText and Semantics(label: ...)',
    switch: 'native Switch with Semantics(label: ...)', checkbox: 'native Checkbox with Semantics(label: ...)',
    dialog: 'showDialog with Semantics(scopesRoute: true, namesRoute: true)', alertdialog: 'showDialog with Semantics(liveRegion: true)',
    alert: 'Semantics(liveRegion: true, label: ...)', status: 'Semantics(liveRegion: true, label: ...)',
    tab: 'TabBar with Semantics(selected: ...)', tablist: 'Semantics(tabContainer: true)',
    progressbar: 'LinearProgressIndicator with Semantics(label: ..., value: ...)', slider: 'Slider with Semantics(label: ...)',
    combobox: 'DropdownButtonFormField with Semantics(label: ...)', listbox: 'ListView with Semantics(label: ...)',
    radio: 'Radio with Semantics(label: ...)', radiogroup: 'RadioGroup with Semantics(label: ...)',
    menu: 'PopupMenuButton with Semantics(label: ...)', menuitem: 'PopupMenuItem with Semantics(button: true)',
    tooltip: 'Tooltip with Semantics(tooltip: ...)', separator: 'ExcludeSemantics(child: ...)',
    presentation: 'ExcludeSemantics(child: ...)', none: 'ExcludeSemantics(child: ...)',
    navigation: 'Semantics(container: true, label: ...)', banner: 'Semantics(container: true, label: ...)',
    region: 'Semantics(container: true, label: ...)', table: 'DataTable with cell semantics', grid: 'GridView with cell semantics',
  },
  'react-native': {
    button: 'accessibilityRole="button"', link: 'accessibilityRole="link"', img: 'accessibilityRole="image"', image: 'accessibilityRole="image"',
    heading: 'accessibilityRole="header"', header: 'accessibilityRole="header"', searchbox: 'accessibilityRole="search"',
    textbox: 'TextInput with accessibilityLabel', switch: 'accessibilityRole="switch" plus accessibilityState checked',
    checkbox: 'accessibilityRole="checkbox" plus accessibilityState checked', dialog: 'accessibilityViewIsModal with accessibilityLabel',
    alertdialog: 'accessibilityViewIsModal with accessibilityLabel', alert: 'accessibilityLiveRegion="assertive"',
    status: 'accessibilityLiveRegion="polite"', tab: 'accessibilityRole="tab" plus accessibilityState selected',
    tablist: 'accessibilityRole="tablist"', progressbar: 'accessibilityRole="progressbar" plus accessibilityValue',
    slider: 'accessibilityRole="adjustable" plus accessibilityValue', combobox: 'accessibilityRole="combobox" where supported or button plus label',
    listbox: 'accessibilityRole="list" with option labels', radio: 'accessibilityRole="radio" plus accessibilityState checked',
    radiogroup: 'accessibilityRole="radiogroup"', menu: 'accessibilityRole="menu"', menuitem: 'accessibilityRole="menuitem"',
    tooltip: 'accessibilityHint', separator: 'importantForAccessibility="no"', presentation: 'importantForAccessibility="no-hide-descendants"',
    none: 'importantForAccessibility="no"', navigation: 'accessibilityRole="navigation"', banner: 'accessibilityRole="banner"',
    region: 'accessibilityRole="region"', table: 'accessibilityRole="list" with row labels', grid: 'accessibilityRole="grid"',
  },
};

const ARIA_MAP = {
  swift: {
    'aria-label': '.accessibilityLabel', 'aria-labelledby': '.accessibilityLabel(Text(...))', 'aria-describedby': '.accessibilityHint',
    'aria-disabled': '.disabled(true) plus .accessibilityValue("Disabled")', 'aria-invalid': '.accessibilityValue(error text) with colorBorderDanger',
    'aria-busy': '.accessibilityValue("Loading")', 'aria-expanded': '.accessibilityValue(expanded ? "Expanded" : "Collapsed")',
    'aria-pressed': '.isSelected plus .accessibilityValue', 'aria-selected': '.isSelected', 'aria-checked': '.isToggle plus native Toggle state',
    'aria-required': '.accessibilityValue("Required")', 'aria-readonly': '.disabled(true) with helper text', 'aria-controls': '.accessibilityHint naming the controlled region',
    'aria-haspopup': '.accessibilityHint("Opens menu")', 'aria-activedescendant': '.accessibilityLabel on the active row',
    'aria-owns': '.accessibilityLabel grouping', 'aria-multiselectable': '.accessibilityValue with the selected count',
  },
  kotlin: {
    'aria-label': 'Modifier.semantics { contentDescription = ... }', 'aria-labelledby': 'contentDescription from the label node',
    'aria-describedby': 'Modifier.semantics { stateDescription = ... }', 'aria-disabled': 'Modifier.semantics { disabled() }',
    'aria-invalid': 'Modifier.semantics { error(...) }', 'aria-busy': 'Modifier.semantics { stateDescription = "Loading" }',
    'aria-expanded': 'Modifier.semantics { expanded = ... }', 'aria-pressed': 'Modifier.semantics { toggleableState = ToggleableState.On/Off }',
    'aria-selected': 'Modifier.semantics { selected = ... }', 'aria-checked': 'Modifier.semantics { toggleableState = ToggleableState.On/Off }',
    'aria-required': 'Modifier.semantics { stateDescription = "Required" }', 'aria-readonly': 'native TextField readOnly = true',
    'aria-controls': 'Modifier.semantics { contentDescription = ... } naming the target', 'aria-haspopup': 'Modifier.semantics { role = Role.DropdownList }',
    'aria-activedescendant': 'Modifier.semantics { selected = true } on the active row', 'aria-owns': 'Modifier.semantics { paneTitle = ... }',
    'aria-multiselectable': 'Modifier.semantics { stateDescription = ... } with count',
  },
  flutter: {
    'aria-label': 'Semantics(label: ...)', 'aria-labelledby': 'Semantics(label: ...) from the label widget',
    'aria-describedby': 'Semantics(hint: ...)', 'aria-disabled': 'Semantics(enabled: false)',
    'aria-invalid': 'InputDecoration errorText plus Semantics(value: ...)', 'aria-busy': 'Semantics(liveRegion: true, value: "Loading")',
    'aria-expanded': 'Semantics(value: expanded ? "Expanded" : "Collapsed")', 'aria-pressed': 'Semantics(selected: ...)',
    'aria-selected': 'Semantics(selected: ...)', 'aria-checked': 'Semantics(checked: ...)', 'aria-required': 'Semantics(value: "Required")',
    'aria-readonly': 'readOnly: true on TextField with label', 'aria-controls': 'Semantics(hint: ...) naming the target',
    'aria-haspopup': 'Semantics(hint: "Opens menu")', 'aria-activedescendant': 'Semantics(selected: true) on the active row',
    'aria-owns': 'Semantics(container: true, label: ...)', 'aria-multiselectable': 'Semantics(value: ...) with selected count',
  },
  'react-native': {
    'aria-label': 'accessibilityLabel', 'aria-labelledby': 'aria-labelledby', 'aria-describedby': 'accessibilityHint',
    'aria-disabled': 'accessibilityState={{ disabled: true }}', 'aria-invalid': 'aria-invalid plus error text',
    'aria-busy': 'accessibilityState={{ busy: true }}', 'aria-expanded': 'accessibilityState={{ expanded }}',
    'aria-pressed': 'accessibilityState={{ selected }} with accessibilityRole="button"', 'aria-selected': 'accessibilityState={{ selected }}',
    'aria-checked': 'accessibilityState={{ checked }}', 'aria-required': 'aria-required', 'aria-readonly': 'editable={false} with label',
    'aria-controls': 'aria-controls', 'aria-haspopup': 'aria-haspopup', 'aria-activedescendant': 'aria-activedescendant',
    'aria-owns': 'aria-owns', 'aria-multiselectable': 'accessibilityState with selected count',
  },
};

const COMPONENT_ROLE_MAP = {
  'textarea': {
    swift: 'native TextEditor or a UITextView wrapper with .accessibilityLabel; expose busy as an accessibility value or an announcement, never a fixed "Loading" label; a label is required',
    kotlin: 'native BasicTextField with a labelled container and stateDescription for busy (not a fixed "Loading"); a label is required',
    flutter: 'TextField with maxLines greater than 1 and a labelled InputDecoration; the busy state uses Semantics(value: ...) rather than a fixed "Loading"; a label is required',
    'react-native': 'TextInput with multiline and accessibilityLabel, accessibilityState {{ busy }} for the busy state, and scrollEnabled for growth; a label is required',
  },
  'text-field': {
    swift: 'native TextField with .accessibilityLabel; mark the busy state with .accessibilityValue or an announcement rather than a fixed "Loading" label. A label is required: the platform field needs its own label or accessibilityLabel',
    kotlin: 'native TextField or BasicTextField with contentDescription or a labelled TextField; expose busy with stateDescription instead of a fixed "Loading". A label is required',
    flutter: 'native TextField with a labelled InputDecoration; the busy state uses Semantics(value: ...) rather than a fixed "Loading". A label is required',
    'react-native': 'native TextInput with accessibilityLabel and accessibilityState {{ busy }}; a label is required',
  },
  'tag-input': {
    swift: 'an editable TextField plus a wrapped row of chip views, each chip a text label with a remove Button labelled Remove <value>; suggestions as a Menu or a list under the field',
    kotlin: 'OutlinedTextField or a FlowRow of AssistChip (each with a trailing remove IconButton and contentDescription) around a BasicTextField; suggestions in an ExposedDropdownMenuBox',
    flutter: 'TextField with InputChip widgets (each onDeleted and deleteButtonTooltipMessage) in a Wrap; suggestions in a MenuAnchor or an Autocomplete',
    'react-native': 'TextInput plus a wrapped row of Pressable chip views, each with a Pressable remove button (accessibilityLabel Remove <value>); suggestions in a Modal or an overlay list',
  },
  'split-button': {
    swift: 'an action Button next to a Menu toggle button (.accessibilityLabel naming the options); group both with .accessibilityElement(children: .contain) and a container label',
    kotlin: 'a Row of the action Button and an IconButton that opens a DropdownMenu; the root Row carries Modifier.semantics(mergeDescendants = true) { contentDescription = ... }',
    flutter: 'a Row of ElevatedButton (or TextButton for secondary) and an IconButton opening a MenuAnchor or PopupMenuButton; wrap the Row in Semantics(container: true, label: ...)',
    'react-native': 'a View row holding a Pressable action and a Pressable toggle (accessibilityRole="button", accessibilityState {{ expanded }}) that opens a Modal or popover menu; the root View carries accessibilityLabel',
  },
  slider: {
    swift: 'Slider(value:in:step:) for one thumb, or Slider(value:in:) bound to a ClosedRange for the dual variant, each thumb with its own accessibilityLabel and accessibilityValue',
    kotlin: 'Slider with SliderState for one thumb; RangeSlider for data-range, each thumb with its own contentDescription and stateDescription',
    flutter: 'Slider for one thumb; RangeSlider for data-range, with Semantics(label: ..., value: ..., increasedValue: ..., decreasedValue: ...) on each thumb',
    'react-native': 'a community slider package such as @react-native-community/slider; data-range as two sliders or a custom dual-thumb control, each thumb labelled with accessibilityLabel and accessibilityValue',
  },
  select: {
    swift: 'Picker with .pickerStyle(.menu) for a single choice, and a List of rows with .isSelected for the open menu (UIKit: UIPickerView or a UIButton menu)',
    kotlin: 'ExposedDropdownMenuBox with ExposedDropdownMenuDefaults.TrailingIcon and DropdownMenuItem rows; for a multiple or size>1 list use a LazyColumn whose rows set Modifier.selectable(selected = ...)',
    flutter: 'DropdownMenu (or DropdownButtonFormField), with Semantics(selected: ..., label: ...) on each option; a multiple or size>1 list is a ListView of Semantics(selected: ...) rows',
    'react-native': 'a picker package, or a Pressable trigger that opens a Modal list whose rows set accessibilityRole="button" and accessibilityState={{ selected }}',
  },
  'segmented-control': {
    swift: 'Picker with .pickerStyle(.segmented) (UISegmentedControl, .selectedSegmentIndex)',
    kotlin: 'SingleChoiceSegmentedButtonRow with SegmentedButton',
    flutter: 'SegmentedButton with Semantics(label: ...)',
    'react-native': 'segmented control built from Pressable buttons with accessibilityRole="radio" and accessibilityState checked, or a segmented-control library component',
  },
};

function roleFor(platform, source, component) {
  const key = String(source || '').toLowerCase();
  return (COMPONENT_ROLE_MAP[component] && COMPONENT_ROLE_MAP[component][platform]) || (ROLE_MAP[platform] && ROLE_MAP[platform][key]) || ROLE_FALLBACK[platform];
}
function ariaFor(platform, attr) {
  return (ARIA_MAP[platform] && ARIA_MAP[platform][attr]) || `aria attribute ${attr} mapped to the platform accessibility state`;
}

function aliasMap(componentTokens) {
  const m = new Map();
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    const ext = o['$extensions'] && o['$extensions']['atlas'];
    if (ext && ext['cssVar'] && typeof o['$value'] === 'string') {
      const a = o['$value'].match(/^\{([^}]+)\}$/);
      if (a) m.set(ext['cssVar'], a[1]);
    }
    for (const v of Object.values(o)) walk(v);
  })(componentTokens);
  return m;
}

function tokenRef(cssVar, aliasOf, errors) {
  const sem = aliasOf.get(cssVar);
  if (!sem) { errors.push(`platforms-native: component token ${cssVar} has no semantic alias in _core/component-tokens.json.`); return { ref: cssVar, semantic: null }; }
  if (sem.startsWith('density.')) {
    const base = camel(sem);
    return { ref: cssVar, semantic: sem, token: { comfortable: base + 'Comfortable', compact: base + 'Compact', spacious: base + 'Spacious' } };
  }
  if (sem.startsWith('elevation.')) return { ref: cssVar, semantic: sem, resolvedIn: 'atlas-tokens.resolved.json' };
  return { ref: cssVar, semantic: sem, token: camel(sem) };
}

function compactProps(props) {
  const out = {};
  for (const [k, p] of Object.entries(props || {})) {
    const c = { attr: p.attr, type: p.type };
    if (p.values) c.values = p.values;
    if (p.default !== undefined) c.default = p.default;
    if (p.required) c.required = true;
    out[k] = c;
  }
  return out;
}
function compactStates(states) {
  const out = {};
  for (const [k, st] of Object.entries(states || {})) {
    const c = { selector: st.selector };
    if (st.when) c.when = st.when;
    if (st.requires) c.requires = st.requires;
    if (st.description) c.description = st.description;
    out[k] = c;
  }
  return out;
}
function compactSlots(slots) {
  const out = {};
  for (const [k, s] of Object.entries(slots || {})) {
    const c = { selector: s.selector, required: !!s.required };
    if (s.el) c.el = s.el;
    out[k] = c;
  }
  return out;
}

function nativeContract(platform, c, version, aliasOf, errors) {
  const roles = (Array.isArray(c.a11y && c.a11y.role) ? c.a11y.role : c.a11y && c.a11y.role ? [c.a11y.role] : []);
  const aria = {};
  for (const k of Object.keys(c.props || {})) if (k.startsWith('aria-')) aria[k] = ariaFor(platform.id, k);
  const variants = {};
  for (const [k, p] of Object.entries(c.props || {})) if (k.startsWith('data-') && p.type === 'enum') variants[k] = p.values;
  const a11y = c.a11y || {};
  return {
    $contract: 'atlas.native-component/1',
    platform: platform.id,
    name: c.name,
    atlas: version,
    status: c.status,
    root: { selector: c.root.selector, el: c.root.el, source: `_core/contracts/${c.name}.json` },
    role: roles.map((r) => ({ source: r, native: roleFor(platform.id, r, c.name) })),
    aria,
    variants,
    props: compactProps(c.props),
    states: compactStates(c.states),
    slots: compactSlots(c.slots),
    a11y: { role: a11y.role, name: a11y.name, requiredAttrs: a11y.requiredAttrs || [], ...(a11y.labelRequired ? { labelRequired: true } : {}), ...(a11y.recommendedAttrs?.length ? { recommendedAttrs: a11y.recommendedAttrs } : {}), keyboard: a11y.keyboard || [], wcag: a11y.wcag || [], minTarget: a11y.minTarget || '', notes: a11y.notes || [] },
    tokens: (c.tokens || []).map((ref) => tokenRef(ref, aliasOf, errors)),
  };
}

function nativeSchema(platform) {
  const obj = (props, required) => ({ type: 'object', ...(required ? { required } : {}), properties: props });
  const strArr = { type: 'array', items: { type: 'string' } };
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `https://atlas-designs.tabish-kumri.workers.dev/_external/platforms/${platform.dir}/contracts/schema.json`,
    title: `Atlas native component contract (${platform.id})`,
    description: `Compact native contract derived from _core/contracts/<name>.json for ${platform.name}. Generated by node _core/build/build.mjs (_core/build/platforms-native.mjs); do not edit by hand.`,
    type: 'object',
    required: ['$contract', 'platform', 'name', 'atlas', 'status', 'root', 'role', 'aria', 'variants', 'props', 'states', 'slots', 'a11y', 'tokens'],
    additionalProperties: false,
    properties: {
      $contract: { const: 'atlas.native-component/1' },
      platform: { const: platform.id },
      name: { type: 'string', pattern: '^[a-z][a-z0-9-]*$' },
      atlas: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
      status: { enum: ['stable', 'beta', 'deprecated'] },
      root: obj({ selector: { type: 'string' }, el: strArr, source: { type: 'string' } }, ['selector', 'el', 'source']),
      role: { type: 'array', items: obj({ source: { type: 'string' }, native: { type: 'string' } }, ['source', 'native']) },
      aria: { type: 'object', additionalProperties: { type: 'string' } },
      variants: { type: 'object', additionalProperties: strArr },
      props: { type: 'object', additionalProperties: obj({ attr: { type: 'string' }, type: { enum: ['enum', 'boolean', 'string', 'number'] }, values: strArr, default: { type: ['string', 'number', 'boolean'] }, required: { type: 'boolean' } }, ['attr', 'type']) },
      states: { type: 'object', additionalProperties: obj({ selector: { type: 'string' }, when: { type: 'object' }, requires: { type: 'object' }, description: { type: 'string' } }, ['selector']) },
      slots: { type: 'object', additionalProperties: obj({ selector: { type: 'string' }, required: { type: 'boolean' }, el: strArr }, ['selector', 'required']) },
      a11y: obj({ role: { type: ['string', 'array'] }, name: { type: 'object' }, requiredAttrs: strArr, labelRequired: { type: 'boolean' }, recommendedAttrs: strArr, keyboard: { type: 'array', items: { type: 'object' } }, wcag: strArr, minTarget: { type: 'string' }, notes: strArr }, ['role', 'keyboard', 'wcag']),
      tokens: { type: 'array', items: obj({ ref: { type: 'string' }, semantic: { type: 'string' }, token: { oneOf: [{ type: 'string' }, obj({ comfortable: { type: 'string' }, compact: { type: 'string' }, spacious: { type: 'string' } }, ['comfortable', 'compact', 'spacious'])] }, resolvedIn: { type: 'string' } }, ['ref', 'semantic']) },
    },
  };
}

const header = (v, short, name, tokenFile) => `// Atlas Design ${v} starter primitive: ${name} (${short}). Generated by node _core/build/build.mjs (_core/build/platforms-native.mjs); do not edit by hand.\n// Uses only token names exported in ${tokenFile}.\n`;

const swiftButton = `import SwiftUI
import UIKit

public enum AtlasButtonVariant { case primary, secondary, ghost, danger }
public enum AtlasButtonSize { case sm, md, lg }

public struct AtlasButton: View {
    private let title: String
    private let variant: AtlasButtonVariant
    private let size: AtlasButtonSize
    private let loading: Bool
    private let action: () -> Void

    public init(_ title: String, variant: AtlasButtonVariant = .primary, size: AtlasButtonSize = .md, loading: Bool = false, action: @escaping () -> Void) {
        self.title = title
        self.variant = variant
        self.size = size
        self.loading = loading
        self.action = action
    }

    private var fill: Color {
        switch variant {
        case .primary: return Color(uiColor: .atlasColorActionPrimaryBg)
        case .secondary: return Color(uiColor: .atlasColorActionSecondaryBg)
        case .ghost: return .clear
        case .danger: return Color(uiColor: .atlasColorActionDangerBg)
        }
    }
    private var ink: Color {
        switch variant {
        case .primary: return Color(uiColor: .atlasColorActionPrimaryText)
        case .secondary: return Color(uiColor: .atlasColorActionSecondaryText)
        case .ghost: return Color(uiColor: .atlasColorActionGhostText)
        case .danger: return Color(uiColor: .atlasColorActionDangerText)
        }
    }
    private var height: CGFloat {
        switch size {
        case .sm: return AtlasSize.sizeControlSm
        case .md: return AtlasSize.sizeControlMd
        case .lg: return AtlasSize.sizeControlLg
        }
    }
    private var shape: RoundedRectangle { RoundedRectangle(cornerRadius: AtlasRadius.radiusMd) }

    public var body: some View {
        Button(action: action) {
            Text(loading ? "Loading" : title)
                .font(.custom(AtlasFontFamily.fontFamilySans, size: AtlasFontSize.fontSize14))
                .foregroundStyle(ink)
                .padding(.horizontal, AtlasSpace.spacePx12)
                .frame(minHeight: height)
                .background(fill, in: shape)
                .overlay(shape.stroke(variant == .secondary ? Color(uiColor: .atlasColorActionSecondaryBorder) : Color.clear, lineWidth: AtlasBorderWidth.borderWidthThin))
        }
        .disabled(loading)
        .accessibilityAddTraits(.isButton)
        .accessibilityValue(loading ? "Loading" : "")
    }
}
`;

const swiftTextField = `import SwiftUI
import UIKit

public struct AtlasTextField: View {
    private let label: String
    @Binding private var text: String
    private let placeholder: String
    private let error: String?
    private let disabled: Bool

    public init(_ label: String, text: Binding<String>, placeholder: String = "", error: String? = nil, disabled: Bool = false) {
        self.label = label
        self._text = text
        self.placeholder = placeholder
        self.error = error
        self.disabled = disabled
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: AtlasSpace.spacePx4) {
            Text(label)
                .font(.custom(AtlasFontFamily.fontFamilySans, size: AtlasFontSize.fontSize14))
                .foregroundStyle(Color(uiColor: .atlasColorTextPrimary))
            TextField(placeholder, text: $text)
                .font(.custom(AtlasFontFamily.fontFamilySans, size: AtlasFontSize.fontSize16))
                .foregroundStyle(Color(uiColor: .atlasColorTextPrimary))
                .padding(.horizontal, AtlasSpace.spacePx12)
                .frame(minHeight: AtlasSize.sizeControlMd)
                .background(Color(uiColor: .atlasColorBgSurface), in: RoundedRectangle(cornerRadius: AtlasRadius.radiusMd))
                .overlay(RoundedRectangle(cornerRadius: AtlasRadius.radiusMd).stroke(error == nil ? Color(uiColor: .atlasColorBorderInput) : Color(uiColor: .atlasColorBorderDanger), lineWidth: AtlasBorderWidth.borderWidthThin))
                .disabled(disabled)
                .accessibilityLabel(label)
                .accessibilityValue(error ?? "")
            if let error {
                Text(error)
                    .font(.custom(AtlasFontFamily.fontFamilySans, size: AtlasFontSize.fontSize12))
                    .foregroundStyle(Color(uiColor: .atlasColorStatusDangerText))
            }
        }
    }
}
`;

const swiftCard = `import SwiftUI
import UIKit

public struct AtlasCard<Content: View>: View {
    private let content: Content

    public init(@ViewBuilder content: () -> Content) { self.content = content() }

    public var body: some View {
        VStack(alignment: .leading, spacing: AtlasSpace.spacePx8) { content }
            .padding(AtlasSpace.spacePx16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color(uiColor: .atlasColorBgSurface), in: RoundedRectangle(cornerRadius: AtlasRadius.radiusLg))
            .overlay(RoundedRectangle(cornerRadius: AtlasRadius.radiusLg).stroke(Color(uiColor: .atlasColorBorderSubtle), lineWidth: AtlasBorderWidth.borderWidthThin))
    }
}
`;

const swiftAlert = `import SwiftUI
import UIKit

public enum AtlasAlertTone { case info, success, warning, danger }

public struct AtlasAlert: View {
    private let title: String
    private let message: String?
    private let tone: AtlasAlertTone

    public init(_ title: String, message: String? = nil, tone: AtlasAlertTone = .info) {
        self.title = title
        self.message = message
        self.tone = tone
    }

    private var palette: (Color, Color, Color) {
        switch tone {
        case .info: return (Color(uiColor: .atlasColorStatusInfoBg), Color(uiColor: .atlasColorStatusInfoBorder), Color(uiColor: .atlasColorStatusInfoText))
        case .success: return (Color(uiColor: .atlasColorStatusSuccessBg), Color(uiColor: .atlasColorStatusSuccessBorder), Color(uiColor: .atlasColorStatusSuccessText))
        case .warning: return (Color(uiColor: .atlasColorStatusWarningBg), Color(uiColor: .atlasColorStatusWarningBorder), Color(uiColor: .atlasColorStatusWarningText))
        case .danger: return (Color(uiColor: .atlasColorStatusDangerBg), Color(uiColor: .atlasColorStatusDangerBorder), Color(uiColor: .atlasColorStatusDangerText))
        }
    }

    public var body: some View {
        let c = palette
        VStack(alignment: .leading, spacing: AtlasSpace.spacePx4) {
            Text(title)
                .font(.custom(AtlasFontFamily.fontFamilySans, size: AtlasFontSize.fontSize14))
                .foregroundStyle(c.2)
            if let message {
                Text(message)
                    .font(.custom(AtlasFontFamily.fontFamilySans, size: AtlasFontSize.fontSize14))
                    .foregroundStyle(c.2)
            }
        }
        .padding(AtlasSpace.spacePx12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(c.0, in: RoundedRectangle(cornerRadius: AtlasRadius.radiusMd))
        .overlay(RoundedRectangle(cornerRadius: AtlasRadius.radiusMd).stroke(c.1, lineWidth: AtlasBorderWidth.borderWidthThin))
        .accessibilityElement(children: .combine)
        .accessibilityLabel(title)
    }
}
`;

const swiftBadge = `import SwiftUI
import UIKit

public struct AtlasBadge: View {
    private let text: String

    public init(_ text: String) { self.text = text }

    public var body: some View {
        Text(text)
            .font(.custom(AtlasFontFamily.fontFamilySans, size: AtlasFontSize.fontSize12))
            .foregroundStyle(Color(uiColor: .atlasColorActionSecondaryText))
            .padding(.horizontal, AtlasSpace.spacePx8)
            .padding(.vertical, AtlasSpace.spacePx2)
            .background(Color(uiColor: .atlasColorActionSecondaryBg), in: Capsule())
            .overlay(Capsule().stroke(Color(uiColor: .atlasColorActionSecondaryBorder), lineWidth: AtlasBorderWidth.borderWidthThin))
    }
}
`;

const swiftSwitch = `import SwiftUI
import UIKit

public struct AtlasSwitch: View {
    private let label: String
    @Binding private var isOn: Bool

    public init(_ label: String, isOn: Binding<Bool>) {
        self.label = label
        self._isOn = isOn
    }

    public var body: some View {
        Toggle(isOn: $isOn) {
            Text(label)
                .font(.custom(AtlasFontFamily.fontFamilySans, size: AtlasFontSize.fontSize14))
                .foregroundStyle(Color(uiColor: .atlasColorTextPrimary))
        }
        .tint(Color(uiColor: .atlasColorActionPrimaryBg))
        .accessibilityLabel(label)
    }
}
`;

const kotlinButton = `package design.atlas.primitives

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import design.atlas.tokens.*

enum class AtlasButtonVariant { Primary, Secondary, Ghost, Danger }
enum class AtlasButtonSize { Sm, Md, Lg }

@Composable
fun AtlasButton(
    title: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: AtlasButtonVariant = AtlasButtonVariant.Primary,
    size: AtlasButtonSize = AtlasButtonSize.Md,
    loading: Boolean = false,
) {
    val dark = isSystemInDarkTheme()
    val fill = when (variant) {
        AtlasButtonVariant.Primary -> if (dark) AtlasColors.Dark.colorActionPrimaryBg else AtlasColors.Light.colorActionPrimaryBg
        AtlasButtonVariant.Secondary -> if (dark) AtlasColors.Dark.colorActionSecondaryBg else AtlasColors.Light.colorActionSecondaryBg
        AtlasButtonVariant.Ghost -> if (dark) AtlasColors.Dark.colorBgCanvas else AtlasColors.Light.colorBgCanvas
        AtlasButtonVariant.Danger -> if (dark) AtlasColors.Dark.colorActionDangerBg else AtlasColors.Light.colorActionDangerBg
    }
    val ink = when (variant) {
        AtlasButtonVariant.Primary -> if (dark) AtlasColors.Dark.colorActionPrimaryText else AtlasColors.Light.colorActionPrimaryText
        AtlasButtonVariant.Secondary -> if (dark) AtlasColors.Dark.colorActionSecondaryText else AtlasColors.Light.colorActionSecondaryText
        AtlasButtonVariant.Ghost -> if (dark) AtlasColors.Dark.colorActionGhostText else AtlasColors.Light.colorActionGhostText
        AtlasButtonVariant.Danger -> if (dark) AtlasColors.Dark.colorActionDangerText else AtlasColors.Light.colorActionDangerText
    }
    val height = when (size) {
        AtlasButtonSize.Sm -> AtlasSize.sizeControlSm
        AtlasButtonSize.Md -> AtlasSize.sizeControlMd
        AtlasButtonSize.Lg -> AtlasSize.sizeControlLg
    }
    Button(
        onClick = onClick,
        modifier = modifier.height(height).semantics { role = Role.Button },
        enabled = !loading,
        shape = RoundedCornerShape(AtlasRadius.radiusMd),
        border = if (variant == AtlasButtonVariant.Secondary) BorderStroke(AtlasBorderWidth.borderWidthThin, if (dark) AtlasColors.Dark.colorActionSecondaryBorder else AtlasColors.Light.colorActionSecondaryBorder) else null,
        colors = ButtonDefaults.buttonColors(containerColor = fill, contentColor = ink),
        contentPadding = PaddingValues(horizontal = AtlasSpace.spacePx12),
    ) {
        Text(text = if (loading) "Loading" else title, style = TextStyle(fontSize = AtlasFontSize.fontSize14))
    }
}
`;

const kotlinTextField = `package design.atlas.primitives

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import design.atlas.tokens.*

@Composable
fun AtlasTextField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    placeholder: String = "",
    error: String? = null,
    enabled: Boolean = true,
) {
    val dark = isSystemInDarkTheme()
    val ink = if (dark) AtlasColors.Dark.colorTextPrimary else AtlasColors.Light.colorTextPrimary
    val hint = if (dark) AtlasColors.Dark.colorTextTertiary else AtlasColors.Light.colorTextTertiary
    val surface = if (dark) AtlasColors.Dark.colorBgSurface else AtlasColors.Light.colorBgSurface
    val border = if (error != null) {
        if (dark) AtlasColors.Dark.colorBorderDanger else AtlasColors.Light.colorBorderDanger
    } else {
        if (dark) AtlasColors.Dark.colorBorderInput else AtlasColors.Light.colorBorderInput
    }
    Column(modifier = modifier) {
        Text(text = label, style = TextStyle(fontSize = AtlasFontSize.fontSize14, color = ink))
        Spacer(modifier = Modifier.height(AtlasSpace.spacePx4))
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            enabled = enabled,
            singleLine = true,
            textStyle = TextStyle(fontSize = AtlasFontSize.fontSize16, color = ink),
            modifier = Modifier
                .fillMaxWidth()
                .height(AtlasSize.sizeControlMd)
                .border(AtlasBorderWidth.borderWidthThin, border, RoundedCornerShape(AtlasRadius.radiusMd))
                .background(surface, RoundedCornerShape(AtlasRadius.radiusMd))
                .padding(horizontal = AtlasSpace.spacePx12)
                .semantics { contentDescription = label; if (error != null) error(error) },
            decorationBox = { innerTextField ->
                Box(contentAlignment = Alignment.CenterStart) {
                    if (value.isEmpty()) Text(text = placeholder, style = TextStyle(fontSize = AtlasFontSize.fontSize16, color = hint))
                    innerTextField()
                }
            },
        )
        if (error != null) {
            Text(text = error, style = TextStyle(fontSize = AtlasFontSize.fontSize12, color = if (dark) AtlasColors.Dark.colorStatusDangerText else AtlasColors.Light.colorStatusDangerText))
        }
    }
}
`;

const kotlinCard = `package design.atlas.primitives

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import design.atlas.tokens.*

@Composable
fun AtlasCard(
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    val dark = isSystemInDarkTheme()
    val surface = if (dark) AtlasColors.Dark.colorBgSurface else AtlasColors.Light.colorBgSurface
    val edge = if (dark) AtlasColors.Dark.colorBorderSubtle else AtlasColors.Light.colorBorderSubtle
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(surface, RoundedCornerShape(AtlasRadius.radiusLg))
            .border(AtlasBorderWidth.borderWidthThin, edge, RoundedCornerShape(AtlasRadius.radiusLg))
            .padding(AtlasSpace.spacePx16),
        verticalArrangement = Arrangement.spacedBy(AtlasSpace.spacePx8),
        content = content,
    )
}
`;

const kotlinAlert = `package design.atlas.primitives

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import design.atlas.tokens.*

enum class AtlasAlertTone { Info, Success, Warning, Danger }

@Composable
fun AtlasAlert(
    title: String,
    modifier: Modifier = Modifier,
    message: String? = null,
    tone: AtlasAlertTone = AtlasAlertTone.Info,
) {
    val dark = isSystemInDarkTheme()
    val bg = when (tone) {
        AtlasAlertTone.Info -> if (dark) AtlasColors.Dark.colorStatusInfoBg else AtlasColors.Light.colorStatusInfoBg
        AtlasAlertTone.Success -> if (dark) AtlasColors.Dark.colorStatusSuccessBg else AtlasColors.Light.colorStatusSuccessBg
        AtlasAlertTone.Warning -> if (dark) AtlasColors.Dark.colorStatusWarningBg else AtlasColors.Light.colorStatusWarningBg
        AtlasAlertTone.Danger -> if (dark) AtlasColors.Dark.colorStatusDangerBg else AtlasColors.Light.colorStatusDangerBg
    }
    val edge = when (tone) {
        AtlasAlertTone.Info -> if (dark) AtlasColors.Dark.colorStatusInfoBorder else AtlasColors.Light.colorStatusInfoBorder
        AtlasAlertTone.Success -> if (dark) AtlasColors.Dark.colorStatusSuccessBorder else AtlasColors.Light.colorStatusSuccessBorder
        AtlasAlertTone.Warning -> if (dark) AtlasColors.Dark.colorStatusWarningBorder else AtlasColors.Light.colorStatusWarningBorder
        AtlasAlertTone.Danger -> if (dark) AtlasColors.Dark.colorStatusDangerBorder else AtlasColors.Light.colorStatusDangerBorder
    }
    val ink = when (tone) {
        AtlasAlertTone.Info -> if (dark) AtlasColors.Dark.colorStatusInfoText else AtlasColors.Light.colorStatusInfoText
        AtlasAlertTone.Success -> if (dark) AtlasColors.Dark.colorStatusSuccessText else AtlasColors.Light.colorStatusSuccessText
        AtlasAlertTone.Warning -> if (dark) AtlasColors.Dark.colorStatusWarningText else AtlasColors.Light.colorStatusWarningText
        AtlasAlertTone.Danger -> if (dark) AtlasColors.Dark.colorStatusDangerText else AtlasColors.Light.colorStatusDangerText
    }
    val shape = RoundedCornerShape(AtlasRadius.radiusMd)
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(bg, shape)
            .border(AtlasBorderWidth.borderWidthThin, edge, shape)
            .padding(AtlasSpace.spacePx12)
            .semantics { liveRegion = if (tone == AtlasAlertTone.Danger) LiveRegionMode.Assertive else LiveRegionMode.Polite },
    ) {
        Text(text = title, style = TextStyle(fontSize = AtlasFontSize.fontSize14, color = ink))
        if (message != null) Text(text = message, style = TextStyle(fontSize = AtlasFontSize.fontSize14, color = ink))
    }
}
`;

const kotlinBadge = `package design.atlas.primitives

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import design.atlas.tokens.*

@Composable
fun AtlasBadge(text: String, modifier: Modifier = Modifier) {
    val dark = isSystemInDarkTheme()
    val bg = if (dark) AtlasColors.Dark.colorActionSecondaryBg else AtlasColors.Light.colorActionSecondaryBg
    val edge = if (dark) AtlasColors.Dark.colorActionSecondaryBorder else AtlasColors.Light.colorActionSecondaryBorder
    val ink = if (dark) AtlasColors.Dark.colorActionSecondaryText else AtlasColors.Light.colorActionSecondaryText
    val shape = RoundedCornerShape(AtlasRadius.radiusFull)
    Text(
        text = text,
        modifier = modifier
            .background(bg, shape)
            .border(AtlasBorderWidth.borderWidthThin, edge, shape)
            .padding(horizontal = AtlasSpace.spacePx8, vertical = AtlasSpace.spacePx2),
        style = TextStyle(fontSize = AtlasFontSize.fontSize12, color = ink),
    )
}
`;

const kotlinSwitch = `package design.atlas.primitives

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import design.atlas.tokens.*

@Composable
fun AtlasSwitch(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    val dark = isSystemInDarkTheme()
    val ink = if (dark) AtlasColors.Dark.colorTextPrimary else AtlasColors.Light.colorTextPrimary
    val on = if (dark) AtlasColors.Dark.colorActionPrimaryBg else AtlasColors.Light.colorActionPrimaryBg
    val off = if (dark) AtlasColors.Dark.colorBorderStrong else AtlasColors.Light.colorBorderStrong
    Row(modifier = modifier.semantics { role = Role.Switch }, verticalAlignment = Alignment.CenterVertically) {
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            enabled = enabled,
            colors = SwitchDefaults.colors(checkedThumbColor = on, checkedTrackColor = on, uncheckedThumbColor = off, uncheckedTrackColor = off),
        )
        Spacer(modifier = Modifier.width(AtlasSpace.spacePx8))
        Text(text = label, style = TextStyle(fontSize = AtlasFontSize.fontSize14, color = ink))
    }
}
`;

const dartButton = `import 'package:flutter/material.dart';
import '../atlas_tokens.dart';

enum AtlasButtonVariant { primary, secondary, ghost, danger }
enum AtlasButtonSize { sm, md, lg }

class AtlasButton extends StatelessWidget {
  const AtlasButton({super.key, required this.title, required this.onPressed, this.variant = AtlasButtonVariant.primary, this.size = AtlasButtonSize.md, this.loading = false});
  final String title;
  final VoidCallback? onPressed;
  final AtlasButtonVariant variant;
  final AtlasButtonSize size;
  final bool loading;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final fill = switch (variant) {
      AtlasButtonVariant.primary => dark ? AtlasColorsDark.colorActionPrimaryBg : AtlasColorsLight.colorActionPrimaryBg,
      AtlasButtonVariant.secondary => dark ? AtlasColorsDark.colorActionSecondaryBg : AtlasColorsLight.colorActionSecondaryBg,
      AtlasButtonVariant.ghost => Colors.transparent,
      AtlasButtonVariant.danger => dark ? AtlasColorsDark.colorActionDangerBg : AtlasColorsLight.colorActionDangerBg,
    };
    final ink = switch (variant) {
      AtlasButtonVariant.primary => dark ? AtlasColorsDark.colorActionPrimaryText : AtlasColorsLight.colorActionPrimaryText,
      AtlasButtonVariant.secondary => dark ? AtlasColorsDark.colorActionSecondaryText : AtlasColorsLight.colorActionSecondaryText,
      AtlasButtonVariant.ghost => dark ? AtlasColorsDark.colorActionGhostText : AtlasColorsLight.colorActionGhostText,
      AtlasButtonVariant.danger => dark ? AtlasColorsDark.colorActionDangerText : AtlasColorsLight.colorActionDangerText,
    };
    final height = switch (size) {
      AtlasButtonSize.sm => AtlasSize.sizeControlSm,
      AtlasButtonSize.md => AtlasSize.sizeControlMd,
      AtlasButtonSize.lg => AtlasSize.sizeControlLg,
    };
    final radius = BorderRadius.circular(AtlasRadius.radiusMd);
    return Semantics(
      button: true,
      enabled: !loading && onPressed != null,
      label: title,
      child: Material(
        color: fill,
        borderRadius: radius,
        child: InkWell(
          onTap: loading ? null : onPressed,
          borderRadius: radius,
          child: Container(
            height: height,
            padding: EdgeInsets.symmetric(horizontal: AtlasSpace.spacePx12),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              borderRadius: radius,
              border: variant == AtlasButtonVariant.secondary
                  ? Border.all(color: dark ? AtlasColorsDark.colorActionSecondaryBorder : AtlasColorsLight.colorActionSecondaryBorder, width: AtlasBorderWidth.borderWidthThin)
                  : null,
            ),
            child: Text(loading ? 'Loading' : title, style: TextStyle(fontFamily: AtlasFontFamily.fontFamilySans, fontSize: AtlasFontSize.fontSize14, color: ink)),
          ),
        ),
      ),
    );
  }
}
`;

const dartTextField = `import 'package:flutter/material.dart';
import '../atlas_tokens.dart';

class AtlasTextField extends StatelessWidget {
  const AtlasTextField({super.key, required this.label, required this.controller, this.placeholder = '', this.error, this.enabled = true});
  final String label;
  final TextEditingController controller;
  final String placeholder;
  final String? error;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final ink = dark ? AtlasColorsDark.colorTextPrimary : AtlasColorsLight.colorTextPrimary;
    final hint = dark ? AtlasColorsDark.colorTextTertiary : AtlasColorsLight.colorTextTertiary;
    final surface = dark ? AtlasColorsDark.colorBgSurface : AtlasColorsLight.colorBgSurface;
    final edge = error == null
        ? (dark ? AtlasColorsDark.colorBorderInput : AtlasColorsLight.colorBorderInput)
        : (dark ? AtlasColorsDark.colorBorderDanger : AtlasColorsLight.colorBorderDanger);
    final focus = dark ? AtlasColorsDark.colorBorderFocus : AtlasColorsLight.colorBorderFocus;
    final radius = BorderRadius.circular(AtlasRadius.radiusMd);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(fontFamily: AtlasFontFamily.fontFamilySans, fontSize: AtlasFontSize.fontSize14, color: ink)),
        SizedBox(height: AtlasSpace.spacePx4),
        TextField(
          enabled: enabled,
          controller: controller,
          style: TextStyle(fontFamily: AtlasFontFamily.fontFamilySans, fontSize: AtlasFontSize.fontSize16, color: ink),
          decoration: InputDecoration(
            hintText: placeholder,
            hintStyle: TextStyle(color: hint),
            filled: true,
            fillColor: surface,
            contentPadding: EdgeInsets.symmetric(horizontal: AtlasSpace.spacePx12),
            enabledBorder: OutlineInputBorder(borderRadius: radius, borderSide: BorderSide(color: edge, width: AtlasBorderWidth.borderWidthThin)),
            focusedBorder: OutlineInputBorder(borderRadius: radius, borderSide: BorderSide(color: focus, width: AtlasBorderWidth.borderWidthThin)),
            disabledBorder: OutlineInputBorder(borderRadius: radius, borderSide: BorderSide(color: edge, width: AtlasBorderWidth.borderWidthThin)),
            errorText: error,
            errorStyle: TextStyle(fontSize: AtlasFontSize.fontSize12, color: dark ? AtlasColorsDark.colorStatusDangerText : AtlasColorsLight.colorStatusDangerText),
          ),
        ),
      ],
    );
  }
}
`;

const dartCard = `import 'package:flutter/material.dart';
import '../atlas_tokens.dart';

class AtlasCard extends StatelessWidget {
  const AtlasCard({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final surface = dark ? AtlasColorsDark.colorBgSurface : AtlasColorsLight.colorBgSurface;
    final edge = dark ? AtlasColorsDark.colorBorderSubtle : AtlasColorsLight.colorBorderSubtle;
    return Container(
      width: double.infinity,
      padding: EdgeInsets.all(AtlasSpace.spacePx16),
      decoration: BoxDecoration(
        color: surface,
        borderRadius: BorderRadius.circular(AtlasRadius.radiusLg),
        border: Border.all(color: edge, width: AtlasBorderWidth.borderWidthThin),
      ),
      child: child,
    );
  }
}
`;

const dartAlert = `import 'package:flutter/material.dart';
import '../atlas_tokens.dart';

enum AtlasAlertTone { info, success, warning, danger }

class AtlasAlert extends StatelessWidget {
  const AtlasAlert({super.key, required this.title, this.message, this.tone = AtlasAlertTone.info});
  final String title;
  final String? message;
  final AtlasAlertTone tone;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final bg = switch (tone) {
      AtlasAlertTone.info => dark ? AtlasColorsDark.colorStatusInfoBg : AtlasColorsLight.colorStatusInfoBg,
      AtlasAlertTone.success => dark ? AtlasColorsDark.colorStatusSuccessBg : AtlasColorsLight.colorStatusSuccessBg,
      AtlasAlertTone.warning => dark ? AtlasColorsDark.colorStatusWarningBg : AtlasColorsLight.colorStatusWarningBg,
      AtlasAlertTone.danger => dark ? AtlasColorsDark.colorStatusDangerBg : AtlasColorsLight.colorStatusDangerBg,
    };
    final edge = switch (tone) {
      AtlasAlertTone.info => dark ? AtlasColorsDark.colorStatusInfoBorder : AtlasColorsLight.colorStatusInfoBorder,
      AtlasAlertTone.success => dark ? AtlasColorsDark.colorStatusSuccessBorder : AtlasColorsLight.colorStatusSuccessBorder,
      AtlasAlertTone.warning => dark ? AtlasColorsDark.colorStatusWarningBorder : AtlasColorsLight.colorStatusWarningBorder,
      AtlasAlertTone.danger => dark ? AtlasColorsDark.colorStatusDangerBorder : AtlasColorsLight.colorStatusDangerBorder,
    };
    final ink = switch (tone) {
      AtlasAlertTone.info => dark ? AtlasColorsDark.colorStatusInfoText : AtlasColorsLight.colorStatusInfoText,
      AtlasAlertTone.success => dark ? AtlasColorsDark.colorStatusSuccessText : AtlasColorsLight.colorStatusSuccessText,
      AtlasAlertTone.warning => dark ? AtlasColorsDark.colorStatusWarningText : AtlasColorsLight.colorStatusWarningText,
      AtlasAlertTone.danger => dark ? AtlasColorsDark.colorStatusDangerText : AtlasColorsLight.colorStatusDangerText,
    };
    final style = TextStyle(fontFamily: AtlasFontFamily.fontFamilySans, fontSize: AtlasFontSize.fontSize14, color: ink);
    return Semantics(
      liveRegion: true,
      label: title,
      child: Container(
        width: double.infinity,
        padding: EdgeInsets.all(AtlasSpace.spacePx12),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(AtlasRadius.radiusMd),
          border: Border.all(color: edge, width: AtlasBorderWidth.borderWidthThin),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: style),
          if (message != null) Text(message!, style: style),
        ]),
      ),
    );
  }
}
`;

const dartBadge = `import 'package:flutter/material.dart';
import '../atlas_tokens.dart';

class AtlasBadge extends StatelessWidget {
  const AtlasBadge({super.key, required this.text});
  final String text;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final bg = dark ? AtlasColorsDark.colorActionSecondaryBg : AtlasColorsLight.colorActionSecondaryBg;
    final edge = dark ? AtlasColorsDark.colorActionSecondaryBorder : AtlasColorsLight.colorActionSecondaryBorder;
    final ink = dark ? AtlasColorsDark.colorActionSecondaryText : AtlasColorsLight.colorActionSecondaryText;
    return Container(
      padding: EdgeInsets.symmetric(horizontal: AtlasSpace.spacePx8, vertical: AtlasSpace.spacePx2),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AtlasRadius.radiusFull),
        border: Border.all(color: edge, width: AtlasBorderWidth.borderWidthThin),
      ),
      child: Text(text, style: TextStyle(fontFamily: AtlasFontFamily.fontFamilySans, fontSize: AtlasFontSize.fontSize12, color: ink)),
    );
  }
}
`;

const dartSwitch = `import 'package:flutter/material.dart';
import '../atlas_tokens.dart';

class AtlasSwitch extends StatelessWidget {
  const AtlasSwitch({super.key, required this.label, required this.value, required this.onChanged});
  final String label;
  final bool value;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final ink = dark ? AtlasColorsDark.colorTextPrimary : AtlasColorsLight.colorTextPrimary;
    final on = dark ? AtlasColorsDark.colorActionPrimaryBg : AtlasColorsLight.colorActionPrimaryBg;
    final off = dark ? AtlasColorsDark.colorBorderStrong : AtlasColorsLight.colorBorderStrong;
    return Semantics(
      label: label,
      toggled: value,
      child: Row(children: [
        Switch(value: value, onChanged: onChanged, activeColor: on, inactiveThumbColor: off, inactiveTrackColor: off),
        SizedBox(width: AtlasSpace.spacePx8),
        Text(label, style: TextStyle(fontFamily: AtlasFontFamily.fontFamilySans, fontSize: AtlasFontSize.fontSize14, color: ink)),
      ]),
    );
  }
}
`;

const rnButton = `import React from 'react';
import { Pressable, StyleSheet, Text, useColorScheme } from 'react-native';
import { atlasBorderWidth, atlasColors, atlasDensity, atlasFontFamily, atlasFontSize, atlasRadius, atlasSize, atlasSpace } from '../atlas-tokens';

export type AtlasButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type AtlasButtonSize = 'sm' | 'md' | 'lg';

type Props = { title: string; onPress: () => void; variant?: AtlasButtonVariant; size?: AtlasButtonSize; loading?: boolean; disabled?: boolean };

export function AtlasButton({ title, onPress, variant = 'primary', size = 'md', loading = false, disabled = false }: Props) {
  const dark = useColorScheme() === 'dark';
  const c = atlasColors[dark ? 'dark' : 'light'];
  const palette = variant === 'primary' ? { bg: c.colorActionPrimaryBg, ink: c.colorActionPrimaryText, edge: c.colorActionPrimaryBg }
    : variant === 'secondary' ? { bg: c.colorActionSecondaryBg, ink: c.colorActionSecondaryText, edge: c.colorActionSecondaryBorder }
    : variant === 'ghost' ? { bg: 'transparent', ink: c.colorActionGhostText, edge: 'transparent' }
    : { bg: c.colorActionDangerBg, ink: c.colorActionDangerText, edge: c.colorActionDangerBg };
  const height = size === 'sm' ? atlasSize.sizeControlSm : size === 'lg' ? atlasSize.sizeControlLg : atlasSize.sizeControlMd;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[styles.button, { backgroundColor: palette.bg, borderColor: palette.edge, height, borderRadius: atlasRadius.radiusMd }]}
    >
      <Text style={[styles.label, { color: palette.ink }]}>{loading ? 'Loading' : title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: atlasSpace.spacePx12, borderWidth: atlasBorderWidth.borderWidthThin },
  label: { fontFamily: atlasFontFamily.fontFamilySans, fontSize: atlasFontSize.fontSize14 },
});
`;

const rnTextField = `import React from 'react';
import { StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { atlasBorderWidth, atlasColors, atlasDensity, atlasFontFamily, atlasFontSize, atlasRadius, atlasSize, atlasSpace } from '../atlas-tokens';

type Props = { label: string; value: string; onChangeText: (value: string) => void; placeholder?: string; error?: string | null; editable?: boolean };

export function AtlasTextField({ label, value, onChangeText, placeholder = '', error = null, editable = true }: Props) {
  const dark = useColorScheme() === 'dark';
  const c = atlasColors[dark ? 'dark' : 'light'];
  const edge = error ? c.colorBorderDanger : c.colorBorderInput;
  return (
    <View>
      <Text style={[styles.label, { color: c.colorTextPrimary }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.colorTextTertiary}
        editable={editable}
        style={[styles.input, { color: c.colorTextPrimary, backgroundColor: c.colorBgSurface, borderColor: edge, borderRadius: atlasRadius.radiusMd, minHeight: atlasSize.sizeControlMd }]}
      />
      {error ? <Text style={[styles.error, { color: c.colorStatusDangerText }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: atlasFontFamily.fontFamilySans, fontSize: atlasFontSize.fontSize14, marginBottom: atlasSpace.spacePx4 },
  input: { fontFamily: atlasFontFamily.fontFamilySans, fontSize: atlasFontSize.fontSize16, borderWidth: atlasBorderWidth.borderWidthThin, paddingHorizontal: atlasSpace.spacePx12 },
  error: { fontSize: atlasFontSize.fontSize12, marginTop: atlasSpace.spacePx4 },
});
`;

const rnCard = `import React, { type ReactNode } from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import { atlasBorderWidth, atlasColors, atlasRadius, atlasSpace } from '../atlas-tokens';

export function AtlasCard({ children }: { children: ReactNode }) {
  const dark = useColorScheme() === 'dark';
  const c = atlasColors[dark ? 'dark' : 'light'];
  return (
    <View style={[styles.card, { backgroundColor: c.colorBgSurface, borderColor: c.colorBorderSubtle, borderRadius: atlasRadius.radiusLg }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', padding: atlasSpace.spacePx16, gap: atlasSpace.spacePx8, borderWidth: atlasBorderWidth.borderWidthThin },
});
`;

const rnAlert = `import React from 'react';
import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { atlasBorderWidth, atlasColors, atlasFontFamily, atlasFontSize, atlasRadius, atlasSpace } from '../atlas-tokens';

export type AtlasAlertTone = 'info' | 'success' | 'warning' | 'danger';

export function AtlasAlert({ title, message, tone = 'info' }: { title: string; message?: string; tone?: AtlasAlertTone }) {
  const dark = useColorScheme() === 'dark';
  const c = atlasColors[dark ? 'dark' : 'light'];
  const bg = tone === 'success' ? c.colorStatusSuccessBg : tone === 'warning' ? c.colorStatusWarningBg : tone === 'danger' ? c.colorStatusDangerBg : c.colorStatusInfoBg;
  const edge = tone === 'success' ? c.colorStatusSuccessBorder : tone === 'warning' ? c.colorStatusWarningBorder : tone === 'danger' ? c.colorStatusDangerBorder : c.colorStatusInfoBorder;
  const ink = tone === 'success' ? c.colorStatusSuccessText : tone === 'warning' ? c.colorStatusWarningText : tone === 'danger' ? c.colorStatusDangerText : c.colorStatusInfoText;
  return (
    <View accessibilityLiveRegion={tone === 'danger' ? 'assertive' : 'polite'} style={[styles.alert, { backgroundColor: bg, borderColor: edge, borderRadius: atlasRadius.radiusMd }]}>
      <Text style={[styles.title, { color: ink }]}>{title}</Text>
      {message ? <Text style={[styles.title, { color: ink }]}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  alert: { width: '100%', padding: atlasSpace.spacePx12, borderWidth: atlasBorderWidth.borderWidthThin },
  title: { fontFamily: atlasFontFamily.fontFamilySans, fontSize: atlasFontSize.fontSize14 },
});
`;

const rnBadge = `import React from 'react';
import { StyleSheet, Text, useColorScheme } from 'react-native';
import { atlasBorderWidth, atlasColors, atlasFontFamily, atlasFontSize, atlasRadius, atlasSpace } from '../atlas-tokens';

export function AtlasBadge({ text }: { text: string }) {
  const dark = useColorScheme() === 'dark';
  const c = atlasColors[dark ? 'dark' : 'light'];
  return (
    <Text style={[styles.badge, { color: c.colorActionSecondaryText, backgroundColor: c.colorActionSecondaryBg, borderColor: c.colorActionSecondaryBorder, borderRadius: atlasRadius.radiusFull }]}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', overflow: 'hidden', paddingHorizontal: atlasSpace.spacePx8, paddingVertical: atlasSpace.spacePx2, borderWidth: atlasBorderWidth.borderWidthThin, fontFamily: atlasFontFamily.fontFamilySans, fontSize: atlasFontSize.fontSize12 },
});
`;

const rnSwitch = `import React from 'react';
import { StyleSheet, Switch, Text, View, useColorScheme } from 'react-native';
import { atlasColors, atlasFontFamily, atlasFontSize, atlasSpace } from '../atlas-tokens';

export function AtlasSwitch({ label, value, onValueChange, disabled = false }: { label: string; value: boolean; onValueChange: (next: boolean) => void; disabled?: boolean }) {
  const dark = useColorScheme() === 'dark';
  const c = atlasColors[dark ? 'dark' : 'light'];
  return (
    <View style={styles.row}>
      <Switch
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: value, disabled }}
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: c.colorBorderStrong, true: c.colorActionPrimaryBg }}
        thumbColor={c.colorBgSurface}
      />
      <Text style={[styles.label, { color: c.colorTextPrimary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: atlasSpace.spacePx8 },
  label: { fontFamily: atlasFontFamily.fontFamilySans, fontSize: atlasFontSize.fontSize14 },
});
`;

const PRIMITIVES = {
  swift: (v) => ({
    'AtlasButton.swift': header(v, 'SwiftUI', 'Button', 'AtlasTokens.swift') + swiftButton,
    'AtlasTextField.swift': header(v, 'SwiftUI', 'TextField', 'AtlasTokens.swift') + swiftTextField,
    'AtlasCard.swift': header(v, 'SwiftUI', 'Card', 'AtlasTokens.swift') + swiftCard,
    'AtlasAlert.swift': header(v, 'SwiftUI', 'Alert', 'AtlasTokens.swift') + swiftAlert,
    'AtlasBadge.swift': header(v, 'SwiftUI', 'Badge', 'AtlasTokens.swift') + swiftBadge,
    'AtlasSwitch.swift': header(v, 'SwiftUI', 'Switch', 'AtlasTokens.swift') + swiftSwitch,
  }),
  kotlin: (v) => ({
    'AtlasButton.kt': header(v, 'Jetpack Compose', 'Button', 'AtlasTokens.kt') + kotlinButton,
    'AtlasTextField.kt': header(v, 'Jetpack Compose', 'TextField', 'AtlasTokens.kt') + kotlinTextField,
    'AtlasCard.kt': header(v, 'Jetpack Compose', 'Card', 'AtlasTokens.kt') + kotlinCard,
    'AtlasAlert.kt': header(v, 'Jetpack Compose', 'Alert', 'AtlasTokens.kt') + kotlinAlert,
    'AtlasBadge.kt': header(v, 'Jetpack Compose', 'Badge', 'AtlasTokens.kt') + kotlinBadge,
    'AtlasSwitch.kt': header(v, 'Jetpack Compose', 'Switch', 'AtlasTokens.kt') + kotlinSwitch,
  }),
  flutter: (v) => ({
    'atlas_button.dart': header(v, 'Flutter', 'Button', 'atlas_tokens.dart') + dartButton,
    'atlas_text_field.dart': header(v, 'Flutter', 'TextField', 'atlas_tokens.dart') + dartTextField,
    'atlas_card.dart': header(v, 'Flutter', 'Card', 'atlas_tokens.dart') + dartCard,
    'atlas_alert.dart': header(v, 'Flutter', 'Alert', 'atlas_tokens.dart') + dartAlert,
    'atlas_badge.dart': header(v, 'Flutter', 'Badge', 'atlas_tokens.dart') + dartBadge,
    'atlas_switch.dart': header(v, 'Flutter', 'Switch', 'atlas_tokens.dart') + dartSwitch,
  }),
  'react-native': (v) => ({
    'AtlasButton.tsx': header(v, 'React Native', 'Button', 'atlas-tokens.ts') + rnButton,
    'AtlasTextField.tsx': header(v, 'React Native', 'TextField', 'atlas-tokens.ts') + rnTextField,
    'AtlasCard.tsx': header(v, 'React Native', 'Card', 'atlas-tokens.ts') + rnCard,
    'AtlasAlert.tsx': header(v, 'React Native', 'Alert', 'atlas-tokens.ts') + rnAlert,
    'AtlasBadge.tsx': header(v, 'React Native', 'Badge', 'atlas-tokens.ts') + rnBadge,
    'AtlasSwitch.tsx': header(v, 'React Native', 'Switch', 'atlas-tokens.ts') + rnSwitch,
  }),
};

const PLATFORM_NOTES = {
  swift: 'Import `AtlasTokens.swift` and the primitive files into your target. Read colours through the dynamic `UIColor` helpers (`.atlasColor...`) or `AtlasColors.Light` / `AtlasColors.Dark`; spacing, radius, type, density and motion come from the `Atlas*` enums. Map each contract\'s `role.native` and `aria` entries to SwiftUI accessibility traits and modifiers.',
  kotlin: 'Copy `AtlasTokens.kt` and the primitive files under `design.atlas.tokens` and `design.atlas.primitives`. Choose `AtlasColors.Light` or `AtlasColors.Dark` from `isSystemInDarkTheme()`. Map each contract\'s `role.native` and `aria` entries to Compose `Modifier.semantics` properties and Material roles.',
  flutter: 'Import `atlas_tokens.dart` and the primitive files. Choose `AtlasColorsLight` or `AtlasColorsDark` from `Theme.of(context).brightness`. Map each contract\'s `role.native` and `aria` entries to `Semantics` flags and Material widgets.',
  'react-native': 'Import `atlas-tokens.ts` and the primitive files. Choose `atlasColors.light` or `atlasColors.dark` from `useColorScheme()`. Map each contract\'s `role.native` and `aria` entries to `accessibilityRole`, `accessibilityState`, `accessibilityLabel` and the `aria-*` props.',
};

const TOKEN_REF_RE = /\b(?:atlasColor[A-Za-z0-9]*|color[A-Z][A-Za-z0-9]*|radius[A-Z0-9][A-Za-z0-9]*|space[A-Z0-9][A-Za-z0-9]*|density[A-Z][A-Za-z0-9]*|fontSize[A-Z0-9][A-Za-z0-9]*|leading[A-Z0-9][A-Za-z0-9]*|borderWidth[A-Z][A-Za-z0-9]*|motion[A-Z][A-Za-z0-9]*|easing[A-Z][A-Za-z0-9]*|fontFamily[A-Z][A-Za-z0-9]*|fontWeight[A-Z0-9][A-Za-z0-9]*)\b/g;
const hasIdent = (text, id) => new RegExp('\\b' + String(id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(text);
function balanced(where, text, errors) {
  let code = '';
  let state = 'code';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1];
    if (state === 'code') {
      if (ch === '/' && next === '/') { state = 'line'; i += 2; continue; }
      if (ch === '/' && next === '*') { state = 'block'; i += 2; continue; }
      if (ch === '"') { state = 'double'; i += 1; continue; }
      if (ch === "'") { state = 'single'; i += 1; continue; }
      if (ch === '`') { state = 'backtick'; i += 1; continue; }
      code += ch; i += 1; continue;
    }
    if (state === 'line') { if (ch === '\n') { state = 'code'; code += '\n'; } i += 1; continue; }
    if (state === 'block') { if (ch === '*' && next === '/') { state = 'code'; i += 2; } else i += 1; continue; }
    if (ch === '\\') { i += 2; continue; }
    if ((state === 'double' && ch === '"') || (state === 'single' && ch === "'") || (state === 'backtick' && ch === '`')) state = 'code';
    i += 1;
  }
  const stack = [];
  const want = { ')': '(', ']': '[', '}': '{' };
  for (const ch of code) {
    if ('([{'.includes(ch)) stack.push(ch);
    else if (')]}'.includes(ch)) {
      const open = stack.pop();
      if (open !== want[ch]) { errors.push(`platforms-native: ${where}: unbalanced ${ch} (found ${open || 'nothing'}).`); return; }
    }
  }
  if (stack.length) errors.push(`platforms-native: ${where}: ${stack.length} unclosed bracket(s).`);
}

function checkPrimitiveTokens(where, text, tokensText, errors) {
  const seen = new Set();
  for (const m of text.matchAll(TOKEN_REF_RE)) {
    const id = m[0];
    if (seen.has(id)) continue;
    seen.add(id);
    if (!hasIdent(tokensText, id)) errors.push(`platforms-native: ${where}: token ${id} does not exist in the platform token export.`);
  }
}

function verifyContract(p, c, tokensText, errors) {
  const where = `platforms-native: ${p.id} ${c.name}`;
  for (const k of ['$contract', 'platform', 'name', 'root', 'role', 'aria', 'variants', 'props', 'states', 'slots', 'a11y', 'tokens']) if (!(k in c)) errors.push(`${where}: missing ${k}.`);
  if (c.$contract !== 'atlas.native-component/1') errors.push(`${where}: wrong $contract.`);
  if (c.platform !== p.id) errors.push(`${where}: platform is ${c.platform}.`);
  if (!c.root || !c.root.selector || !Array.isArray(c.root.el) || !c.root.el.length) errors.push(`${where}: root is incomplete.`);
  if (!c.a11y || typeof c.a11y !== 'object' || !('role' in c.a11y)) errors.push(`${where}: a11y.role is missing.`);
  if (!Array.isArray(c.tokens) || !c.tokens.length) errors.push(`${where}: has no tokens.`);
  for (const t of c.tokens || []) {
    if (!t.semantic) { errors.push(`${where}: token ${t.ref} has no semantic alias.`); continue; }
    if (typeof t.token === 'string') {
      if (!hasIdent(tokensText, t.token)) errors.push(`${where}: token ${t.token} is not in the platform token export.`);
    } else if (t.token && typeof t.token === 'object') {
      for (const mode of ['comfortable', 'compact', 'spacious']) if (!t.token[mode] || !hasIdent(tokensText, t.token[mode])) errors.push(`${where}: density token ${t.ref} is missing ${mode} in the token export.`);
    } else if (!t.resolvedIn) errors.push(`${where}: token ${t.ref} has no native identifier.`);
  }
}

export function buildNativePlatforms({ version, contracts, componentTokens, manifest, tokenFiles }) {
  const errors = [];
  const warnings = [];
  const files = {};
  const fail = (m) => errors.push(m);
  const aliasOf = aliasMap(componentTokens);
  const components = Object.values(contracts || {});
  const names = components.map((c) => c.name);
  if (!components.length) fail('platforms-native: no component contracts were generated.');
  const tokenText = {};
  for (const p of PLATFORMS) {
    tokenText[p.id] = (tokenFiles && tokenFiles[p.id]) || '';
    if (!tokenText[p.id].trim()) fail(`platforms-native: token export for ${p.id} (${p.tokenFile}) is missing.`);
  }

  const perPlatform = [];
  for (const p of PLATFORMS) {
    const ccDir = `_external/platforms/${p.dir}/contracts`;
    const primDir = `_external/platforms/${p.dir}/primitives`;
    const compactList = [];
    for (const c of components) {
      const compact = nativeContract(p, c, version, aliasOf, errors);
      verifyContract(p, compact, tokenText[p.id], errors);
      const text = JSON.stringify(compact, null, 1) + '\n';
      try {
        const back = JSON.parse(text);
        if (back.name !== c.name || back.platform !== p.id || back.$contract !== 'atlas.native-component/1') fail(`platforms-native: ${p.id} ${c.name}: contract does not parse back to its fields.`);
      } catch (e) { fail(`platforms-native: ${p.id} ${c.name}: contract JSON does not parse: ${e.message}`); }
      files[`${ccDir}/${c.name}.json`] = text;
      compactList.push({ name: c.name, root: compact.root.selector, role: compact.role.map((r) => r.source).join(' | '), file: `${ccDir}/${c.name}.json` });
    }

    const schemaText = JSON.stringify(nativeSchema(p), null, 1) + '\n';
    try { JSON.parse(schemaText); } catch (e) { fail(`platforms-native: ${p.id} schema does not parse: ${e.message}`); }
    files[`${ccDir}/schema.json`] = schemaText;

    const primMap = PRIMITIVES[p.id](version);
    const primFiles = Object.keys(primMap).sort();
    if (primFiles.length !== PRIMITIVE_NAMES.length) fail(`platforms-native: ${p.id} has ${primFiles.length} primitives, expected ${PRIMITIVE_NAMES.length}.`);
    for (const f of primFiles) {
      const where = `${primDir}/${f}`;
      files[where] = primMap[f];
      balanced(where, primMap[f], errors);
      checkPrimitiveTokens(where, primMap[f], tokenText[p.id], errors);
      if (primMap[f].includes(`${version}`) === false) fail(`platforms-native: ${where}: header version is missing.`);
    }

    const indexPath = `${ccDir}/index.json`;
    const index = {
      $contract: 'atlas.native-contract-index/1',
      platform: p.id,
      atlas: version,
      count: compactList.length,
      tokens: p.tokenFile,
      schema: `${ccDir}/schema.json`,
      primitives: primFiles.map((f) => `${primDir}/${f}`),
      contracts: compactList,
    };
    const indexText = JSON.stringify(index, null, 1) + '\n';
    try {
      const back = JSON.parse(indexText);
      if (back.count !== names.length || back.contracts.length !== names.length) fail(`platforms-native: ${indexPath}: index count does not match ${names.length}.`);
      for (const item of back.contracts) if (!files[item.file]) fail(`platforms-native: ${indexPath}: listed contract file ${item.file} is missing.`);
      for (const f of back.primitives) if (!files[f]) fail(`platforms-native: ${indexPath}: listed primitive file ${f} is missing.`);
    } catch (e) { fail(`platforms-native: ${indexPath}: does not parse: ${e.message}`); }
    files[indexPath] = indexText;

    perPlatform.push({ id: p.id, dir: p.dir, count: compactList.length, tokenFile: p.tokenFile, index: indexPath, schema: `${ccDir}/schema.json`, primDir, primFiles });
  }


  // ---- manifest: record every platform and the native section
  if (!manifest || !Array.isArray(manifest.platforms)) {
    fail('platforms-native: the platform manifest is missing.');
  } else {
    const byDir = Object.fromEntries(perPlatform.map((p) => [p.dir, p]));
    const forDir = (dir) => {
      const p = byDir[dir];
      return [p.tokenFile, `_external/platforms/${dir}/contracts/`, `_external/platforms/${dir}/primitives/`];
    };
    const update = (id, changes) => {
      const row = manifest.platforms.find((x) => x.id === id);
      if (!row) { fail(`platforms-native: the manifest has no platform "${id}".`); return; }
      Object.assign(row, changes);
    };
    update('ios', {
      status: 'tokens, contracts and primitives exported',
      files: forDir('swift'),
      note: 'Semantic tokens, 116 native component contracts with schema and index, and six SwiftUI starter primitives.',
    });
    update('android', {
      status: 'tokens, contracts and primitives exported',
      files: forDir('kotlin'),
      note: 'Semantic tokens, 116 native component contracts with schema and index, and six Compose starter primitives.',
    });
    update('flutter', {
      status: 'tokens, contracts and primitives exported',
      files: forDir('flutter'),
      note: 'Semantic tokens, 116 native component contracts with schema and index, and six Flutter starter primitives.',
    });
    update('react-native', {
      status: 'tokens, contracts and primitives exported',
      files: forDir('react-native'),
      note: 'Semantic tokens, 116 native component contracts with schema and index, and six React Native starter primitives.',
    });
    update('macos', {
      status: 'tokens, contracts and primitives exported',
      files: forDir('swift'),
      note: 'Uses the Swift token export, contracts and primitives; macOS follows the desktop density, focus and keyboard rules from the contracts.',
    });
    update('windows', {
      status: 'tokens and contracts via resolved JSON',
      files: ['_external/platforms/atlas-tokens.resolved.json', '_external/platforms/swift/contracts/schema.json'],
      note: 'WinUI and WPF consume the resolved JSON tokens with the native contract schema.',
    });
    if (!manifest.platforms.find((x) => x.id === 'embedded')) fail('platforms-native: the manifest has no platform "embedded".');
    if (!manifest.platforms.find((x) => x.id === 'voice')) fail('platforms-native: the manifest has no platform "voice".');

    manifest.native = {
      $contract: 'atlas.native/1',
      version,
      components: names.length,
      contracts: names.length * PLATFORMS.length,
      primitives: PLATFORMS.length * PRIMITIVE_NAMES.length,
      schema: 'atlas.native-component/1',
      platforms: perPlatform.map((p) => ({
        id: p.id,
        dir: `_external/platforms/${p.dir}`,
        contracts: p.count,
        index: p.index,
        schema: p.schema,
        primitives: p.primFiles.length,
        primitivesDir: p.primDir,
      })),
    };

    // Every file listed in the manifest that belongs to the native export must exist.
    const allFiles = new Set([...Object.keys(files), ...PLATFORMS.map((p) => p.tokenFile)]);
    const owned = (f) => /^_external\/platforms\/(swift|kotlin|flutter|react-native|desktop)\//.test(f);
    const checkListed = (where, list) => {
      for (const f of list || []) {
        if (!owned(f)) continue;
        if (f.endsWith('/')) {
          if (![...allFiles].some((x) => x.startsWith(f))) fail(`platforms-native: ${where} lists directory ${f}, which has no generated files.`);
        } else if (!allFiles.has(f)) fail(`platforms-native: ${where} lists ${f}, which was not generated.`);
      }
    };
    for (const row of manifest.platforms) checkListed(`manifest platform ${row.id}`, row.files);
    for (const p of manifest.native.platforms) checkListed(`manifest native ${p.id}`, [p.index, p.schema, p.primitivesDir + '/']);
    for (const p of perPlatform) {
      const row = manifest.platforms.find((x) => (p.dir === 'swift' && x.id === 'ios') || (p.dir === 'kotlin' && x.id === 'android') || x.id === p.dir);
      if (!row) fail(`platforms-native: no manifest row for ${p.dir}.`);
      else if (!(row.files || []).some((f) => f.startsWith(`_external/platforms/${p.dir}/`))) fail(`platforms-native: manifest row ${row.id} does not list ${p.dir} files.`);
    }
  }

  const primCount = PLATFORMS.length * PRIMITIVE_NAMES.length;
  if (!errors.length) {
    warnings.push(`native platforms: ${names.length * PLATFORMS.length} contracts (${names.length} components x ${PLATFORMS.length} platforms) and ${primCount} starter primitives generated; token refs resolve, brackets balance, files listed`);
  }
  return { files, errors, warnings, manifest, counts: { components: names.length, platforms: PLATFORMS.length, contracts: names.length * PLATFORMS.length, primitives: primCount } };
}
