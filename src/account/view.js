// view.js: the Account page: who this is, what they have (Collections), and what
// they have been doing (Activity). It knows nothing about any one type: see SPEC.md §7 "Types".

const AccountView = {

  // On the page, and within each list, big comes before small: organizations or people, repos, projects, gists, then commits, issues.
  collections: [ Orgs, People, Repos, Projects, Gists, Packages ],   // add a type of thing that exists here
  activity: [ Welcome, Commits, Issues ],   // add a type of thing that happened here

  // A side's types. The 'show' setting can choose and order them; a side it doesn't mention keeps its own.
  typesOf: ( side ) => {
    const chosen = SETTINGS.show.map( ( name ) => AccountView[ side ].find( ( type ) => type.name === name ) ).filter( Boolean );
    return chosen.length ? chosen : AccountView[ side ].filter( ( type ) => ! type.onRequest );
  },

  // The ones that can show here: not those that only link to GitHub.
  pagesOf: ( side ) => AccountView.typesOf( side ).filter( ( type ) => ! type.link ),

  // What a side shows when the address doesn't say. Repos, because organizations and people cost a request.
  startOf: ( side ) => AccountView.pagesOf( side ).find( ( type ) => type === Repos ) || AccountView.pagesOf( side )[ 0 ] || Repos,

  // show: the names in the address, one for each side that isn't at its start, e.g. 'orgs commits'.
  typeFor: ( side, show ) => AccountView.pagesOf( side ).find( ( type ) => ( show || '' ).split( ' ' ).includes( type.name ) ) || AccountView.startOf( side ),

  // Collections is an accordion: a heading for each type, and one of them open.
  foldsHtml: () => [ ...new Set( [ ...AccountView.typesOf( 'collections' ), AccountView.startOf( 'collections' ) ] ) ].map( ( type ) => `
    <section class="fold" data-type="${ type.name }" hidden>
      <h2><a><span>${ type.label }</span> <small class="fold-count"></small></a></h2>
      ${ type.link ? '' : '<div class="pane" hidden></div>' }
    </section>` ).join( '' ),

  layout: () => `
    <header class="app-header"></header>
    <main class="account">
      <section class="update-notice" hidden></section>
      <section class="profile"></section>
      <nav class="jump" aria-label="On this page">
        <button type="button" data-jump="collections">Collections</button>
        <button type="button" data-jump="activity">Activity</button>
      </nav>
      <div class="columns">
        <div class="collections">${ AccountView.foldsHtml() }</div>
        <div class="resizer" role="separator" aria-orientation="vertical" title="Drag to resize"></div>
        <div class="activity"><nav class="types" aria-label="Activity"></nav><section class="pane"></section></div>
      </div>
    </main>
    <footer class="app-footer"></footer>
    <section class="panel" role="dialog" aria-label="About and the GitHub token" hidden></section>`,

  // Draws the saved copies at once, then asks GitHub for what is missing or old.
  mount: async ( element, { owner = Settings.pageFor().owner, show = new URLSearchParams( location.search ).get( 'show' ) } = {} ) => {
    const find = ( selector ) => element.querySelector( selector );
    element.classList.add( 'account-view' );
    element.innerHTML = AccountView.layout();
    const page = { owner, element, box: find( '.profile' ), profile: null, profileError: null, has: {}, lists: {} };
    AccountView.page = page;
    AccountView.unmountShell = Shell.mount( { header: find( '.app-header' ), footer: find( '.app-footer' ), panel: find( '.panel' ), notice: find( '.update-notice' ) } );
    Router.setRepo( { owner } );

    find( '.jump' ).addEventListener( 'click', ( event ) => {
      if ( event.target.dataset.jump ) { find( `.${ event.target.dataset.jump }` ).scrollIntoView( { behavior: 'smooth' } ); }
    } );
    document.addEventListener( 'keydown', AccountView.onKey );
    if ( ! AccountApi.isName( owner ) ) {
      find( '.columns' ).innerHTML = `<p class="message">${ Shell.escape( AccountApi.error( 'not-found', { name: owner } ).message ) }</p>`;
      return;
    }
    AccountView.openFold( page, AccountView.typeFor( 'collections', show ) );
    find( '.collections' ).addEventListener( 'click', ( event ) => AccountView.onFoldClick( page, event ) );
    page.activity = { type: AccountView.typeFor( 'activity', show ) };
    Columns.mount( find( '.columns' ) );
    Preview.mount( page );
    page.profileLoaded = AccountView.loadProfile( page );
    page.collectionsLoaded = List.load( page.collections ).then( () => {
      page.leaving = ! show && AccountView.onlyRepo( page );
      if ( page.leaving ) { AccountView.go( Shell.pageUrl( owner, page.leaving.name, page.leaving.branch ) ); }
    } );
    await Promise.all( [ page.profileLoaded, page.collectionsLoaded, AccountView.openActivity( page ), AccountView.lookForMore( page ) ] );
    if ( AccountView.who( page ).type ) { NameBox.remember( AccountView.who( page ).login ); }
  },

  // A guest with one repo: a list of one is no use, so the page goes straight to its files. An address with
  // ?show= stays here. The owner's front page stays too, and so does an empty repo, which has no files to show.
  onlyRepo: ( page ) => {
    const { type, found } = page.collections;
    const isOne = type === Repos && found?.total === 1 && ! Settings.isHome( page.owner );
    return isOne && found.items[ 0 ] && ! found.items[ 0 ].empty ? found.items[ 0 ] : null;
  },
  go: ( url ) => location.replace( url ),   // replace: Back skips this page. Tests swap in a fake
  setAddress: ( url ) => history.replaceState( null, '', url ),   // the same page, so nothing loads again. Also swapped

  // ── The accordion ──

  // Opens one type's list, which closes the one before. A list keeps its filter for when it is opened again.
  openFold: ( page, type ) => {
    const fold = page.element.querySelector( `.fold[data-type=${ type.name }]` );
    page.lists[ type.name ] ||= List.mount( fold.querySelector( '.pane' ), { owner: page.owner, type,
      count: fold.querySelector( '.fold-count' ), onFound: () => AccountView.drawProfile( page ) } );
    page.collections = page.lists[ type.name ];
  },

  // A heading is a link, so a Ctrl, Shift or middle click still opens it in a new tab or window. One section is always open.
  onFoldClick: ( page, event ) => {
    const link = event.target.closest( '.fold > h2 a' );
    const type = link && AccountView.pagesOf( 'collections' ).find( ( each ) => each.name === link.closest( '.fold' ).dataset.type );
    if ( ! type || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ) { return; }
    event.preventDefault();
    if ( type === page.collections.type ) { return; }
    AccountView.openFold( page, type );
    AccountView.drawTypes( page );
    AccountView.setAddress( link.href );
    if ( Columns.isNarrow() ) { link.scrollIntoView( { block: 'nearest' } ); }   // the list above it has closed
    List.load( page.collections );
  },

  // How many there are, from what is known already: a list, a saved copy or the profile. '' when nothing says.
  countOf: ( page, type ) => {
    const found = page.lists[ type.name ]?.found || Saved.read( `${ type.name }:${ page.owner }` )?.data;
    return found ? List.totalText( type, page.owner, found ) : page.profile?.[ type.inProfile ] ?? '';
  },

  // Some types are often empty, and get a heading only when there is something in them. Finding out costs a request
  // for each, so the answer is kept for a day. When GitHub doesn't answer, the heading shows: there may be something.
  // Not when only the token's missing permission is in the way ('project-limit'): that says nothing about the account.
  lookForMore: async ( page ) => {
    await Promise.all( [ page.profileLoaded, page.collectionsLoaded ] );
    const kind = AccountView.who( page ).type;
    const types = AccountView.typesOf( 'collections' ).filter( ( type ) => type.oftenEmpty && ! type.inProfile && type !== page.collections.type && ( ! type.only || type.only === kind ) );
    if ( ! kind || page.leaving ) { return; }
    await Promise.all( types.map( async ( type ) => {
      const name = `${ type.name }:${ page.owner }`;
      try {
        const copy = Saved.read( name );
        const { items } = ( Saved.isOlderThan( copy, 24 * 60 ) ? Saved.write( name, await type.load( page ) ) : copy ).data;
        page.has[ type.name ] = items.length > 0 || Boolean( type.adds?.( page.owner, items ).length );
      } catch ( error ) { page.has[ type.name ] = error.kind !== 'project-limit'; }
      AccountView.drawTypes( page );
    } ) );
  },

  // The welcome is a page, the other types are lists. Without a README there is no welcome, and the next type takes its place.
  openActivity: async ( page ) => {
    const accountType = () => AccountView.accountType( page );
    const pane = page.element.querySelector( '.activity .pane' );
    if ( page.activity.type === Welcome ) {
      if ( await Welcome.show( pane, page.owner, accountType ) ) { return; }
      page.noWelcome = true;
      page.activity.type = AccountView.typesOf( 'activity' ).find( ( type ) => type !== Welcome ) || Commits;
    }
    page.activity = List.mount( pane, { owner: page.owner, type: page.activity.type, accountType } );
    AccountView.drawProfile( page );   // the type buttons depend on whether there is a welcome
    await List.load( page.activity );
  },

  unmount: () => {
    const { element } = AccountView.page;
    AccountView.unmountShell();
    document.removeEventListener( 'keydown', AccountView.onKey );
    element.innerHTML = '';
    element.classList.remove( 'account-view' );
  },

  // '/' goes to the Collections filter box, as it does to the files on the Repo page.
  onKey: ( event ) => {
    if ( event.key !== '/' || event.target.closest?.( 'input, textarea, select' ) || ! AccountView.page.collections ) { return; }
    event.preventDefault();
    AccountView.page.collections.filter.focus();
  },

  // ── Who this is ──

  // The repos known so far, here or in the saved copy.
  reposOf: ( page ) => ( page.lists.repos?.found || Saved.read( `repos:${ page.owner }` )?.data || { items: [] } ).items,

  // What is known so far: the profile, else what the first repo (here or in the saved copy) says about its owner.
  who: ( page ) => {
    const first = AccountView.reposOf( page )[ 0 ];
    return page.profile || ( first ? { login: first.owner, type: first.type, avatar: first.avatar } : { login: page.owner } );
  },

  // 'User' or 'Organization', as soon as the profile or the repo list tells.
  accountType: async ( page ) => {
    const typeAfter = async ( loaded ) => {
      await loaded;
      return AccountView.who( page ).type || Promise.reject( new Error( 'not known from this one' ) );
    };
    try {
      return await Promise.any( [ typeAfter( page.profileLoaded ), typeAfter( page.collectionsLoaded ) ] );
    } catch ( error ) {
      throw page.collections.error || page.profileError || AccountApi.error( 'not-found', { name: page.owner } );
    }
  },

  // The profile is kept for a day. Without it, the header makes do with what the repo list knows.
  loadProfile: async ( page ) => {
    const name = `profile:${ page.owner }`;
    const copy = Saved.read( name );
    page.profile = copy && copy.data;
    AccountView.drawProfile( page );
    if ( ! Saved.isOlderThan( copy, 24 * 60 ) ) { return; }
    try {
      page.profile = Saved.write( name, await AccountApi.profile( page.owner ) ).data;
    } catch ( error ) {
      page.profileError = error;
    }
    AccountView.drawProfile( page );
  },

  // The types to offer: what this account can have, and anything already open.
  offered: ( page, side ) => AccountView.typesOf( side ).filter( ( type ) => type === page[ side ].type || page.lists[ type.name ]
    || ( ( ! type.only || type.only === AccountView.who( page ).type ) && ! ( type === Welcome && page.noWelcome ) && ( ! type.oftenEmpty || AccountView.hasSome( page, type ) ) ) ),

  // The profile tells for some types. Without it, or in a copy from before it did, the heading shows: there may be something.
  hasSome: ( page, type ) => ( type.inProfile ? page.profile ? page.profile[ type.inProfile ] !== 0 : Boolean( page.profileError ) : page.has[ type.name ] ),

  // Each choice has an address. Choosing on one side leaves the other side as it is.
  addressOf: ( page, side, type ) => {
    if ( type.link ) { return type.link( page.owner, AccountView.who( page ).type ); }
    const url = new URL( AccountView.reposOf( page ).length === 1 ? Shell.accountUrl( page.owner ) : Shell.pageUrl( page.owner ) );
    const show = [ 'collections', 'activity' ].map( ( each ) => [ each, each === side ? type : page[ each ].type ] )
      .filter( ( [ each, shown ] ) => shown !== AccountView.startOf( each ) && ! ( each === 'activity' && page.noWelcome ) ).map( ( [ , shown ] ) => shown.name );
    if ( show.length ) { url.searchParams.set( 'show', show.join( ' ' ) ); }
    return url.href;
  },

  // The accordion's headings, and Activity's row of buttons. No buttons until there are two types to offer.
  drawTypes: ( page ) => {
    const folds = AccountView.offered( page, 'collections' );
    page.element.querySelectorAll( '.fold' ).forEach( ( fold ) => {
      const type = AccountView.collections.find( ( each ) => each.name === fold.dataset.type );
      const link = fold.querySelector( 'h2 a' );
      const isOpen = type === page.collections.type;
      fold.hidden = ! isOpen && ! folds.includes( type );
      fold.classList.toggle( 'open', isOpen );
      link.href = AccountView.addressOf( page, 'collections', type );
      if ( type.link ) { link.title = 'On GitHub'; return; }
      link.setAttribute( 'aria-expanded', isOpen );
      fold.querySelector( '.pane' ).hidden = ! isOpen;
      if ( ! isOpen ) { fold.querySelector( '.fold-count' ).textContent = AccountView.countOf( page, type ); }   // an open list writes its own
    } );
    const types = AccountView.offered( page, 'activity' );
    page.element.querySelector( '.activity .types' ).innerHTML = types.length < 2 ? '' : types.map( ( type ) =>
      `<a class="button" href="${ Shell.escape( AccountView.addressOf( page, 'activity', type ) ) }"${ type === page.activity.type && ! Preview.shown ? ' aria-current="page"' : '' }>${ type.label }</a>` ).join( ' ' );
  },

  // Only web addresses become links. 'example.com' gets https://.
  websiteUrl: ( website ) => {
    const url = /^https?:\/\//i.test( website ) ? website : `https://${ website }`;
    return website && URL.canParse( url ) ? url : '';
  },

  // The account's website, else its Pages address when it has a home repo, else ''.
  siteOf: ( page, who ) => AccountView.websiteUrl( who.website || '' )
    || ( AccountView.reposOf( page ).some( ( repo ) => Settings.same( repo.name, `${ who.login }.github.io` ) ) ? `https://${ who.login }.github.io/` : '' ),

  // The profile introduces a guest: the picture leads to their GitHub page, and the name to their site.
  // The owner has the header instead.
  drawProfile: ( page ) => {
    const esc = Shell.escape;
    const who = AccountView.who( page );
    const name = esc( who.name || who.login );
    const github = `https://github.com/${ esc( encodeURIComponent( who.login ) ) }`;
    const site = esc( AccountView.siteOf( page, who ) );
    const count = ( number, word ) => ( number === undefined ? '' : `${ number.toLocaleString() } ${ word }${ number === 1 ? '' : 's' }` );
    const facts = [
      who.type === 'Organization' ? 'Organization' : '',
      count( who.repos, 'public repo' ),
      count( who.followers, 'follower' ),
      esc( who.location || '' ),
    ];
    // An unknown account is reported by the lists, so the header says nothing more about it.
    const missing = page.profileError && page.profileError.kind !== 'not-found' ? page.profileError.message : '';
    page.box.hidden = Settings.isHome( page.owner );
    Shell.showRepo();   // the owner's name may have just arrived
    page.box.innerHTML = `
      ${ who.avatar ? `<a href="${ github }" title="${ esc( who.login ) } on GitHub"><img class="avatar" src="${ esc( who.avatar ) }" alt="${ esc( who.login ) } on GitHub"></a>` : '' }
      <div>
        <h1>${ site ? `<a href="${ site }" title="${ site }">${ name }</a>` : name }</h1>
        ${ who.about ? `<p class="about" title="${ esc( who.about ) }">${ esc( who.about ) }</p>` : '' }
        <p class="facts">${ facts.filter( Boolean ).join( ' · ' ) }</p>
        ${ missing ? `<p class="facts missing">The full profile is missing: ${ esc( missing ) }</p>` : '' }
      </div>`;
    if ( page.activity ) { AccountView.drawTypes( page ); }
  },

};
