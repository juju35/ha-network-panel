// The header's stylesheet: a tint and a ground per tab, the scene beside the title (it gives way to the text, then is
// cut on its left), under it on a phone with the tall header, faint behind it with the normal one. Animations stop
// with "reduce motion".
export const NETWORK_HEADER_CSS = `
  .banner { --hh:#eaf2fe; --hb:#c7dbf9; --hg:#6f9fe6; background:linear-gradient(var(--hh), var(--hb) 80px); }
  .banner::before { content:""; position:absolute; inset:auto 0 10px; height:20px; background:#fff; opacity:.4; }
  .banner::after { background:var(--hg); box-shadow:inset 0 1.6px rgba(0,0,0,.16); }
  .banner.tone-out { --hh:#a6d8f8; --hb:#eaf7fe; --hg:#69b84a; }
  .banner.tone-gear { --hh:#e6f7f8; --hb:#c1e6ea; --hg:#54b3bf; }
  .banner.tone-dev { --hh:#eff8e8; --hb:#d3eabf; --hg:#8cc068; }
  .banner.tone-safe { --hh:#f3effd; --hb:#dcd3f7; --hg:#a08be4; }
  .banner.tone-eye { --hh:#fff5e2; --hb:#fbe2b3; --hg:#e6b25a; }
  .banner.tone-set { --hh:#eff2f6; --hb:#d5dce6; --hg:#94a3b8; }
  :host(.night) .banner { --hh:#1a2744; --hb:#101a2e; --hg:#31578f; background:linear-gradient(var(--hh), var(--hb) 80px); }
  :host(.night) .banner::before { opacity:.04; }
  :host(.night) .banner::after { background:var(--hg); }
  :host(.night) .banner.tone-out { --hh:#14233f; --hb:#33507a; --hg:#2b5a38; }
  :host(.night) .banner.tone-gear { --hh:#15313a; --hb:#0d2027; --hg:#266370; }
  :host(.night) .banner.tone-dev { --hh:#1f2f20; --hb:#141f16; --hg:#426a34; }
  :host(.night) .banner.tone-safe { --hh:#272042; --hb:#18132b; --hg:#52438c; }
  :host(.night) .banner.tone-eye { --hh:#2f271b; --hb:#1e1810; --hg:#7d5b25; }
  :host(.night) .banner.tone-set { --hh:#252c38; --hb:#171c25; --hg:#475569; }
  .banner.tone-out::before { display:none; }
  .hills { position:absolute; left:0; bottom:10px; width:100%; height:80px; }
  .htext { flex:0 1 auto; }
  .ttl { white-space:nowrap; min-width:0; }
  .tn, .head .pill { min-width:0; overflow:hidden; text-overflow:ellipsis; }
  .tn { flex:0 1 auto; } .head .pill { display:block; flex:0 100 auto; }
  .head .pill .dot { display:inline-block; margin-right:6px; vertical-align:1px; }
  .ico { color:var(--pc, var(--nw-accent)); }
  .ico.warn { --pc:var(--nw-warn); } .ico.bad { --pc:var(--nw-bad); }
  .hscene { flex:1 1 0; min-width:0; align-self:stretch; container-type:inline-size; position:relative; z-index:-1; }
  .banner .hscene .scene { position:absolute; inset:auto 0 0 auto; width:max(100%, 420px); max-width:560px; height:80px; overflow:visible; -webkit-mask-image:none; mask-image:none; font-family:inherit; }
  @container (max-width: 419px) { .banner .hscene .scene { -webkit-mask-image:linear-gradient(to left, #000 calc(100cqw - 48px), transparent 100cqw); mask-image:linear-gradient(to left, #000 calc(100cqw - 48px), transparent 100cqw); } }
  .nh-blink { animation:nh-blink 1.2s steps(2) var(--nh-t, 0s) infinite; }
  .nh-pulse { transform-box:fill-box; transform-origin:center; animation:nh-pulse 1.8s ease-in-out var(--nh-t, 0s) infinite; }
  .nh-float { animation:nh-float 3.4s ease-in-out var(--nh-t, 0s) infinite; }
  .nh-drift { animation:nh-drift 9s ease-in-out var(--nh-t, 0s) infinite alternate; }
  .nh-dash { stroke-dasharray:3 4; animation:nh-dash 1.4s linear var(--nh-t, 0s) infinite; }
  .nh-glow { animation:nh-glow 2.6s ease-in-out var(--nh-t, 0s) infinite; }
  .nh-d1 { animation-delay:calc(var(--nh-t, 0s) + .3s); } .nh-d2 { animation-delay:calc(var(--nh-t, 0s) + .6s); }
  .nh-spin { transform-box:fill-box; transform-origin:center; animation:nh-turn 8s linear var(--nh-t, 0s) infinite; }
  .nh-back { animation-direction:reverse; animation-duration:6s; }
  .nh-sway { transform-box:fill-box; transform-origin:50% 0; animation:nh-sway 1.2s ease-in-out var(--nh-t, 0s) infinite; }
  .nh-radar { transform-origin:44px 39px; animation:nh-turn 5s linear var(--nh-t, 0s) infinite; }
  @keyframes nh-blink { 50% { opacity:.25; } }
  @keyframes nh-pulse { 50% { transform:scale(1.12); } }
  @keyframes nh-float { 50% { transform:translateY(-3px); } }
  @keyframes nh-drift { to { transform:translateX(8px); } }
  @keyframes nh-dash { to { stroke-dashoffset:-14; } }
  @keyframes nh-glow { 50% { opacity:.45; } }
  @keyframes nh-turn { to { transform:rotate(360deg); } }
  @keyframes nh-sway { 0%, 100% { transform:rotate(-7deg); } 50% { transform:rotate(7deg); } }
  @media (prefers-reduced-motion: reduce) { .scene * { animation:none !important; } }
  @media (max-width: 720px) {
    .head { gap:10px; padding:0 10px 0 12px; }
    .menu { flex:none; width:32px; margin-left:-6px; }
    .ico { width:38px; height:38px; }
    .ttl { gap:8px; font-size:18px; }
    .head .pill { padding:3px 8px; }
    .htext { flex:1 1 auto; }
    .hscene { position:absolute; inset:0 8px 0 0; opacity:.2; }
  }
  @media (max-width: 720px) { :host(:not([ph-tall])) .hscene text { display:none; } }
  :host([ph-tall]) .htext { flex:1 1 auto; }
  :host([ph-tall]) .hscene { position:absolute; inset:auto 8px -38px 8px; height:54px; opacity:1; }
  :host([ph-tall]) .banner .hscene .scene { inset:auto 0 0 auto; width:100%; height:54px; -webkit-mask-image:none; mask-image:none; }
`;
