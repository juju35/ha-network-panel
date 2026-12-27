// Entry point: the modules in their original order. scripts/build-frontend.mjs (scripts/bundle.mjs) concatenates them
// in this order into the single module the integration serves.
import "./in-place-redraw.js";
import "./core.js";
import "./pictures.js";
import "./models.js";
import "./switch.js";
import "./header-icons.js";
import "./header-kit.js";
import "./header-scenes.js";
import "./header-css.js";
import "./dns-art.js";
import "./styles.js";
import "./fold-css.js";
import "./fold.js";
import "./phone.js";
import "./panel.js";
import "./wifi.js";
import "./rich.js";
import "./qr-code-engine.js";
import "./v2.js";
import "./header.js";
// The assembled module's own exports (the other `export`s only join the modules)
export { NETWORK_LANGS, NETWORK_PANEL_EN, NETWORK_PANEL_VERSION, NETWORK_TABS, networkBits, networkDuration, networkEsc, networkRate, networkT, networkWifiOn } from "./core.js";
export { networkBoxModel, networkRouterKind } from "./models.js";
export { networkBytes, networkDailyPeaks, networkHostIp, networkHostState, networkHttp, networkName, networkProxyHostState, networkTrackers, networkVlanOf, NetworkPanel } from "./panel.js";
export { networkLinkOf, networkSpark } from "./rich.js";
export { networkPhone } from "./phone.js";
export { NETWORK_HEADER_TONE, networkHeaderSvg } from "./header-scenes.js";
export { networkSplitUnit } from "./header.js";
export { networkChassisSvg, networkPortState, networkPortsByName } from "./switch.js";
