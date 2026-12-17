// settings.js: whose GubGub this is, and how they like it (SPEC.md §4 "Settings").
// It reads the settings block in index.html (window.GUBGUB_CONFIG), and passes the settings
// that TooToo's files know on to them. So it loads before every other file.

const Settings = {

  maker: 'pushme-pullyou',   // shown when the page can't tell whose it is

  // 'theo-armour.github.io' → 'theo-armour'. Any other address gives ''.
  ownerOf: ( href ) => ( new URL( href ).hostname.match( /^([\w-]+)\.github\.io$/i ) || [] )[ 1 ] || '',

  // Trying GubGub without installing it: '#owner=nasa' shows it as if nasa owned it.
  // The hash is needed for files, so the name moves to ?for=nasa, which every link carries along.
  isTrial: ( hash ) => /^#\??(owner|for)=/i.test( hash ),
  tried: ( href ) => new URL( Settings.tidy( href ) ).searchParams.get( 'for' ) || '',

  // People type addresses by hand, so '#?for=nasa', '#owner=@nasa' and a second '?' are understood too.
  tidy: ( href ) => {
    const [ , page, query, hash ] = href.match( /^([^?#]*)\??([^#]*)(.*)$/ );
    const isTrial = Settings.isTrial( hash );
    const params = new URLSearchParams( ( isTrial ? hash.replace( /^#\??\w+=/, 'for=' ) : query ).replace( /\?/g, '&' ) );
    if ( ! params.has( 'for' ) && ! query.includes( '?' ) ) { return href; }
    const name = ( params.get( 'for' ) || '' ).trim().replace( /^(https?:\/\/)?(www\.)?github\.com\//i, '' ).replace( /^@|\/.*$/g, '' );
    if ( /^[\w-]+$/.test( name ) ) { params.set( 'for', name ); } else { params.delete( 'for' ); }
    return `${ page }${ params.size ? `?${ params }` : '' }${ isTrial ? '' : hash }`;
  },

  // The block, with every gap filled in. known: false when the owner had to be guessed.
  // Someone trying GubGub gets a fresh one, without the settings of whoever owns this copy.
  read: ( block = window.GUBGUB_CONFIG || {}, href = location.href ) => {
    const trying = Settings.tried( href );
    const found = trying || block.owner || Settings.ownerOf( href );
    const owner = found || Settings.maker;
    const own = trying ? { storagePrefix: block.storagePrefix } : block;
    return { featured: [], hiddenRepos: [], hiddenFolders: [], organizations: [], show: [], description: '', ...own,
      owner, trying, known: Boolean( found ), repo: own.repo || `${ owner }.github.io` };
  },

  // What TooToo's files get. Its other settings are about one repo, so they don't belong here.
  shared: [ 'subtitle', 'description', 'themeColor', 'headingFontUrl', 'headingFont', 'bodyFont', 'darkMode',
    'faviconFile', 'links', 'noindex' ],
  forTooToo: ( settings, href = location.href ) => ( {
    ...Object.fromEntries( Settings.shared.filter( ( key ) => key in settings ).map( ( key ) => [ key, settings[ key ] ] ) ),
    appName: settings.appName || settings.owner,
    hiddenFolders: Settings.same( new URL( href ).searchParams.get( 'owner' ) || settings.owner, settings.owner ) ? settings.hiddenFolders : [],   // not in a guest's repos
    storagePrefix: settings.storagePrefix || 'gubgub',
    updateUrl: settings.updateUrl || 'https://pushme-pullyou.github.io/gubgub/releases/latest.json',
    checkForUpdates: settings.checkForUpdates !== false && ! settings.trying,   // a trial has no copy to update
  } ),

  // GitHub names ignore case.
  same: ( a, b ) => a.toLowerCase() === b.toLowerCase(),
  isHome: ( owner ) => Settings.same( owner, SETTINGS.owner ),
  position: ( names, name ) => names.findIndex( ( each ) => Settings.same( each, name ) ),   // -1 when it isn't there

  // ── What an address shows ──

  // No ?owner= means this GubGub's owner: their Account page, or with '#blog/x.md' that file in their home repo.
  // '?repo=pages' without an owner is the owner's too, as in TooToo.
  pageFor: ( href = location.href ) => {
    const { owner, repo, branch, path } = Router.parse( href );
    if ( owner || repo ) { return { owner: owner || SETTINGS.owner, repo, branch }; }
    return path ? { owner: SETTINGS.owner, repo: SETTINGS.repo, branch: 'HEAD' } : { owner: SETTINGS.owner, repo: '', branch: '' };
  },

  // Going between the front page and '#blog/x.md' changes only the hash, so the page has to load again.
  // So does a typed '#owner=nasa'.
  onHashChange: ( event ) => {
    if ( ! Settings.isTrial( location.hash ) && Boolean( Settings.pageFor( event.oldURL ).repo ) === Boolean( Settings.pageFor( event.newURL ).repo ) ) { return; }
    event.stopImmediatePropagation();
    location.reload();
  },

  // ── Looks ──

  // Set on <body>, so the owner's color also wins in dark mode.
  applyLooks: () => {
    const set = ( name, value ) => { if ( value ) { document.body.style.setProperty( name, value ); } };
    const addToHead = ( html ) => document.head.insertAdjacentHTML( 'beforeend', html );
    const { themeColor, bodyFont, headingFont, headingFontUrl: url, faviconFile, description, noindex } = CONFIG;
    set( '--color-accent', themeColor );
    set( '--font-body', bodyFont );
    set( '--font-heading', headingFont || bodyFont );
    if ( /\.(woff2?|ttf|otf)([?#]|$)/i.test( url ) ) {
      // A font file is named after the first family in headingFont; anything else is a stylesheet.
      const style = document.createElement( 'style' );
      style.textContent = `@font-face { font-family: ${ headingFont.split( ',' )[ 0 ] || 'Heading' }; src: url("${ url }"); font-display: swap; }`;
      document.head.append( style );
    } else if ( url ) { addToHead( `<link rel="stylesheet" href="${ Shell.escape( url ) }">` ); }
    if ( faviconFile ) { document.querySelector( 'link[rel=icon]' ).href = faviconFile; }
    if ( description ) { document.querySelector( 'meta[name=description]' ).content = description; }
    if ( noindex ) { addToHead( '<meta name="robots" content="noindex">' ); }
  },

};

if ( Settings.tidy( location.href ) !== location.href ) { history.replaceState( null, '', Settings.tidy( location.href ) ); }
const SETTINGS = Settings.read();
window.TOOTOO_CONFIG = Settings.forTooToo( SETTINGS );
