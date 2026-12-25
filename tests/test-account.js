// test-account.js: Stages 2 and 3, the Account page. GitHub's answers are canned, and saved copies go to a fake storage.

const fakeRepo = ( name, extra = {} ) => ( {
  name, owner: { login: 'Someone', type: 'User', avatar_url: 'data:,' }, default_branch: 'main', description: '', language: 'HTML',
  stargazers_count: 0, pushed_at: '2026-12-01T12:00:00Z', fork: false, archived: false, private: false, ...extra,
} );
const fakeProfile = { login: 'Someone', type: 'User', avatar_url: 'data:,', name: 'Some One', bio: 'Makes things', blog: 'example.com',
  location: null, public_repos: 3, public_gists: 0, followers: 7 };
const threeRepos = { total_count: 3, items: [
  fakeRepo( 'beta', { pushed_at: '2026-12-10T12:00:00Z', stargazers_count: 5, fork: true } ),
  fakeRepo( 'alpha', { pushed_at: '2026-11-01T12:00:00Z', stargazers_count: 9, description: 'Old notes' } ),
  fakeRepo( 'gamma', { pushed_at: '2026-12-15T12:00:00Z', archived: true, private: true, default_branch: 'trunk' } ),
] };

// answer( url ) → [ status, body, headers ]. fn gets a page to work with; `open()` loads the account (again).
const withAccount = async ( answer, fn, owner = 'someone', show = null, readme = '' ) => {
  const original = { request: GitHub.request, storage: GitHub.storage, saved: Saved.storage, now: Saved.now, go: AccountView.go, setAddress: AccountView.setAddress };
  const kept = new Map();
  const page = { readme, asked: [], clock: Date.parse( '2026-12-16T12:00:00' ), kept };
  GitHub.storage = () => ( { getItem: () => null, setItem: () => {}, removeItem: () => {} } );
  Saved.storage = () => ( { getItem: ( key ) => kept.get( key ) ?? null, setItem: ( key, value ) => kept.set( key, value ), removeItem: ( key ) => kept.delete( key ) } );
  Saved.now = () => page.clock;
  GitHub.request = async ( url ) => {
    if ( /^https:\/\/(raw|gist)\.githubusercontent/.test( url ) ) {    // free
      page.askedRaw = url;
      const text = typeof page.readme === 'function' ? page.readme( url ) : page.readme;
      return new Response( text, { status: text ? 200 : 404 } );
    }
    page.asked.push( url );
    const [ status, body, headers ] = page.answer( url );
    return new Response( JSON.stringify( body ), { status, headers } );
  };
  page.answer = answer;
  AccountView.go = ( url ) => { page.wentTo = url; };
  AccountView.setAddress = ( url ) => { page.address = url; };
  const box = document.createElement( 'div' );
  document.body.append( box );
  page.find = ( selector ) => box.querySelector( selector );
  page.element = () => box;
  page.names = () => [ ...box.querySelectorAll( '.collections .item-name' ) ].map( ( link ) => link.textContent );
  page.open = async () => {
    if ( box.innerHTML ) { AccountView.unmount(); }
    page.asked.length = 0;
    page.wentTo = '';
    await AccountView.mount( box, { owner, show } );
  };
  try { await page.open(); await fn( page ); } finally {
    AccountView.unmount();
    box.remove();
    Object.assign( GitHub, { request: original.request, storage: original.storage } );
    Object.assign( Saved, { storage: original.saved, now: original.now } );
    Object.assign( AccountView, { go: original.go, setAddress: original.setAddress } );
  }
};

const isSearch = ( url ) => url.includes( '/search/' );
const isCommits = ( url ) => url.includes( '/search/commits' );
const fakeCommit = ( sha, repo, date, message, login = 'Someone' ) => ( { sha, author: login ? { login } : null,
  commit: { message, author: { name: 'No Login' }, committer: { date } }, repository: { full_name: repo, private: false } } );
// Dates without a zone are this computer's own, so the days are the same wherever the tests run.
const fourCommits = { total_count: 500, items: [
  fakeCommit( 'a1', 'Someone/alpha', '2026-12-16T09:00:00', 'Third\n\nDetails' ),
  fakeCommit( 'b1', 'club/site', '2026-12-16T08:00:00', 'Fix the club page' ),
  fakeCommit( 'a2', 'Someone/alpha', '2026-12-16T07:00:00', 'Second' ),
  fakeCommit( 'a3', 'Someone/alpha', '2026-12-15T23:00:00', 'First', '' ),
] };
const searchAnswer = ( url, repos = threeRepos ) => ( isCommits( url ) ? fourCommits : repos );
// The two requests that find out which buttons to show. Someone has nothing there.
const isLook = ( url ) => /\/(orgs|members|projectsV2)\?/.test( url );
const normal = ( url ) => [ 200, isSearch( url ) ? searchAnswer( url ) : isLook( url ) ? [] : fakeProfile ];
const type = ( input, value, event = 'input' ) => { input.value = value; input.dispatchEvent( new Event( event ) ); };

test( 'account: shows who it is and their repos, newest push first, for three counted requests', () => withAccount( normal, ( page ) => {
  assertEqual( page.find( '.profile h1' ).textContent, 'Some One' );
  assertEqual( [ page.find( '.profile a' ).href, page.find( '.profile h1 a' ).href ], [ 'https://github.com/Someone', 'https://example.com/' ], 'the picture, then the name:' );
  assertEqual( page.find( '.profile' ).querySelectorAll( 'a' ).length, 2, 'links:' );
  assertEqual( page.names(), [ 'gamma', 'beta', 'alpha' ] );
  assertEqual( page.asked.filter( ( url ) => ! isSearch( url ) ).length, 3, 'counted requests:' );
  assertEqual( page.asked.length, 5 );
} ) );

test( 'account: the profile is one line, with a long description cut short', () => withAccount( ( url ) => ( url.endsWith( '/users/someone' ) ? [ 200, { ...fakeProfile, bio: 'long '.repeat( 100 ) } ] : normal( url ) ), ( page ) => {
  const about = page.find( '.profile .about' );
  assertEqual( about.title, about.textContent, 'the whole of it, in the tooltip:' );
  const heights = [ page.find( '.profile' ), page.find( '.profile h1' ) ].map( ( each ) => each.getBoundingClientRect().height );
  const hasStyles = getComputedStyle( page.find( '.profile' ) ).display === 'flex';   // only the built page has them
  assert( ! hasStyles || Columns.isNarrow() || heights[ 0 ] < heights[ 1 ] * 2.5, `the profile is ${ heights[ 0 ] } high, and its name ${ heights[ 1 ] }` );
} ) );

test( 'account: without a website, the name leads to the Pages address, if there is a home repo', async () => {
  const withRepo = ( name ) => ( url ) => [ 200, ! isSearch( url ) ? { ...fakeProfile, blog: '' } : searchAnswer( url, { total_count: 1, items: [ fakeRepo( name ) ] } ) ];
  await withAccount( withRepo( 'someone.github.io' ), ( page ) => assertEqual( page.find( '.profile h1 a' ).href, 'https://someone.github.io/' ) );
  await withAccount( withRepo( 'alpha' ), ( page ) => assertEqual( page.find( '.profile h1 a' ), null ) );
} );

test( 'account: a repo link names the branch; forks, archived and private repos are marked', () => withAccount( normal, ( page ) => {
  assertEqual( Router.parse( page.find( '.collections .item-name' ).href ), { owner: 'Someone', repo: 'gamma', branch: 'trunk', path: '', heading: '' } );
  const marks = [ ...document.querySelectorAll( '.collections .item' ) ].map( ( item ) => [ ...item.querySelectorAll( '.mark' ) ].map( ( mark ) => mark.textContent ) );
  assertEqual( marks, [ [ '🔒 private', 'archived' ], [ 'fork' ], [] ] );
} ) );

test( 'account: sorting and filtering', () => withAccount( normal, ( page ) => {
  type( page.find( '.collections .list-sort' ), '1', 'change' );
  assertEqual( page.names(), [ 'alpha', 'beta', 'gamma' ], 'by name:' );
  type( page.find( '.collections .list-sort' ), '2', 'change' );
  assertEqual( page.names(), [ 'alpha', 'beta', 'gamma' ], 'by stars:' );
  type( page.find( '.collections .list-filter' ), 'notes OLD' );
  assertEqual( page.names(), [ 'alpha' ], 'every word, in any order:' );
  assertEqual( page.find( '.fold.open .fold-count' ).textContent, '1 of 3' );
  type( page.find( '.collections .list-filter' ), 'zzz' );
  assertEqual( page.find( '.collections .list' ).textContent, 'Nothing matches the filter.' );
} ) );

test( 'saved copies: free for 10 minutes, then only the searches, and the profile after a day', () => withAccount( normal, async ( page ) => {
  await page.open();
  assertEqual( [ page.asked.length, page.names().length ], [ 0, 3 ], 'again at once:' );
  page.clock += 11 * Saved.minute;
  await page.open();
  assertEqual( page.asked.map( isSearch ), [ true, true ], 'after 11 minutes:' );
  page.clock += 25 * 60 * Saved.minute;
  await page.open();
  assertEqual( page.asked.length, 5, 'after a day:' );
} ) );

test( 'saved copies: the newest are kept, clear removes them, and a full storage breaks nothing', () => withAccount( normal, ( page ) => {
  for ( let i = 0; i < Saved.most + 10; i += 1 ) { page.clock += 1; Saved.write( `repos:n${ i }`, {} ); }
  assertEqual( [ Object.keys( Saved.all() ).length, Saved.read( 'repos:n0' ), Boolean( Saved.read( `REPOS:N${ Saved.most + 9 }` ) ) ], [ Saved.most, null, true ] );
  Saved.clear();
  assertEqual( Saved.all(), {} );
  Saved.storage = () => ( { getItem: () => null, setItem: () => { throw new Error( 'full' ); } } );
  assertEqual( Saved.write( 'x', 1 ).data, 1 );
} ) );

test( 'limits: without the profile, the header uses what the repo list knows, and says why', () => withAccount(
  ( url ) => isSearch( url ) ? normal( url ) : [ 403, {}, { 'x-ratelimit-reset': String( Date.parse( '2026-12-16T12:20:00' ) / 1000 ) } ], ( page ) => {
    assertEqual( page.find( '.profile h1' ).textContent, 'Someone' );
    assert( page.find( '.avatar' ), 'no picture' );
    assert( page.find( '.profile' ).textContent.includes( 'Try again in 20 minutes.' ), page.find( '.profile' ).textContent );
    assertEqual( page.names().length, 3 );
  } ) );

test( 'limits: when a refresh fails, the saved copy stays', () => withAccount( normal, async ( page ) => {
  page.answer = () => [ 403, {} ];
  page.find( '.collections .refresh' ).click();
  await waitFor( () => page.find( '.collections .list-status' ).textContent.includes( '10 searches a minute' ) );
  assertEqual( page.names().length, 3 );
} ) );

test( 'account: an unknown name says so; an impossible one asks GitHub nothing', async () => {
  await withAccount( ( url ) => [ isSearch( url ) ? 422 : 404, {} ], ( page ) => {
    assert( page.find( '.collections .list-status' ).textContent.includes( 'no account called "someone"' ), page.find( '.collections .list-status' ).textContent );
  } );
  await withAccount( normal, ( page ) => {
    assertEqual( page.asked, [] );
    assert( page.find( '.columns' ).textContent.includes( 'no account called' ), page.find( '.columns' ).textContent );
  }, 'a+user:b' );
} );

test( 'account: an account with no public repos says so', () => withAccount( ( url ) => [ 200, isSearch( url ) ? searchAnswer( url, { total_count: 0, items: [] } ) : fakeProfile ],
  ( page ) => assertEqual( page.find( '.collections .list' ).textContent, 'No public repos.' ) ) );

test( 'account: more than 100 repos load a page at a time', () => {
  const many = ( from, count ) => Array.from( { length: count }, ( _, i ) => fakeRepo( `r${ from + i }` ) );
  return withAccount( ( url ) => [ 200, ! isSearch( url ) ? fakeProfile
    : searchAnswer( url, { total_count: 130, items: url.endsWith( '&page=2' ) ? many( 100, 30 ) : many( 0, 100 ) } ) ], async ( page ) => {
    assertEqual( page.find( '.collections .list-more' ).textContent, 'Load more (100 of 130 so far)' );
    page.find( '.collections .list-more' ).click();
    await waitFor( () => page.names().length === 130 );
    assert( page.find( '.collections .list-more' ).hidden, 'the button is still there' );
  } );
} );

test( 'account: what GitHub sends is shown as text, and only web addresses become links', () => withAccount( ( url ) => [ 200, isSearch( url )
  ? isCommits( url ) ? { items: [ fakeCommit( '"><b>', 'a/<b>', '2026-12-16T09:00:00', '<img src=x>', '<i>' ) ] }
    : { total_count: 1, items: [ fakeRepo( '<img src=x>', { description: '<b>hi</b>', language: '<i>' } ) ] }
  : { ...fakeProfile, name: '<b>x</b>', bio: '<script>', location: '<u>', blog: 'javascript:alert(1)' } ], ( page ) => {
  assertEqual( document.querySelectorAll( '.account :is( b, i, u, script ), .list img' ).length, 0 );
  assert( ! [ ...document.querySelectorAll( '.account a' ) ].some( ( link ) => link.protocol === 'javascript:' ), 'a script link' );
} ) );

test( 'repos: when a push happened', () => {
  const now = new Date( 2026, 11, 16, 1 );
  const ago = ( ...day ) => Repos.ago( new Date( ...day ).toISOString(), now );
  assertEqual( [ ago( 2026, 11, 16, 0 ), ago( 2026, 11, 15, 23 ), ago( 2026, 11, 11 ), ago( 2026, 8, 1 ), ago( 2023, 8, 1 ), Repos.ago( '', now ) ],
    [ 'today', 'yesterday', '5 days ago', '3 months ago', '3 years ago', 'never pushed' ] );
} );

// ── Activity: commits ──

const commitSearch = ( page ) => page.asked.find( isCommits ) || '';

test( 'commits: grouped by day, then repo, newest first, with other people\'s repos too', () => withAccount( normal, ( page ) => {
  const list = page.find( '.activity .list' );
  assertEqual( [ ...list.querySelectorAll( 'h3' ) ].map( ( day ) => day.textContent ), [ 'Today', 'Yesterday' ] );
  assertEqual( [ ...list.querySelectorAll( '.item' ) ].map( ( item ) => [ item.querySelector( '.item-name' ).textContent,
    ...[ ...item.querySelectorAll( 'li > a' ) ].map( ( link ) => link.textContent ) ] ),
  [ [ 'Someone/alpha', 'Third', 'Second' ], [ 'club/site', 'Fix the club page' ], [ 'Someone/alpha', 'First' ] ] );
  assert( commitSearch( page ).includes( 'q=author:someone&' ), commitSearch( page ) );
} ) );

test( 'commits: the message leads to GitHub, the repo to its page; a name shows only when it isn\'t the account\'s', () => withAccount( normal, ( page ) => {
  const list = page.find( '.activity .list' );
  assertEqual( list.querySelector( 'li > a' ).href, 'https://github.com/Someone/alpha/commit/a1' );
  assertEqual( Router.parse( list.querySelector( '.item-name' ).href ), { owner: 'Someone', repo: 'alpha', branch: 'HEAD', path: '', heading: '' } );
  assertEqual( [ ...list.querySelectorAll( 'li .facts' ) ].map( ( facts ) => facts.textContent.includes( 'No Login' ) ), [ false, false, false, true ] );
  assert( ! list.textContent.includes( 'Someone ·' ), 'the account\'s own name is repeated' );
} ) );

test( 'commits: an organization is searched by its repos over the last 30 days, even without the profile', () => withAccount( ( url ) => {
  if ( ! isSearch( url ) ) { return [ 403, {} ]; }
  return [ 200, isCommits( url ) ? { items: [] } : { total_count: 1, items: [ fakeRepo( 'x', { owner: { login: 'Club', type: 'Organization', avatar_url: 'data:,' } } ) ] } ];
}, ( page ) => {
  assert( commitSearch( page ).includes( 'q=org:club+committer-date:>2026-11-16&' ), commitSearch( page ) );
  assertEqual( page.find( '.activity .list' ).textContent, 'No public commits in the last 30 days.' );
}, 'club' ) );

test( 'commits: an unknown account spends no commit search, and both lists say why', () => withAccount( ( url ) => [ isSearch( url ) ? 422 : 404, {} ], ( page ) => {
  assertEqual( commitSearch( page ), '' );
  assert( page.find( '.activity .list-status' ).textContent.includes( 'no account called "someone"' ), page.find( '.activity .list-status' ).textContent );
} ) );

test( 'commits: when their search fails, the repos still show', () => withAccount( ( url ) => isCommits( url ) ? [ 403, {} ] : normal( url ), ( page ) => {
  assertEqual( page.names().length, 3 );
  assert( page.find( '.activity .list-status' ).textContent.includes( '10 searches a minute' ), page.find( '.activity .list-status' ).textContent );
} ) );

test( 'commits: each list has its own filter', () => withAccount( normal, ( page ) => {
  type( page.find( '.activity .list-filter' ), 'club' );
  assertEqual( page.find( '.activity .list-count' ).textContent, '1 of 4' );
  assertEqual( page.names().length, 3 );
} ) );

test( 'commits: the same message several times in a row is one line', () => withAccount( ( url ) => isCommits( url ) ? [ 200, { items: [
  fakeCommit( 'd', 'Someone/alpha', '2026-12-16T09:30:00', 'Update notes' ),
  fakeCommit( 'c', 'Someone/alpha', '2026-12-16T09:00:00', 'Update notes' ),
  fakeCommit( 'b', 'Someone/alpha', '2026-12-16T08:00:00', 'Other' ),
  fakeCommit( 'a', 'Someone/alpha', '2026-12-16T07:00:00', 'Update notes' ),
] } ] : normal( url ), ( page ) => {
  const lines = [ ...page.find( '.activity .list' ).querySelectorAll( 'li' ) ];
  assertEqual( lines.map( ( line ) => [ line.querySelector( 'a' ).textContent, line.textContent.includes( '× 2' ) ] ),
    [ [ 'Update notes', true ], [ 'Other', false ], [ 'Update notes', false ] ] );
  assert( lines[ 0 ].querySelector( 'a' ).href.endsWith( '/commit/d' ), 'not the newest commit' );
  assertEqual( page.find( '.activity .list-count' ).textContent, '4', 'every commit is still counted:' );
} ) );

test( 'limits: the message offers the token box', () => withAccount( ( url ) => isCommits( url ) ? [ 403, {} ] : normal( url ), ( page ) => {
  page.find( '.activity .open-token' ).click();
  assert( ! page.find( '.panel' ).hidden && page.find( '.panel .token-input' ), 'the token box did not open' );
} ) );

test( 'account: one that exists joins the recent accounts; an unknown one doesn\'t', async () => {
  const original = NameBox.remember;
  const remembered = [];
  NameBox.remember = ( login ) => remembered.push( login );
  try {
    await withAccount( normal, () => {} );
    await withAccount( ( url ) => [ isSearch( url ) ? 422 : 404, {} ], () => {}, 'nobody' );
  } finally { NameBox.remember = original; }
  assertEqual( remembered, [ 'Someone' ] );
} );

// ── Collections: organizations ──

const withOrgs = ( url ) => ( url.includes( '/orgs' )
  ? [ 200, [ { login: 'zeta', avatar_url: 'data:,', description: null }, { login: 'Club', avatar_url: 'data:,', description: '<b>Us</b>' } ] ] : normal( url ) );
const typeLinks = ( page ) => [ ...page.element().querySelectorAll( '.fold:not( [hidden] ) > h2 a' ) ];
const labelOf = ( link ) => link.firstElementChild.textContent;

test( 'organizations: offered before repos', () => withAccount( withOrgs, ( page ) => {
  assertEqual( typeLinks( page ).map( ( link ) => [ labelOf( link ), new URL( link.href ).searchParams.get( 'show' ), link.getAttribute( 'aria-expanded' ) === 'true' ] ),
    [ [ 'Organizations', 'orgs', false ], [ 'Repos', null, true ] ] );
} ) );

test( 'organizations: listed A to Z, each leading to its own Account page', () => withAccount( withOrgs, ( page ) => {
  assertEqual( page.names(), [ 'Club', 'zeta' ] );
  assertEqual( Router.parse( page.find( '.collections .item-name' ).href ), { owner: 'Club', repo: '', branch: '', path: '', heading: '' } );
  assertEqual( page.find( '.collections .item p' ).textContent, '<b>Us</b>' );
  assert( typeLinks( page )[ 0 ].getAttribute( 'aria-expanded' ) === 'true', 'Organizations is not open' );
  assert( commitSearch( page ).includes( 'author:someone' ), 'the commits are missing' );
}, 'someone', 'orgs' ) );

// ── Collections: people ──

// An organization with so many people; GitHub gives them 100 at a time.
const withPeople = ( count ) => ( url ) => {
  if ( isSearch( url ) || url.includes( '/projectsV2' ) ) { return normal( url ); }
  if ( ! url.includes( '/members' ) ) { return [ 200, { ...fakeProfile, type: 'Organization' } ]; }
  const start = ( Number( new URL( url ).searchParams.get( 'page' ) ) - 1 ) * 100;
  return [ 200, Array.from( { length: Math.min( 100, count - start ) }, ( _, i ) => ( { login: `person${ start + i }`, avatar_url: 'data:,' } ) ) ];
};

test( 'people: an organization has them where a person has organizations', () => withAccount( withPeople( 2 ), ( page ) => {
  assertEqual( typeLinks( page ).map( ( link ) => [ labelOf( link ), new URL( link.href ).searchParams.get( 'show' ) ] ), [ [ 'People', 'people' ], [ 'Repos', null ] ] );
}, 'club' ) );

test( 'people: each leads to their own Account page', () => withAccount( withPeople( 2 ), ( page ) => {
  assertEqual( page.names(), [ 'person0', 'person1' ] );
  assertEqual( Router.parse( page.find( '.collections .item-name' ).href ).owner, 'person0' );
  assertEqual( page.find( '.fold.open .fold-count' ).textContent, '2' );
  assert( page.find( '.collections .list-more' ).hidden, 'offers more than there are' );
}, 'club', 'people' ) );

test( 'people: a full page offers more, and the next one ends it', () => withAccount( withPeople( 130 ), async ( page ) => {
  const more = page.find( '.collections .list-more' );
  assertEqual( [ page.find( '.fold.open .fold-count' ).textContent, more.textContent ], [ '100+', 'Load more (100 so far)' ] );
  more.click();
  await waitFor( () => page.names().length === 130 );
  assertEqual( [ page.find( '.fold.open .fold-count' ).textContent, more.hidden ], [ '130', true ] );
}, 'club', 'people' ) );

test( 'people: an organization that shows nobody says so', () => withAccount( withPeople( 0 ), ( page ) => {
  assertEqual( page.find( '.collections .list' ).textContent, 'No public members.' );
}, 'club', 'people' ) );

// ── Narrowing the repos by language and topic ──

const fiveRepos = { total_count: 5, items: [
  fakeRepo( 'r1', { language: 'C', topics: [ 'space' ] } ),
  fakeRepo( 'r2', { language: 'C', topics: [ 'space', 'web' ] } ),
  fakeRepo( 'r3', { language: 'C' } ),
  fakeRepo( 'r4', { language: 'Python', topics: [ '<b>' ] } ),
  fakeRepo( 'r5', { language: null, topics: [ 'web' ] } ),
] };
const withRepos = ( repos, fn ) => withAccount( ( url ) => [ 200, isSearch( url ) ? searchAnswer( url, repos ) : fakeProfile ], fn );
const narrowButtons = ( page ) => [ ...page.find( '.collections .narrow' ).querySelectorAll( 'button' ) ];
const narrowText = ( page ) => narrowButtons( page ).map( ( button ) => button.textContent );
const press = ( page, text ) => narrowButtons( page ).find( ( button ) => button.textContent.startsWith( text ) ).click();

test( 'narrow: a button for each language and topic, the most common first, for no extra request', () => withRepos( fiveRepos, ( page ) => {
  assertEqual( narrowText( page ), [ 'C 3', 'Python 1', 'space 2', 'web 2', '+1 more' ], 'a topic on one repo is tucked away:' );
  press( page, '+1' );
  assertEqual( narrowText( page ).slice( 2 ), [ 'space 2', 'web 2', '<b> 1', 'fewer' ] );
  assertEqual( page.asked.filter( isSearch ).length, 2 );
} ) );

test( 'narrow: the buttons wait behind one, which says what is chosen', () => withRepos( fiveRepos, ( page ) => {
  const toggle = page.find( '.fold.open .narrow-toggle' );
  const state = () => [ toggle.textContent, page.find( '.collections .narrow' ).hidden ];
  assertEqual( state(), [ 'Narrow', true ] );
  toggle.click();
  press( page, 'C ' );
  press( page, 'space' );
  assertEqual( state(), [ 'Narrow: C, space', false ] );
  toggle.click();
  assertEqual( [ state(), page.names() ], [ [ 'Narrow: C, space', true ], [ 'r1', 'r2' ] ] );
} ) );

test( 'narrow: a language and a topic work together, and a second click undoes one', () => withRepos( fiveRepos, ( page ) => {
  page.find( '.fold.open .narrow-toggle' ).click();
  press( page, 'C ' );
  assertEqual( page.names(), [ 'r1', 'r2', 'r3' ] );
  assertEqual( page.find( '.fold.open .fold-count' ).textContent, '3 of 5' );
  assertEqual( narrowText( page ), [ 'C 3', 'Python 1', 'space 2', '+1 more' ], 'topics are counted among the C repos:' );
  assertEqual( document.activeElement.textContent, 'C 3' );
  press( page, '+1' );
  press( page, 'web' );
  assertEqual( page.names(), [ 'r2' ] );
  press( page, 'C ' );
  assertEqual( page.names(), [ 'r2', 'r5' ] );
} ) );

test( 'narrow: no buttons when they would change nothing', () => withRepos( threeRepos, ( page ) => assertEqual( [ narrowText( page ), page.find( '.fold.open .narrow-toggle' ).hidden ], [ [], true ] ) ) );

test( 'narrow: a long row is cut short until asked for, and says which repos it counted', () => {
  const many = { total_count: 300, items: Array.from( { length: 24 }, ( _, i ) => fakeRepo( `r${ i }`, { topics: [ `t${ i % 12 }` ] } ) ) };
  return withRepos( many, ( page ) => {
    assertEqual( [ narrowButtons( page ).length, narrowText( page )[ 8 ] ], [ 9, '+4 more' ] );
    press( page, '+4' );
    assertEqual( [ narrowButtons( page ).length, narrowText( page )[ 12 ] ], [ 13, 'fewer' ] );
    assert( page.find( '.collections .narrow' ).textContent.includes( 'Counted in the first 24 of 300.' ), 'no word about the rest' );
  } );
} );

// ── One repo: straight to its files ──

const oneRepo = ( extra ) => ( url ) => ( isSearch( url ) ? [ 200, searchAnswer( url, { total_count: 1, items: [ fakeRepo( 'site', { default_branch: 'trunk', ...extra } ) ] } ) ]
  : isLook( url ) ? [ 200, [] ] : [ 200, { ...fakeProfile, public_repos: 1, followers: 1 } ] );

test( 'one repo: a guest\'s account opens on its files, and asks for nothing more', () => withAccount( oneRepo(), async ( page ) => {
  const { owner, repo, branch } = Router.parse( page.wentTo );
  assertEqual( [ owner, repo, branch ], [ 'someone', 'site', 'trunk' ] );
  assert( ! page.asked.some( isLook ), 'asked which buttons to show' );
  await page.open();
  assert( page.wentTo, 'the saved copy didn\'t do it' );
} ) );

test( 'one repo: the way back names a list, and that stays, in good English', () => withAccount( oneRepo(), ( page ) => {
  assertEqual( page.wentTo, '' );
  assertEqual( new URL( Shell.accountUrl( 'someone' ) ).search, '?owner=someone&show=repos' );
  const links = [ ...page.element().querySelectorAll( '.types a, .fold:not( [hidden] ) > h2 a' ) ].map( ( link ) => new URL( link.href ).searchParams.get( 'show' ) );
  assert( links.length && links.every( Boolean ), `a button leads away: ${ JSON.stringify( links ) }` );
  assertEqual( page.find( '.profile p.facts' ).textContent, '1 public repo · 1 follower' );
}, 'someone', 'repos', '# Hello' ) );

test( 'one repo: the owner\'s front page, an empty repo, and two repos all stay', async () => {
  const stays = ( page ) => assertEqual( page.wentTo, '' );
  await withSettings( { owner: 'someone' }, () => withAccount( oneRepo(), stays ) );
  await withAccount( oneRepo( { size: 0 } ), stays );
  await withAccount( normal, stays );
} );

// ── Projects and packages, and which headings show ──

const fakeProject = ( number, title, extra = {} ) => ( { number, title, state: 'open', updated_at: '2026-12-15T12:00:00Z', short_description: null, description: null,
  owner: { login: 'Club', type: 'Organization' }, ...extra } );
const withProjects = ( projects ) => ( url ) => ( url.includes( '/projectsV2' ) ? [ 200, projects ] : withPeople( 0 )( url ) );

test( 'projects: the last updated first, each leading to GitHub', () => withAccount( withProjects( [
  fakeProject( 3, 'Old', { updated_at: '2026-10-01T12:00:00Z', state: 'closed', owner: { login: 'someone', type: 'User' } } ),
  fakeProject( 7, '<b>New</b>', { description: 'First line\r\nMore' } ),
] ), ( page ) => {
  assertEqual( page.names(), [ '<b>New</b>', 'Old' ] );
  assertEqual( [ ...document.querySelectorAll( '.collections .item-name' ) ].map( ( link ) => link.href ),
    [ 'https://github.com/orgs/Club/projects/7', 'https://github.com/users/someone/projects/3' ] );
  assertEqual( page.find( '.collections .item p' ).textContent, 'First line' );
  assertEqual( page.find( '.collections .mark' ).textContent, 'closed' );
}, 'club', 'projects' ) );

test( 'projects: an account without any says so', () => withAccount( withProjects( [] ), ( page ) => {
  assertEqual( page.find( '.collections .list' ).textContent, 'No public projects.' );
}, 'club', 'projects' ) );

test( 'packages: only when the setting asks for it, as a link to GitHub', () => withSettings( { show: [ 'repos', 'packages' ] }, async () => {
  const packages = ( page ) => typeLinks( page ).find( ( link ) => link.textContent.startsWith( 'Packages' ) ).href;
  await withAccount( normal, ( page ) => {
    assertEqual( packages( page ), 'https://github.com/someone?tab=packages' );
    assertEqual( labelOf( page.find( '.fold.open h2 a' ) ), 'Repos' );
  }, 'someone', 'packages' );
  await withAccount( withPeople( 0 ), ( page ) => assertEqual( packages( page ), 'https://github.com/orgs/club/packages' ), 'club' );
} ) );

const buttons = ( page ) => typeLinks( page ).map( labelOf );

test( 'headings: none for what an account doesn\'t have, and the answer is kept for a day', () => withAccount( normal, async ( page ) => {
  assertEqual( buttons( page ), [ 'Repos' ] );
  page.answer = withOrgs;
  page.clock += 23 * 60 * Saved.minute;
  await page.open();
  assert( ! page.asked.some( isLook ), 'asked again within the day' );
  page.clock += 2 * 60 * Saved.minute;
  await page.open();
  assertEqual( buttons( page ), [ 'Organizations', 'Repos' ], 'a day later:' );
} ) );

test( 'headings: Projects shows when there are some, and when GitHub doesn\'t say', async () => {
  await withAccount( withProjects( [ fakeProject( 1, 'Board' ) ] ), ( page ) => assertEqual( buttons( page ), [ 'Repos', 'Projects' ] ), 'club' );
  await withAccount( ( url ) => ( isLook( url ) ? [ 403, {} ] : normal( url ) ), ( page ) => assertEqual( buttons( page ), [ 'Organizations', 'Repos', 'Projects' ] ) );
} );

test( 'projects: when the token can\'t see them and the 60 are used up, it says so, and there is no button', () => withAccount( normal, async ( page ) => {
  const { request } = GitHub;
  GitHub.storage = () => ( { getItem: () => 'secret' } );
  GitHub.request = ( url, options ) => ( ! url.includes( '/projectsV2' ) ? request( url, options )
    : Promise.resolve( options.headers.Authorization ? new Response( '{}', { status: 404 } )
      : new Response( '{}', { status: 403, headers: { 'x-ratelimit-reset': String( page.clock / 1000 + 12 * 60 ) } } ) ) );
  Saved.clear();
  page.answer = withOrgs;
  await page.open();
  assertEqual( buttons( page ), [ 'Organizations', 'Repos' ] );
  const error = await AccountApi.projects( 'someone' ).catch( ( reason ) => reason );
  assertEqual( error.message, 'Your token can\'t see projects, so GubGub asked without it, and that limit of 60 an hour is used up. Try again in 12 minutes.' );
  assertEqual( error.needsToken, false );
} ) );

test( 'headings: an address that names an empty list still shows it, with the way back to repos', () => withAccount( withProjects( [] ),
  ( page ) => assertEqual( buttons( page ), [ 'Repos', 'Projects' ] ), 'club', 'projects' ) );

test( 'headings: the owner\'s organizations setting is enough for Organizations', () => withSettings( { owner: 'someone', organizations: [ 'my-club' ] },
  () => withAccount( normal, ( page ) => assertEqual( buttons( page ), [ 'Organizations', 'Repos' ] ) ) ) );

test( 'projects: a token that can\'t see them is left out the second time', () => withAccount( withProjects( [ fakeProject( 1, 'Board' ) ] ), async ( page ) => {
  const { request, storage } = GitHub;
  const sent = [];
  GitHub.storage = () => ( { getItem: () => 'secret' } );
  GitHub.request = ( url, options ) => {
    const token = Boolean( options.headers.Authorization );
    sent.push( token );
    return token ? Promise.resolve( new Response( '{}', { status: 404 } ) ) : request( url, options );
  };
  try { assertEqual( ( await AccountApi.projects( 'club' ) ).map( ( project ) => project.title ), [ 'Board' ] ); } finally { Object.assign( GitHub, { request, storage } ); }
  assertEqual( sent, [ true, false ] );
}, 'club' ) );

// ── The accordion ──

const fold = ( page, name ) => page.find( `.fold[data-type=${ name }]` );
const countIn = ( page, name ) => fold( page, name ).querySelector( '.fold-count' ).textContent;

test( 'accordion: every heading has its count at the start, for no extra request', () => withAccount( withOrgs, ( page ) => {
  assertEqual( [ countIn( page, 'orgs' ), countIn( page, 'repos' ) ], [ '2', '3' ] );
  assertEqual( page.asked.filter( ( url ) => ! isSearch( url ) ).length, 3, 'counted requests:' );
} ) );

test( 'accordion: opening one closes the other, in place, and changes the address', () => withAccount( withOrgs, async ( page ) => {
  const asked = page.asked.length;
  type( page.find( '.fold.open .list-filter' ), 'notes' );
  assertEqual( countIn( page, 'repos' ), '1 of 3' );
  fold( page, 'orgs' ).querySelector( 'h2 a' ).click();
  await waitFor( () => page.names().includes( 'Club' ) );
  const open = () => [ ...page.element().querySelectorAll( '.fold.open' ) ].map( ( each ) => each.dataset.type );
  assertEqual( [ open(), fold( page, 'repos' ).querySelector( '.pane' ).hidden, countIn( page, 'repos' ) ], [ [ 'orgs' ], true, '3' ] );
  assertEqual( new URL( page.address ).searchParams.get( 'show' ), 'orgs' );
  assertEqual( page.asked.length, asked, 'requests:' );
  fold( page, 'repos' ).querySelector( 'h2 a' ).click();
  assertEqual( [ open(), new URL( page.address ).searchParams.get( 'show' ), countIn( page, 'repos' ) ], [ [ 'repos' ], null, '1 of 3' ], 'back, with its filter:' );
  fold( page, 'repos' ).querySelector( 'h2 a' ).click();
  assertEqual( open(), [ 'repos' ], 'one is always open:' );
} ) );

test( 'accordion: what is on show at the right stays when another section opens', () => withAccount( withOrgs, async ( page ) => {
  page.find( '[data-repo="Someone/alpha"]' ).click();
  await waitFor( () => page.find( '.activity .list-tools h2' )?.textContent === 'alpha' );
  fold( page, 'orgs' ).querySelector( 'h2 a' ).click();
  await waitFor( () => page.names().includes( 'Club' ) );
  assertEqual( page.find( '.activity .list-tools h2' ).textContent, 'alpha' );
}, 'someone', null, '# Hello' ) );

// ── Gists ──

const fakeGist = ( id, description, names, extra = {} ) => ( { id, description, html_url: `https://gist.github.com/someone/${ id }`, updated_at: '2026-12-01T12:00:00Z',
  files: Object.fromEntries( names.map( ( name ) => [ name, { filename: name, raw_url: `https://gist.githubusercontent.com/someone/${ id }/raw/${ name }`, size: 9, language: null } ] ) ), ...extra } );
const withGists = ( gists, count = gists.length ) => ( url ) => ( url.includes( '/gists?' ) ? [ 200, gists ]
  : url.endsWith( '/users/someone' ) ? [ 200, { ...fakeProfile, public_gists: count } ] : normal( url ) );
const twoGists = [ fakeGist( 'g1', '', [ 'old.txt' ] ), fakeGist( 'g2', '<b>Notes</b>', [ 'one.md', 'two.txt' ], { updated_at: '2026-12-10T12:00:00Z' } ) ];
const gistFiles = ( url ) => ( url.endsWith( 'one.md' ) ? '# One\n[a](two.txt) [b](#one)' : url.endsWith( '.txt' ) ? `text of ${ url.split( '/' ).pop() }` : '' );

test( 'gists: a heading with the profile\'s count, for no extra request, and none without gists or for an organization', async () => {
  await withAccount( withGists( twoGists ), ( page ) => {
    assertEqual( [ buttons( page ), countIn( page, 'gists' ) ], [ [ 'Repos', 'Gists' ], '2' ] );
    assert( ! page.asked.some( ( url ) => url.includes( '/gists' ) ), 'asked for the gists' );
  } );
  await withAccount( withGists( [] ), ( page ) => assertEqual( buttons( page ), [ 'Repos' ] ) );
  await withAccount( withPeople( 0 ), ( page ) => assertEqual( buttons( page ), [ 'Repos' ] ), 'club' );
} );

test( 'gists: the last updated first, named by description or else the first file', () => withAccount( withGists( twoGists ), ( page ) => {
  assertEqual( page.names(), [ '<b>Notes</b>', 'old.txt' ] );
  assertEqual( [ ...page.element().querySelectorAll( '.fold.open .item p' ) ].map( ( each ) => each.textContent ), [ 'one.md, two.txt' ] );
  type( page.find( '.fold.open .list-filter' ), 'two' );
  assertEqual( page.names(), [ '<b>Notes</b>' ], 'by a file\'s name:' );
}, 'someone', 'gists' ) );

test( 'gists: a click shows the first file beside the list, and a button for each file', () => withAccount( withGists( twoGists ), async ( page ) => {
  const asked = page.asked.length;
  page.find( '[data-gist=g2]' ).click();
  await waitFor( () => page.find( '.activity .gist-file h1' )?.textContent === 'One' );
  assertEqual( page.find( '.activity .list-tools h2' ).textContent, '<b>Notes</b>' );
  assertEqual( page.find( '.activity .list-tools a' ).href, 'https://gist.github.com/someone/g2' );
  assertEqual( page.find( '.gist-file a' ).href, 'https://gist.github.com/someone/g2', 'a link to another file:' );
  const files = [ ...page.element().querySelectorAll( '.activity [data-file] button, .activity button[data-file]' ) ];
  assertEqual( files.map( ( each ) => [ each.textContent, each.getAttribute( 'aria-pressed' ) ] ), [ [ 'one.md', 'true' ], [ 'two.txt', 'false' ] ] );
  files[ 1 ].click();
  await waitFor( () => page.find( '.gist-file' ).textContent === 'text of two.txt' );
  assertEqual( page.asked.length, asked, 'requests that count:' );
  page.find( '[data-gist=g1]' ).click();
  await waitFor( () => page.find( '.gist-file' ).textContent === 'text of old.txt' );
  assertEqual( page.element().querySelectorAll( '.activity button[data-file]' ).length, 0, 'buttons for one file:' );
}, 'someone', 'gists', gistFiles ) );

test( 'gists: more than 100 say how many, and load a page at a time', () => {
  const many = ( count, from ) => Array.from( { length: count }, ( _, i ) => fakeGist( `x${ from + i }`, '', [ `f${ from + i }` ] ) );
  return withAccount( ( url ) => ( url.includes( '/gists?' ) ? [ 200, url.endsWith( '&page=2' ) ? many( 30, 100 ) : many( 100, 0 ) ] : withGists( [], 130 )( url ) ), async ( page ) => {
    await page.open();   // now the profile is known
    page.find( '.fold.open .refresh' ).click();
    await waitFor( () => countIn( page, 'gists' ) === '100 of 130' );
    page.find( '.fold.open .list-more' ).click();
    await waitFor( () => page.names().length === 130 );
    assert( page.find( '.fold.open .list-more' ).hidden, 'the button is still there' );
  }, 'someone', 'gists' );
} );

// ── Activity: issues and pull requests ──

const fakeIssue = ( number, repo, date, title, extra = {} ) => ( { number, title, state: 'open', comments: 0, draft: false, user: { login: 'Someone' }, updated_at: date,
  repository_url: `https://api.github.com/repos/${ repo }`, html_url: `https://github.com/${ repo }/issues/${ number }`, ...extra } );
const fourIssues = { total_count: 130, items: [
  fakeIssue( 4, 'club/site', '2026-12-16T09:00:00', '<b>Leak</b>', { comments: 1 } ),
  fakeIssue( 3, 'Someone/alpha', '2026-12-16T08:00:00', 'Fix the roof', { state: 'closed', pull_request: { merged_at: '2026-12-16T08:00:00' } } ),
  fakeIssue( 2, 'Someone/alpha', '2026-12-15T08:00:00', 'Try a door', { draft: true, pull_request: { merged_at: null }, user: { login: 'other' } } ),
  fakeIssue( 1, 'Someone/alpha', '2026-12-15T07:00:00', 'Old', { state: 'closed', user: null } ),
] };
const withIssues = ( base = normal ) => ( url ) => ( url.includes( '/search/issues' ) ? [ 200, fourIssues ] : base( url ) );
const issueSearch = ( page ) => page.asked.find( ( url ) => url.includes( '/search/issues' ) ) || '';

test( 'issues: by day, then repo, with their kind and state, for one search', () => withAccount( withIssues(), ( page ) => {
  const list = page.find( '.activity .list' );
  assert( issueSearch( page ).includes( 'q=author:someone+' ), issueSearch( page ) );
  assertEqual( [ ...list.querySelectorAll( 'h3' ) ].map( ( day ) => day.textContent ), [ 'Today', 'Yesterday' ] );
  assertEqual( [ ...list.querySelectorAll( '.item-name' ) ].map( ( repo ) => repo.textContent ), [ 'club/site', 'Someone/alpha', 'Someone/alpha' ] );
  assertEqual( [ ...list.querySelectorAll( 'li .facts' ) ].map( ( facts ) => facts.textContent ),
    [ 'Open issue #4 · 1 comment', 'Merged pull request #3', 'Draft pull request #2 · other', 'Closed issue #1' ] );
  assertEqual( [ list.querySelector( 'li a' ).textContent, list.querySelector( 'li a' ).href ], [ '<b>Leak</b>', 'https://github.com/club/site/issues/4' ] );
  assertEqual( page.find( '.activity .list-more' ).textContent, 'Load more (4 of 130 so far)' );
  assertEqual( commitSearch( page ), '', 'commits were asked for:' );
}, 'someone', 'issues' ) );

test( 'issues: Narrow picks a kind and a state', () => withAccount( withIssues(), ( page ) => {
  const pick = ( value ) => page.find( `.activity .narrow [data-value="${ value }"]` ).click();
  const titles = () => [ ...page.element().querySelectorAll( '.activity li a' ) ].map( ( link ) => link.textContent );
  pick( 'Pull request' );
  assertEqual( titles(), [ 'Fix the roof', 'Try a door' ] );
  pick( 'Merged' );
  assertEqual( [ titles(), page.find( '.activity .narrow-toggle' ).textContent ], [ [ 'Fix the roof' ], 'Narrow: Pull request, Merged' ] );
}, 'someone', 'issues' ) );

test( 'issues: an organization\'s are those in its repos, and nothing asks for them until they are chosen', async () => {
  await withAccount( withIssues( withPeople( 0 ) ), ( page ) => assert( issueSearch( page ).includes( 'q=org:club+' ), issueSearch( page ) ), 'club', 'issues' );
  await withAccount( withIssues(), ( page ) => assertEqual( issueSearch( page ), '' ) );
} );
