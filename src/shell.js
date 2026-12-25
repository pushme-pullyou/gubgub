// shell.js: the header, the footer, and the pop-up panels (About, GitHub token).
// Also the reader's preferences (dark mode, text size), saved in localStorage.
//
// Adapted from TooToo's ui/shell.js. The shared files use four parts of it,
// so keep their names: escape, githubMark, load, save.

const Shell = {

  escape: ( text ) => String( text ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' )
    .replace( />/g, '&gt;' ).replace( /"/g, '&quot;' ),

  // The GitHub mark (Octicons, MIT), drawn in the text color: the icon when faviconFile isn't set.
  githubMark: `<svg class="brand-icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>`,

  // ── Saved preferences: 'gubgub:<page path>:<name>'. Storage can be blocked. ──

  key: ( name ) => `${ CONFIG.storagePrefix }:${ location.pathname }:${ name }`,
  load: ( name ) => {
    try { return JSON.parse( localStorage.getItem( Shell.key( name ) ) ); } catch ( error ) { return null; }
  },
  save: ( name, value ) => {
    try { localStorage.setItem( Shell.key( name ), JSON.stringify( value ) ); } catch ( error ) { /* not saved */ }
  },

  // ── Mount ──

  // elements: { header, footer, panel, notice, where }. where: the line above the file tree, on the repo page only.
  // Returns the unmount function.
  mount: ( elements ) => {
    Shell.el = elements;
    elements.header.innerHTML = Shell.headerHtml();
    elements.footer.innerHTML = `<span>Files belong to their owners</span>
      <span>${ [ ...Shell.links(), `<a href="${ Shell.sourceUrl }">Made with GubGub</a>` ].join( ' · ' ) }</span>`;
    elements.header.addEventListener( 'click', Shell.onClick );
    elements.panel.addEventListener( 'click', Shell.onClick );
    document.addEventListener( 'keydown', Shell.onPanelKey );
    document.addEventListener( 'click', Shell.onOutsideClick );
    Events.on( 'repo-changed', Shell.showRepo );
    Events.on( 'file-selected', Shell.showTitle );
    Limits.draw();
    Shell.restorePrefs();
    Shell.showRepo();
    const unmountUpdate = Update.mount( elements.notice );
    return () => {
      unmountUpdate();
      document.removeEventListener( 'keydown', Shell.onPanelKey );
      document.removeEventListener( 'click', Shell.onOutsideClick );
      Events.off( 'repo-changed', Shell.showRepo );
      Events.off( 'file-selected', Shell.showTitle );
    };
  },

  sourceUrl: 'https://github.com/pushme-pullyou/gubgub',

  // The owner's own links. One without a label or a web address is skipped.
  links: () => CONFIG.links.filter( ( link ) => link.label && /^(https?:|mailto:|[\w./?#-]+$)/i.test( link.url ) )
    .map( ( link ) => `<a href="${ Shell.escape( link.url ) }">${ Shell.escape( link.label ) }</a>` ),

  headerHtml: () => `
    <button class="sidebar-toggle" type="button" title="Show or hide the files (Ctrl+B)" aria-label="Show or hide the files">☰</button>
    <a class="icon-link" href="https://github.com/${ Shell.escape( SETTINGS.owner ) }" title="${ Shell.escape( SETTINGS.owner ) } on GitHub">${ CONFIG.faviconFile ? `<img class="brand-icon" src="${ Shell.escape( CONFIG.faviconFile ) }" alt="">` : Shell.githubMark }</a>
    <a class="brand" href="${ Shell.escape( Shell.pageUrl( SETTINGS.owner ) ) }" title="Home"></a>
    <span class="subtitle"></span>
    <span class="header-actions">
      <button type="button" data-action="theme" title="Dark mode" aria-label="Dark mode">🌓</button>
      <button type="button" data-action="smaller" title="Smaller text" aria-label="Smaller text">A−</button>
      <button type="button" data-action="larger" title="Larger text" aria-label="Larger text">A+</button>
      <button type="button" data-action="token" title="GitHub token" aria-label="GitHub token">⚙️</button>
      <button type="button" data-action="about" title="About" aria-label="About">?</button>
    </span>`,

  // This page's address for an account, or for one of its repos.
  // Built from the bare page address, so the open file is left behind. The owner's own account is that bare address.
  pageUrl: ( owner, repo = '', branch = '' ) => Router.build( { owner: repo || ! Settings.isHome( owner ) ? owner : '', repo, branch },
    location.href.split( /[?#]/ )[ 0 ] + ( SETTINGS.trying ? `?for=${ SETTINGS.trying }` : '' ) ),

  // A guest with one repo opens on that repo (view.js), so a link back to their account page has to ask for it.
  accountUrl: ( owner ) => {
    const url = new URL( Shell.pageUrl( owner ) );
    if ( ! Settings.isHome( owner ) ) { url.searchParams.set( 'show', 'repos' ); }
    return url.href;
  },

  // 'notes.txt · pages · Theo Armour', without empty parts or repeats.
  setTitle: ( ...parts ) => { document.title = [ ...new Set( [ ...parts, Shell.ownerName() ].filter( Boolean ) ) ].join( ' · ' ); },

  // The owner's name and description: the settings' words, else GitHub's, once the front page has fetched them.
  ownerProfile: () => Saved.read( `profile:${ SETTINGS.owner }` )?.data || {},
  ownerName: () => SETTINGS.appName || Shell.ownerProfile().name || SETTINGS.owner,
  showOwner: () => {
    Shell.el.header.querySelector( '.brand' ).textContent = Shell.ownerName();
    const element = Shell.el.header.querySelector( '.subtitle' );
    element.textContent = CONFIG.subtitle || SETTINGS.description || Shell.ownerProfile().about || '';
    element.title = element.textContent;   // a long one is cut short
  },

  // The header belongs to this GubGub's owner alone, so the repo page says above the files which repo is open:
  // account → their account page, repo → its start, icon → the repo on GitHub.
  showRepo: () => {
    const esc = Shell.escape;
    const { owner, repo, branch } = state;
    if ( Shell.el.where ) {
      Shell.el.where.innerHTML = `<a href="${ esc( Shell.accountUrl( owner ) ) }" title="All about ${ esc( owner ) }">${ esc( owner ) }</a> /
        <a href="${ esc( Shell.pageUrl( owner, repo, branch ) ) }" title="Back to the repo's README">${ esc( repo ) }</a>
        <a class="github-link" href="https://github.com/${ esc( Router.encodePath( `${ owner }/${ repo }` ) ) }" title="This repo on GitHub" aria-label="This repo on GitHub">${ Shell.githubMark }</a>`;
    }
    Shell.showOwner();
    Shell.setTitle( repo || ( Settings.isHome( owner ) ? '' : owner ) );
  },

  showTitle: ( { path } ) => Shell.setTitle( path.split( '/' ).pop(), state.repo ),

  // ── Preferences ──

  fontSize: 16,

  // Until the reader uses 🌓, the darkMode setting decides: 'dark', 'light', or like the device.
  restorePrefs: () => {
    const dark = Shell.load( 'darkMode' );
    const starts = { dark: true, light: false }[ CONFIG.darkMode ] ?? window.matchMedia( '(prefers-color-scheme: dark)' ).matches;
    Shell.setDark( dark === null ? starts : dark, false );
    Shell.setFontSize( Shell.load( 'fontSize' ) || 16, false );
  },

  setDark: ( dark, save = true ) => {
    document.body.classList.toggle( 'dark-mode', dark );
    if ( save ) { Shell.save( 'darkMode', dark ); }
    Events.emit( 'theme-changed', { dark } );
  },

  setFontSize: ( size, save = true ) => {
    Shell.fontSize = Math.min( 24, Math.max( 12, size ) );
    document.body.style.setProperty( '--font-size', `${ Shell.fontSize }px` );
    if ( save ) { Shell.save( 'fontSize', Shell.fontSize ); }
  },

  onClick: ( event ) => {
    const button = event.target.closest( '[data-action]' );
    const action = button && button.dataset.action;
    if ( action === 'theme' ) { Shell.setDark( ! document.body.classList.contains( 'dark-mode' ) ); }
    if ( action === 'smaller' ) { Shell.setFontSize( Shell.fontSize - 1 ); }
    if ( action === 'larger' ) { Shell.setFontSize( Shell.fontSize + 1 ); }
    if ( action === 'about' || action === 'token' ) { Shell.togglePanel( action ); }
    if ( action === 'close' ) { Shell.closePanel(); }
    if ( action === 'save-token' || action === 'remove-token' ) {
      const input = Shell.el.panel.querySelector( '.token-input' );
      GitHub.setToken( action === 'save-token' ? input.value.trim() : '' );
      Saved.clear();      // the copies may name private repos
      location.reload();   // start again with the new token
    }
  },

  // ── Panels: a pop-up over the page ──

  openPanel: ( name, reason = '' ) => {
    const panel = Shell.el.panel;
    panel.innerHTML = name === 'about' ? Shell.aboutHtml() : Shell.tokenHtml( reason );
    if ( name === 'about' ) { NameBox.mount( panel.querySelector( '.names' ) ); }
    panel.dataset.open = name;
    panel.hidden = false;
    ( panel.querySelector( 'input' ) || panel.querySelector( '.panel-close' ) ).focus();
  },

  closePanel: () => {
    Shell.el.panel.hidden = true;
    Shell.el.panel.dataset.open = '';
  },

  togglePanel: ( name ) => ( Shell.el.panel.dataset.open === name ? Shell.closePanel() : Shell.openPanel( name ) ),

  // Escape closes the pop-up, and so does a click outside it (the header's own buttons toggle it themselves).
  onPanelKey: ( event ) => { if ( event.key === 'Escape' && ! Shell.el.panel.hidden ) { Shell.closePanel(); } },
  onOutsideClick: ( event ) => {
    if ( event.target.closest?.( '.open-token' ) ) { Shell.openPanel( 'token' ); return; }   // offered beside a limit message
    const { panel, header } = Shell.el;
    if ( ! panel.hidden && ! panel.contains( event.target ) && ! header.contains( event.target ) ) { Shell.closePanel(); }
  },

  // The build date and time assemble.ps1 stamps (Pacific). 'dev' when src/ runs unbuilt.
  built: () => document.querySelector( 'meta[name="gubgub-built"]' )?.content || 'dev',

  aboutHtml: () => {
    const files = ( state.tree || [] ).filter( ( item ) => item.type === 'file' ).length;
    return `<button type="button" class="panel-close" data-action="close" aria-label="Close">✕</button>
      <h2>${ Shell.escape( Shell.ownerName() ) }</h2>
      ${ CONFIG.description ? `<p>${ Shell.escape( CONFIG.description ) }</p>` : '' }
      ${ state.repo ? `<p>Showing ${ Shell.escape( `${ state.owner }/${ state.repo }` ) }: ${ files.toLocaleString() } files.</p>` : '' }
      <h3>Look at someone else</h3>
      <div class="names"></div>
      ${ SETTINGS.trying ? `<p class="notice">You are trying GubGub as ${ Shell.escape( SETTINGS.trying ) }. <a href="${ Shell.escape( location.pathname ) }">Stop trying</a></p>` : '' }
      ${ SETTINGS.known ? '' : '<p class="notice">Is this copy yours? Put your GitHub name in <code>owner</code>, in the settings near the top of index.html.</p>' }
      <p>Made with GubGub ${ Shell.escape( Update.release() ) }, built ${ Shell.escape( Shell.built() ) } · <a href="${ Shell.escape( Shell.pageUrl( 'pushme-pullyou', 'gubgub', 'HEAD' ) ) }">see its files</a></p>
      ${ state.repo ? '<p>Keys: <kbd>/</kbd> filter · <kbd>\\</kbd> tree · arrows move · <kbd>Ctrl</kbd>+<kbd>B</kbd> files</p>' : '' }`;
  },

  tokenHtml: ( reason ) => `<button type="button" class="panel-close" data-action="close" aria-label="Close">✕</button>
    <h2>⚙️ GitHub token</h2>
    ${ reason ? `<p class="notice">${ Shell.escape( reason ) }</p>` : '' }
    <p><strong>${ Limits.text() }</strong></p>
    <p>Without a token, GitHub allows 60 requests an hour. A token raises that to 5,000, and reads the private repos it has access to.
      The token is saved in this browser only, where other ${ location.protocol === 'file:' ? 'local pages' : `pages on ${ Shell.escape( location.hostname ) }` } can read it too, so use a read-only token.</p>
    <p><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Create a token on GitHub</a></p>
    <p><input type="password" class="token-input" autocomplete="off" aria-label="GitHub token"
      placeholder="${ GitHub.getToken() ? 'A token is saved. Paste a new one to replace it' : 'Paste a token' }">
      <button type="button" data-action="save-token" class="primary">Save</button>
      <button type="button" data-action="remove-token">Remove</button></p>`,

};
