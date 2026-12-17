// test-updates.js: Stage 8: TooToo's update code, with GubGub's names (no network).

// The markers come from Update, so this file never holds a whole one.
const fakePage = ( title, settings ) => `<!doctype html><title>${ title }</title>\n${ Update.START }: settings -->\n${ settings }\n${ Update.END }\n<p>${ title }</p>`;
const fakeLatest = { release: 'r2', url: 'https://example.com/r2/index.html', notes: 'https://example.com/notes' };

// Runs fn as release r1, with canned answers. fn gets the files it would have downloaded.
const asRelease = async ( fn, newPage = fakePage( 'New', 'fresh' ) ) => {
  const names = [ 'storage', 'request', 'release', 'isMaintainer', 'ownSource', 'save' ];
  const original = Object.fromEntries( names.map( ( name ) => [ name, Update[ name ] ] ) );
  const saved = [];
  Object.assign( Update, {
    storage: () => ( { getItem: () => null, setItem: () => {} } ),
    request: async ( url ) => new Response( url.endsWith( '.json' ) ? JSON.stringify( fakeLatest ) : newPage ),
    release: () => 'r1',
    isMaintainer: () => true,
    ownSource: async () => fakePage( 'Old', 'mine: "café"' ),
    save: async ( blob, name ) => { saved.push( [ name, await blob.text() ] ); },
  } );
  try { await fn( saved ); } finally { Object.assign( Update, original ); state.latest = null; }
};

// The notice on the front page, once it shows.
const noticeOn = async ( page ) => {
  const notice = page.find( '.update-notice' );
  await waitFor( () => ! notice.hidden );
  return notice;
};

test( 'updates: the page has one settings block, and it is GubGub\'s', async () => {
  const text = await ( await fetch( buildMode ? location.href.split( '?' )[ 0 ] : '../src/index.html' ) ).text();
  assert( Update.blockOf( text, 'the page' ).block.includes( 'window.GUBGUB_CONFIG' ), 'another block' );
} );

test( 'updates: a newer release is offered, and the new file keeps this page\'s settings', () => asRelease( ( saved ) => atHome( {}, async ( page ) => {
  const notice = await noticeOn( page );
  assert( notice.textContent.includes( 'GubGub r2 available' ) && ! notice.textContent.includes( 'TooToo' ), notice.textContent );
  notice.querySelector( '.primary' ).click();
  await waitFor( () => saved.length );
  const [ name, text ] = saved[ 0 ];
  assertEqual( name, 'index.html' );
  assert( Update.blockOf( text, 'the new file' ).block.includes( 'mine: "café"' ), 'the settings are gone' );
  assert( text.includes( '<p>New</p>' ) && ! text.includes( 'fresh' ), text );
} ) ) );

test( 'updates: when the new file can\'t be built, it says how to do it by hand, in GubGub\'s words', () => asRelease( () => atHome( {}, async ( page ) => {
  const notice = await noticeOn( page );
  notice.querySelector( '.primary' ).click();
  await waitFor( () => notice.textContent.includes( 'by hand' ) && notice.textContent.includes( 'GUBGUB' ) );
} ), 'no block here' ) );

test( 'updates: a setting turns the check off, and a trial never checks', () => {
  const checks = ( block, href ) => Settings.forTooToo( Settings.read( block, href ) ).checkForUpdates;
  assertEqual( [ checks( {}, 'https://a.github.io/' ), checks( { checkForUpdates: false }, 'https://a.github.io/' ), checks( {}, 'https://a.github.io/?for=b' ) ], [ true, false, false ] );
} );

test( 'updates: what a TooToo remembered under the same storagePrefix is never offered', () => asRelease( async () => {
  const kept = { [ `${ CONFIG.storagePrefix }:update` ]: JSON.stringify( { checkedAt: Update.clock(), latest: { release: 'r9', url: 'https://example.com/tootoo' } } ) };
  Update.storage = () => ( { getItem: ( key ) => kept[ key ] ?? null, setItem: ( key, value ) => { kept[ key ] = value; } } );
  assertEqual( ( await Update.check() ).release, 'r2' );
  assertEqual( ( await Update.check() ).release, 'r2', 'from its own memory:' );
} ) );
