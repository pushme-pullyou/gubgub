// test-names.js: the name box, and recent accounts.

// Mounts the name box with its saved settings in memory, and catches where it would go.
const withNameBox = ( recent, fn ) => {
  const original = { load: Shell.load, save: Shell.save, go: NameBox.go };
  const kept = { recent };
  const went = [];
  Object.assign( Shell, { load: ( name ) => kept[ name ] ?? null, save: ( name, value ) => { kept[ name ] = value; } } );
  NameBox.go = ( url ) => went.push( Router.parse( url ) );
  const box = document.createElement( 'div' );
  document.body.append( box );
  NameBox.mount( box );
  const submit = ( text ) => {
    type( box.querySelector( '#name-input' ), text );
    box.querySelector( 'form' ).requestSubmit();
  };
  try { fn( { find: ( selector ) => box.querySelector( selector ), submit, went, kept } ); } finally {
    box.remove();
    Object.assign( Shell, { load: original.load, save: original.save } );
    NameBox.go = original.go;
  }
};

test( 'names: a name opens the account; owner/repo or a GitHub address opens the repo', () => withNameBox( [], ( { submit, went } ) => {
  [ ' nasa ', '@nasa', 'nasa/fprime', 'https://github.com/nasa/fprime/tree/main' ].forEach( submit );
  assertEqual( went.map( ( { owner, repo } ) => [ owner, repo ] ), [ [ 'nasa', '' ], [ 'nasa', '' ], [ 'nasa', 'fprime' ], [ 'nasa', 'fprime' ] ] );
} ) );

test( 'names: an empty or impossible name stays here and says why', () => withNameBox( [], ( { submit, went, find } ) => {
  submit( '' );
  assertEqual( find( '.name-message' ).textContent, 'Type a name first.' );
  submit( 'two words' );
  assert( find( '.name-message' ).textContent.includes( '"two words"' ), find( '.name-message' ).textContent );
  assertEqual( went, [] );
} ) );

test( 'names: the ✕ shows when there is an entry, and deletes it', () => withNameBox( [], ( { find } ) => {
  const clear = find( '.name-clear' );
  assert( clear.hidden, 'the ✕ shows on an empty box' );
  type( find( '#name-input' ), 'nasa' );
  assert( ! clear.hidden, 'no ✕ beside an entry' );
  clear.click();
  assertEqual( [ find( '#name-input' ).value, clear.hidden ], [ '', true ] );
} ) );

test( 'names: the list holds the last 10 accounts, newest first, each once', () => withNameBox( [ 'nasa', 'mrdoob' ], ( { find, kept } ) => {
  assertEqual( [ ...find( 'datalist' ).options ].map( ( option ) => option.value ), [ 'nasa', 'mrdoob' ] );
  NameBox.remember( 'MrDoob' );
  assertEqual( kept.recent, [ 'MrDoob', 'nasa' ] );
  for ( let i = 0; i < 12; i += 1 ) { NameBox.remember( `n${ i }` ); }
  assertEqual( [ kept.recent.length, kept.recent[ 0 ] ], [ 10, 'n11' ] );
} ) );
