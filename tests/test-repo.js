// test-repo.js: Stage 1, the Repo page: GubGub's shell around TooToo's tree and viewer.
// No network except the CDN libraries: the files come from mock-source.js, and GitHub's answers are canned.

// The next time `name` is emitted.
const nextEvent = ( name ) => new Promise( ( resolve ) => {
  const listener = ( detail ) => { Events.off( name, listener ); resolve( detail ); };
  Events.on( name, listener );
} );

// Mounts the Repo page off screen, hands it to the test, then cleans up even when the test fails.
const withRepoPage = async ( fn, { source = MockSource, repo = { owner: 'mock', repo: 'mock-repo', branch: '' } } = {} ) => {
  const box = document.createElement( 'div' );
  box.style.cssText = 'position: absolute; left: -10000px; top: 0; width: 900px; height: 600px;';
  document.body.append( box );
  try {
    await RepoView.mount( box, { source, repo } );
    await fn( ( selector ) => box.querySelector( selector ) );
  } finally {
    RepoView.unmount();
    box.remove();
    history.replaceState( null, '', location.pathname + location.search );
  }
};

// Swaps GitHub's fetch for canned answers: { 'end of the address': body }. Anything else is a 404.
// Gives the test the list of addresses asked for.
const withGitHub = async ( answers, fn ) => {
  const original = { request: GitHub.request, storage: GitHub.storage };
  const asked = [];
  GitHub.storage = () => ( { getItem: () => null, setItem: () => {}, removeItem: () => {} } );
  GitHub.request = async ( url ) => {
    asked.push( url );
    const key = Object.keys( answers ).find( ( ending ) => url.endsWith( ending ) );
    if ( ! key ) { return new Response( '{}', { status: 404 } ); }
    return new Response( typeof answers[ key ] === 'string' ? answers[ key ] : JSON.stringify( answers[ key ] ) );
  };
  try { await fn( asked ); } finally { Object.assign( GitHub, original ); GitHub.cache.clear(); }
};

if ( ! buildMode ) {
  test( 'tests/index.html loads the same src/ scripts as src/index.html, in order', async () => {
    const html = await ( await fetch( '../src/index.html' ) ).text();
    const inApp = [ ...html.matchAll( /<script src="(?!https?:|\/\/)([^"]+)"/g ) ].map( ( m ) => `../src/${ m[ 1 ] }` );
    assertEqual( appScripts, inApp );
  } );
}

if ( buildMode ) {
  test( 'build: nothing points into src/, and the build is stamped', () => {
    const local = [ ...document.querySelectorAll( 'script[src], link[rel=stylesheet]' ) ]
      .map( ( node ) => node.getAttribute( 'src' ) || node.getAttribute( 'href' ) )
      .filter( ( url ) => ! /^https?:/.test( url ) && ! url.includes( '/tests/' ) );
    assertEqual( local, [] );
    assert( /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test( Shell.built() ), `bad stamp "${ Shell.built() }"` );
    assertEqual( Update.release(), buildMode === 'app' ? 'dev' : buildMode.replace( 'releases/', '' ) );
  } );
}

test( 'settings: GubGub keeps its own saved token and preferences, apart from TooToo\'s', () => {
  assertEqual( GitHub.tokenKey(), 'gubgub:githubToken' );
  assert( Shell.key( 'darkMode' ).startsWith( 'gubgub:' ), Shell.key( 'darkMode' ) );
} );

test( 'repo: opens on the README, with the files listed', () => withRepoPage( ( find ) => {
  assertEqual( state.currentPath, 'README.md' );
  assertEqual( find( '.file-body h1' ).textContent, 'Mock repo' );
  assert( find( '.tree-item[data-path="notes.txt"]' ), 'notes.txt is not in the tree' );
} ) );

test( 'repo: a PDF and an image open in the pane', () => withRepoPage( async ( find ) => {
  await Content.open( 'docs/paper.pdf' );
  assert( find( '.file-body .pdf-view' ), 'no PDF frame' );
  await Content.open( 'media/pixel.png' );
  assert( find( '.file-body img' ), 'no image' );
} ) );

test( 'repo: a click in the tree opens that file', () => withRepoPage( async ( find ) => {
  const rendered = nextEvent( 'file-rendered' );
  find( '.tree-item[data-path="notes.txt"]' ).click();
  assertEqual( ( await rendered ).path, 'notes.txt' );
  assertEqual( document.title, `notes.txt · mock-repo · ${ Shell.ownerName() }` );
} ) );

test( 'above the files: the owner leads to the account, the repo to its start, the mark to GitHub', () => withRepoPage( ( find ) => {
  const [ owner, repo ] = [ ...find( '.repo-links' ).querySelectorAll( 'a' ) ].map( ( link ) => Router.parse( link.href ) );
  assertEqual( owner, { owner: 'mock', repo: '', branch: '', path: '', heading: '' } );
  assertEqual( repo, { owner: 'mock', repo: 'mock-repo', branch: '', path: '', heading: '' } );
  assertEqual( find( '.icon-link' ).href, `https://github.com/${ SETTINGS.owner }`, 'the left icon is the owner\'s:' );
  assert( ! find( '.app-header .repo-links' ), 'the header is the owner\'s alone' );
  assertEqual( find( '.repo-links .github-link' ).href, 'https://github.com/mock/mock-repo' );
} ) );

test( 'above the files: names from the address are shown as text, never as HTML', () => withRepoPage( ( find ) => {
  assertEqual( find( '.repo-links' ).textContent.trim().replace( /\s+/g, ' ' ), '<b>x</b> / <img src=x>' );
  assertEqual( find( '.repo-links' ).querySelectorAll( 'b, img' ).length, 0 );
}, { repo: { owner: '<b>x</b>', repo: '<img src=x>', branch: '' } } ) );

test( 'panels: About and the token open, switch, and close with Escape', () => withRepoPage( ( find ) => {
  const panel = find( '.panel' );
  find( '[data-action=about]' ).click();
  assertEqual( panel.querySelector( 'h2' ).textContent, Shell.ownerName() );
  assert( panel.querySelector( '#name-input' ), 'no box to look at someone else' );
  find( '[data-action=token]' ).click();
  assert( panel.querySelector( '.token-input' ), 'no token box' );
  document.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Escape' } ) );
  assert( panel.hidden, 'Escape left the panel open' );
} ) );

test( 'github: opening a repo costs two API requests, and its README comes from the raw site', () => withGitHub( {
  '/repos/someone/thing': { default_branch: 'trunk' },
  '/git/trees/trunk?recursive=1': { tree: [ { path: 'README.md', type: 'blob', size: 7 } ] },
  '/someone/thing/trunk/README.md': '# Thing',
}, ( asked ) => withRepoPage( ( find ) => {
  assertEqual( find( '.file-body h1' ).textContent, 'Thing' );
  assertEqual( asked.filter( ( url ) => url.startsWith( 'https://api.github.com/' ) ).length, 2 );
  assert( asked[ 2 ].startsWith( 'https://raw.githubusercontent.com/' ), asked[ 2 ] );
}, { source: GitHub, repo: { owner: 'someone', repo: 'thing' } } ) ) );

test( 'github: a missing or private repo says so and opens the token box', () => withGitHub( {}, () => withRepoPage( ( find ) => {
  assertEqual( find( '.message' ).textContent, GitHub.messages.private );
  assertEqual( find( '.panel' ).dataset.open, 'token' );
}, { source: GitHub, repo: { owner: 'someone', repo: 'secret' } } ) ) );

test( 'github: when the hourly limit is used up, the Repo page says when it resets', async () => {
  const original = { request: GitHub.request, storage: GitHub.storage };
  GitHub.storage = () => ( { getItem: () => null } );
  GitHub.request = async ( url ) => ( url.endsWith( '/rate_limit' )
    ? new Response( JSON.stringify( { resources: { core: { reset: Math.floor( Date.now() / 1000 ) + 25 * 60 } } } ) )
    : new Response( '{}', { status: 403 } ) );
  try {
    await withRepoPage( ( find ) => {
      assert( /Try again in 2[56] minutes\./.test( find( '.message' ).textContent ), find( '.message' ).textContent );
      assertEqual( find( '.panel' ).dataset.open, 'token' );
    }, { source: GitHub, repo: { owner: 'someone', repo: 'thing' } } );
  } finally { Object.assign( GitHub, original ); }
} );

test( 'about: GubGub can show its own files', () => withRepoPage( ( find ) => {
  find( '[data-action=about]' ).click();
  assert( [ ...find( '.panel' ).querySelectorAll( 'a' ) ].some( ( link ) => Router.parse( link.href ).repo === 'gubgub' ), 'no link' );
} ) );

test( 'limits: the ⚙️ button\'s tooltip shows the requests left, whatever order the answers come in', () => withRepoPage( ( find ) => {
  const original = { latest: Limits.latest, getToken: GitHub.getToken };
  const answer = ( remaining, { url = 'https://api.github.com/users/x', limit = 60, headers = {}, reset = 100 } = {} ) => Limits.read( url, { headers },
    new Response( '', { headers: { 'x-ratelimit-remaining': remaining, 'x-ratelimit-limit': limit, 'x-ratelimit-reset': reset } } ) );
  const shown = () => find( '[data-action=token]' ).title.match( /: (.*) requests/ )[ 1 ];
  try {
    Limits.latest = null;
    GitHub.getToken = () => '';
    answer( 40 );
    answer( 41 );
    answer( 8, { url: 'https://api.github.com/search/commits?q=x' } );
    assertEqual( shown(), '40 of 60' );
    find( '[data-action=token]' ).click();
    assert( find( '.panel' ).textContent.includes( '40 of 60 requests are left until' ), 'not in the token box' );
    answer( 60, { reset: 3700 } );
    assertEqual( shown(), '60 of 60', 'a new hour:' );
    GitHub.getToken = () => 'secret';
    answer( 4990, { limit: 5000, headers: { Authorization: 'token secret' }, reset: 3800 } );
    answer( 9, { reset: 3900 } );
    assertEqual( shown(), `${ ( 4990 ).toLocaleString() } of ${ ( 5000 ).toLocaleString() }`, 'one without the token counted:' );
  } finally { Limits.latest = original.latest; GitHub.getToken = original.getToken; }
} ) );

test( 'settings: hiddenFolders leaves folders out of the owner\'s file lists, not a guest\'s', () => {
  const shows = ( path, query ) => {
    const href = `https://mock.github.io/${ query }`;
    const config = Config.merge( Settings.forTooToo( Settings.read( { hiddenFolders: [ 'images' ] }, href ), href ) );
    return Tree.isVisible( { path, type: 'file' }, config );
  };
  assertEqual( shows( 'Images/a.png', '' ), false, 'the home repo:' );
  assertEqual( shows( 'docs/Images/a.png', '?owner=Mock&repo=pages' ), false, 'another repo of the owner, at any depth:' );
  assertEqual( shows( 'docs/a.png', '' ), true, 'a folder that isn\'t named:' );
  assertEqual( shows( 'Images/a.png', '?owner=nasa&repo=x' ), true, 'a guest\'s repo:' );
  assertEqual( shows( 'Images/a.png', '?for=nasa' ), true, 'someone trying this copy:' );
} );
