// test-home.js: Stage 6: whose GubGub this is, their settings, and the welcome.

// Changes some settings for one test.
const withSettings = async ( changes, fn ) => {
  const original = { ...SETTINGS };
  Object.assign( SETTINGS, changes );
  try { await fn(); } finally {
    Object.keys( changes ).forEach( ( key ) => delete SETTINGS[ key ] );   // also the ones that weren't there before
    Object.assign( SETTINGS, original );
  }
};
const atHome = ( changes, fn, { show = null, readme = '' } = {} ) => withSettings( { owner: 'someone', known: true, repo: 'someone.github.io', ...changes },
  () => withAccount( normal, fn, 'someone', show, readme ) );
const activityLinks = ( page ) => [ ...page.find( '.activity .types' ).querySelectorAll( 'a' ) ].map( ( link ) => [ link.textContent, new URL( link.href ).search ] );

test( 'settings: the owner comes from the address, unless the block names one', () => {
  const read = ( block, href ) => { const { owner, repo, known } = Settings.read( block, href ); return [ owner, repo, known ]; };
  assertEqual( read( {}, 'https://theo-armour.github.io/' ), [ 'theo-armour', 'theo-armour.github.io', true ] );
  assertEqual( read( { owner: 'a', repo: 'b' }, 'https://theo-armour.github.io/' ), [ 'a', 'b', true ] );
  assertEqual( read( {}, 'file:///C:/index.html' ), [ 'pushme-pullyou', 'pushme-pullyou.github.io', false ] );
  assertEqual( read( {}, 'https://ladybug.tools/' )[ 2 ], false );
} );

test( 'settings: TooToo\'s files get the looks, and none of GubGub\'s own settings', () => {
  const given = Settings.forTooToo( Settings.read( { owner: 'a', themeColor: 'red', featured: [ 'x' ] } ) );
  assertEqual( given, { description: '', themeColor: 'red', appName: 'a', hiddenFolders: [], storagePrefix: 'gubgub',
    updateUrl: 'https://pushme-pullyou.github.io/gubgub/releases/latest.json', checkForUpdates: true } );
} );

test( 'addresses: bare is the owner, a bare #path is a file in the home repo, ?owner= is anyone', () => {
  const shows = ( end ) => Object.values( Settings.pageFor( `https://example.com/${ end }` ) );
  const { owner, repo } = SETTINGS;
  assertEqual( shows( '' ), [ owner, '', '' ] );
  assertEqual( shows( '?show=orgs' ), [ owner, '', '' ] );
  assertEqual( shows( '#blog/README.md' ), [ owner, repo, 'HEAD' ] );
  assertEqual( shows( '?repo=pages' ), [ owner, 'pages', '' ] );
  assertEqual( shows( '?repo=pages&branch=devel#docs/x.md' ), [ owner, 'pages', 'devel' ] );
  assertEqual( shows( '?owner=nasa' ), [ 'nasa', '', '' ] );
  assertEqual( shows( '?owner=nasa&repo=fprime&branch=devel#docs/x.md' ), [ 'nasa', 'fprime', 'devel' ] );
} );

test( 'welcome: the home repo\'s README opens first, with the commits a click away', () => atHome( {}, ( page ) => {
  assertEqual( page.askedRaw, 'https://raw.githubusercontent.com/someone/someone.github.io/HEAD/README.md' );
  assertEqual( page.find( '.activity h1' ).textContent, 'Hello' );
  assertEqual( commitSearch( page ), '', 'commits were asked for:' );
  assertEqual( activityLinks( page ), [ [ 'Welcome', '' ], [ 'Commits', '?show=commits' ], [ 'Issues + PRs', '?show=issues' ] ] );
}, { readme: '# Hello' } ) );

test( 'welcome: links to files open them on the Repo page, and other links are left alone', () => atHome( {}, ( page ) => {
  const links = [ ...page.find( '.activity .markdown-body' ).querySelectorAll( 'a' ) ];
  assertEqual( Router.parse( links[ 0 ].href ), { owner: 'someone', repo: 'someone.github.io', branch: 'HEAD', path: 'blog/two chairs.md', heading: 'end' } );
  assertEqual( links[ 1 ].href, 'https://example.com/' );
  const before = location.href;
  links[ 2 ].click();
  assertEqual( location.href, before, 'a heading link changed the address:' );
}, { readme: '# Top\n[a](blog/two%20chairs.md#end) [b](https://example.com/) [c](#top)' } ) );

test( 'welcome: without a README, the commits show and nothing offers a welcome', () => atHome( {}, ( page ) => {
  assert( commitSearch( page ), 'no commits' );
  assertEqual( activityLinks( page ).map( ( [ label ] ) => label ), [ 'Commits', 'Issues + PRs' ] );
} ) );

test( 'welcome: without a home repo, the README from the account\'s GitHub page takes its place', async () => {
  const only = ( end ) => ( { readme: ( url ) => ( url.endsWith( end ) ? '# Profile' : '' ) } );
  const isShown = ( page ) => assertEqual( [ page.find( '.activity h1' )?.textContent, activityLinks( page ).length ], [ 'Profile', 3 ] );
  await atHome( {}, isShown, only( '/someone/someone/HEAD/README.md' ) );
  await withAccount( withPeople( 1 ), isShown, 'club', null, only( '/club/.github/HEAD/profile/README.md' ).readme );
} );

test( 'types: choosing on one side keeps the other', () => atHome( {}, ( page ) => {
  assertEqual( labelOf( page.find( '.fold.open h2 a' ) ), 'Organizations' );
  assertEqual( page.find( '.activity h2' ).textContent, 'Commits' );
  assertEqual( activityLinks( page ), [ [ 'Welcome', '?show=orgs' ], [ 'Commits', '?show=orgs+commits' ], [ 'Issues + PRs', '?show=orgs+issues' ] ] );
}, { show: 'orgs commits', readme: '# Hello' } ) );

test( 'settings: featured repos come first, hidden ones are left out of the list and the count', () => atHome( { featured: [ 'Alpha' ], hiddenRepos: [ 'beta' ] }, ( page ) => {
  assertEqual( page.names(), [ 'alpha', 'gamma' ] );
  assertEqual( page.find( '.collections .mark' ).textContent, 'featured' );
  assertEqual( page.find( '.fold.open .fold-count' ).textContent, '2' );
} ) );

test( 'settings: organizations adds the ones GitHub doesn\'t show, in their place and once each', async () => {
  const organizations = [ 'my-club', 'CLUB', '<b>' ];
  await withSettings( { owner: 'someone', organizations }, () => withAccount( withOrgs, ( page ) => {
    assertEqual( page.names(), [ 'Club', 'my-club', 'zeta' ] );
    assertEqual( page.find( '.fold.open .fold-count' ).textContent, '3' );
  }, 'someone', 'orgs' ) );
  await withSettings( { owner: 'other', organizations }, () => withAccount( withOrgs, ( page ) => assertEqual( page.names(), [ 'Club', 'zeta' ], 'a guest\'s list:' ), 'someone', 'orgs' ) );
  await withSettings( { owner: 'club', organizations }, () => withAccount( withPeople( 1 ), ( page ) => assertEqual( page.names(), [ 'person0' ] ), 'club', 'people' ) );
} );

test( 'settings: they don\'t touch someone else\'s repos', () => withSettings( { featured: [ 'alpha' ], hiddenRepos: [ 'beta' ] }, () => withAccount( normal, ( page ) => {
  assertEqual( page.names(), [ 'gamma', 'beta', 'alpha' ] );
} ) ) );

test( 'settings: show chooses the types', () => atHome( { show: [ 'repos', 'commits' ] }, ( page ) => {
  assertEqual( page.askedRaw, undefined );
  assertEqual( [ typeLinks( page ).length, activityLinks( page ).length ], [ 1, 0 ] );
}, { readme: '# Hello' } ) );

test( 'home: the owner\'s own address is the bare page, and only About asks for an unknown owner', async () => {
  await atHome( {}, ( page ) => {
    assertEqual( new URL( Shell.pageUrl( 'SomeOne' ) ).search, '' );
    assert( page.find( '.profile' ).hidden, 'the front page shows a profile' );
    Shell.openPanel( 'about' );
    assert( ! page.find( '.panel .notice' ), 'asks for the owner it knows' );
  } );
  await atHome( { known: false }, ( page ) => {
    assert( ! page.find( '.notice' ), 'the page itself asks' );
    Shell.openPanel( 'about' );
    assert( page.find( '.panel .notice' ), 'no word about the missing owner' );
  } );
} );

test( 'header: the owner\'s full name, unless the settings or GitHub say otherwise', async () => {
  const shown = ( page ) => [ page.find( '.brand' ).textContent, document.title ];
  await atHome( {}, ( page ) => assertEqual( shown( page ), [ 'Some One', 'Some One' ] ) );
  await atHome( { appName: 'My name' }, ( page ) => assertEqual( shown( page ), [ 'My name', 'My name' ] ) );
  await withSettings( { owner: 'someone' }, () => withAccount( ( url ) => isSearch( url ) ? normal( url ) : [ 200, { ...fakeProfile, name: null } ],
    ( page ) => assertEqual( shown( page ), [ 'someone', 'someone' ] ) ) );
} );

test( 'header: the description follows the owner\'s name, and stays when a guest is on show', async () => {
  const subtitle = ( page ) => page.find( '.app-header .subtitle' ).textContent;
  await atHome( {}, ( page ) => assertEqual( subtitle( page ), 'Makes things' ) );
  await atHome( { description: 'My words' }, ( page ) => assertEqual( subtitle( page ), 'My words' ) );
  await withSettings( { owner: 'other' }, () => withAccount( normal, ( page ) => {
    assertEqual( subtitle( page ), '', 'the guest\'s description is in the header:' );
    Saved.write( 'profile:other', { about: 'Owner here' } );
    Shell.showOwner();
    assertEqual( subtitle( page ), 'Owner here' );
  } ) );
} );

// ── Trying GubGub without installing it ──

test( 'trying: the name in the hash wins over the file, and the file\'s settings stay behind', () => {
  const block = { owner: 'a', repo: 'b', appName: 'A', featured: [ 'x' ], storagePrefix: 'p' };
  const read = ( href ) => Settings.read( block, href );
  for ( const end of [ '#owner=nasa', '?for=nasa', '?for=nasa&owner=b&repo=c#x.md' ] ) {
    const { owner, repo, trying, appName, featured, storagePrefix } = read( `https://theo-armour.github.io/${ end }` );
    assertEqual( [ owner, repo, trying, appName, featured, storagePrefix ], [ 'nasa', 'nasa.github.io', 'nasa', undefined, [], 'p' ], `${ end }:` );
  }
  assertEqual( [ '', '#owner=', '?for=%3Cb%3E', '#blog/owner=nasa.md' ].map( ( end ) => read( `https://example.com/${ end }` ).owner ), [ 'a', 'a', 'a', 'a' ] );
} );

test( 'trying: addresses typed by hand are understood, and good ones are left alone', () => {
  const tidy = ( end ) => Settings.tidy( `file:///C:/index.html${ end }` ).replace( 'file:///C:/index.html', '' );
  for ( const end of [ '#owner=nasa', '#Owner=nasa', '#?owner=nasa', '#for=nasa', '#?for=nasa', '?#owner=nasa', '#owner=@nasa', '#owner=%20nasa', '#owner=nasa/', '#owner=https://github.com/nasa', '?for=a#owner=nasa' ] ) {
    assertEqual( tidy( end ), '?for=nasa', `${ end }:` );
  }
  for ( const end of [ '?for=nasa?owner=b', '#owner=nasa?owner=b', '#owner=nasa&owner=b' ] ) { assertEqual( tidy( end ), '?for=nasa&owner=b', `${ end }:` ); }
  assertEqual( tidy( '?owner=b?show=people#x.md' ), '?owner=b&show=people#x.md' );
  for ( const end of [ '', '#blog/README.md', '?owner=b', '?for=nasa&owner=b&repo=c#x%20y.md#top' ] ) { assertEqual( tidy( end ), end ); }
  assertEqual( tidy( '#owner=%3Cb%3E' ), '' );
} );

test( 'trying: every link carries the name along, and About can stop it', () => atHome( { trying: 'someone' }, ( page ) => {
  const params = ( href ) => new URL( href ).search;
  assertEqual( params( page.find( '.brand' ).href ), '?for=someone' );
  assertEqual( params( Shell.pageUrl( 'nasa' ) ), '?for=someone&owner=nasa' );
  assertEqual( params( repoLink( page, 'alpha' ).href ), '?for=someone&owner=Someone&repo=alpha&branch=main' );
  assertEqual( page.find( '.icon-link' ).href, 'https://github.com/someone' );
  Shell.openPanel( 'about' );
  assertEqual( params( page.find( '.panel .notice a' ).href ), '' );
} ) );

// ── Looking through the repos ──

const repoLink = ( page, name ) => page.find( `[data-repo="Someone/${ name }"]` );
const previewed = ( page ) => page.find( '.activity .list-tools h2' )?.textContent;

test( 'preview: a click on a repo shows its README beside the list, and a button opens its files', () => atHome( {}, async ( page ) => {
  const before = location.href;
  repoLink( page, 'alpha' ).click();
  await waitFor( () => previewed( page ) === 'alpha' );
  assertEqual( page.find( '.activity h1' ).textContent, 'Hello' );
  assertEqual( Router.parse( page.find( '.activity .primary' ).href ).repo, 'alpha' );
  assertEqual( location.href, before );
  assert( repoLink( page, 'alpha' ).hasAttribute( 'aria-current' ), 'not marked in the list' );
  assertEqual( page.find( '.activity .types [aria-current]' ), null, 'Welcome is still marked:' );
}, { readme: '# Hello' } ) );

test( 'preview: the arrows go from repo to repo', () => atHome( {}, async ( page ) => {
  repoLink( page, 'gamma' ).focus();
  repoLink( page, 'gamma' ).dispatchEvent( new KeyboardEvent( 'keydown', { key: 'ArrowDown', bubbles: true, cancelable: true } ) );
  await waitFor( () => previewed( page ) === 'beta' );
  assertEqual( document.activeElement, repoLink( page, 'beta' ) );
}, { readme: '# Hello' } ) );

test( 'preview: only the last click counts, and a repo without a README says so', () => atHome( {}, async ( page ) => {
  [ 'gamma', 'alpha', 'beta' ].forEach( ( name ) => repoLink( page, name ).click() );
  await waitFor( () => previewed( page ) === 'beta' );
  assert( page.find( '.activity .pane' ).textContent.includes( 'no README' ), 'no message' );
} ) );

test( 'preview: a private repo is read with the token, through the API', () => atHome( {}, async ( page ) => {
  page.answer = () => [ 200, {} ];
  repoLink( page, 'gamma' ).click();
  await waitFor( () => previewed( page ) === 'gamma' );
  assert( page.asked.includes( 'https://api.github.com/repos/Someone/gamma/contents/README.md' ), page.asked.join( ' ' ) );
} ) );

const orgLink = ( page, name ) => page.find( `[data-org="${ name }"]` );

test( 'preview: a click on an organization shows its Welcome beside the list, and a button opens its page', () => withAccount( withOrgs, async ( page ) => {
  const before = location.href;
  const asked = page.asked.length;
  orgLink( page, 'Club' ).click();
  await waitFor( () => previewed( page ) === 'Club' );
  assertEqual( page.find( '.activity h1' ).textContent, 'Us' );
  assertEqual( Router.parse( page.find( '.activity .primary' ).href ), { owner: 'Club', repo: '', branch: '', path: '', heading: '' } );
  assertEqual( [ location.href, page.asked.length ], [ before, asked ], 'the address, or requests that count:' );
  assert( orgLink( page, 'Club' ).hasAttribute( 'aria-current' ), 'not marked in the list' );
  orgLink( page, 'Club' ).dispatchEvent( new KeyboardEvent( 'keydown', { key: 'ArrowDown', bubbles: true, cancelable: true } ) );
  await waitFor( () => previewed( page ) === 'zeta' );
  assert( page.find( '.activity .pane' ).textContent.includes( 'organization has no README' ), 'no message' );
}, 'someone', 'orgs', ( url ) => ( url.endsWith( '/Club/.github/HEAD/profile/README.md' ) ? '# Us' : '' ) ) );

test( 'preview: a click on a person shows their Welcome too', () => withAccount( withPeople( 2 ), async ( page ) => {
  page.find( '[data-person=person0]' ).click();
  await waitFor( () => previewed( page ) === 'person0' );
  assertEqual( page.find( '.activity h1' ).textContent, 'Me' );
  assertEqual( Router.parse( page.find( '.activity .primary' ).href ).owner, 'person0' );
  page.find( '[data-person=person1]' ).click();
  await waitFor( () => previewed( page ) === 'person1' );
  assert( page.find( '.activity .pane' ).textContent.includes( 'This person has no README' ), 'no message' );
}, 'club', 'people', ( url ) => ( url.endsWith( '/person0/person0/HEAD/README.md' ) ? '# Me' : '' ) ) );

test( 'columns: dragging the bar resizes the panels, and the width is kept', () => atHome( {}, ( page ) => {
  const original = Shell.save;
  const kept = {};
  Shell.save = ( name, value ) => { kept[ name ] = value; };
  const bar = page.find( '.resizer' );
  bar.setPointerCapture = () => {};
  const { left, width } = page.find( '.columns' ).getBoundingClientRect();
  try {
    bar.dispatchEvent( new PointerEvent( 'pointerdown', { pointerId: 1 } ) );
    bar.dispatchEvent( new PointerEvent( 'pointermove', { clientX: left + width / 4 } ) );
    bar.dispatchEvent( new PointerEvent( 'lostpointercapture' ) );
    bar.dispatchEvent( new PointerEvent( 'pointermove', { clientX: left + width / 2 } ) );
  } finally { Shell.save = original; }
  assert( Math.abs( parseFloat( kept.listWidth ) - 25 ) < 0.5, kept.listWidth );
  assertEqual( page.find( '.columns' ).style.getPropertyValue( '--list-width' ), kept.listWidth, 'still moving after the drop:' );
} ) );
