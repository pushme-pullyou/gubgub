// list.js: one list on the Account page: filter, sort, saved copy, refresh, load more.
// Activity and Collections each hold one. What is in it comes from its type (SPEC.md §7 "Types").

const List = {

  html: ( type ) => `
    <div class="list-tools">
      <h2>${ type.label }</h2>
      <input class="list-filter" type="search" placeholder="Filter" aria-label="Filter ${ type.label.toLowerCase() }">
      ${ type.sorts ? `<label>Sort <select class="list-sort">${ type.sorts.map( ( sort, i ) => `<option value="${ i }">${ sort.label }</option>` ).join( '' ) }</select></label>` : '' }
      <span class="list-count"></span>
    </div>
    <p class="list-status message" role="status"></p>
    <div class="narrow"></div>
    <div class="list"></div>
    <button type="button" class="list-more" hidden></button>
    ${ type.note ? `<p class="facts">${ type.note }</p>` : '' }`,

  // accountType: a function giving a promise of 'User' or 'Organization', for a type that needs it.
  // onFound: called each time the list has something new to show.
  mount: ( element, { type, owner, accountType, onFound = () => {} } ) => {
    element.innerHTML = List.html( type );
    const find = ( selector ) => element.querySelector( selector );
    const list = { type, owner, accountType, onFound, found: null, error: null,
      filter: find( '.list-filter' ), sort: find( '.list-sort' ), count: find( '.list-count' ),
      status: find( '.list-status' ), body: find( '.list' ), more: find( '.list-more' ) };
    Narrow.mount( list, find( '.narrow' ) );
    list.filter.addEventListener( 'input', () => List.draw( list ) );
    if ( list.sort ) { list.sort.addEventListener( 'change', () => List.draw( list ) ); }
    list.more.addEventListener( 'click', () => List.loadMore( list ) );
    list.status.addEventListener( 'click', ( event ) => { if ( event.target.closest( '.refresh' ) ) { List.load( list, true ); } } );
    return list;
  },

  say: ( list, text, offerToken = false ) => {
    list.status.innerHTML = `${ Shell.escape( text ) }${ offerToken ? ' <button type="button" class="open-token">⚙️ Add a token</button>' : '' }`;
  },

  savedName: ( list ) => `${ list.type.name }:${ list.owner }`,

  // Shows the saved copy at once, and asks GitHub again when it is over 10 minutes old.
  load: async ( list, refresh = false ) => {
    const copy = Saved.read( List.savedName( list ) );
    if ( copy ) { List.show( list, copy ); }
    if ( ! refresh && ! Saved.isOlderThan( copy, 10 ) ) { return; }
    List.say( list, copy ? 'Checking for changes…' : 'Loading…' );
    list.error = null;
    try {
      List.show( list, Saved.write( List.savedName( list ), await list.type.load( list ) ) );
    } catch ( error ) {
      list.error = error;
      List.say( list, copy ? `${ error.message } Showing the copy from ${ List.timeOf( copy.at ) }.` : error.message, error.needsToken );
    }
  },

  show: ( list, { at, data } ) => {
    list.found = data;
    list.status.innerHTML = `As of ${ Shell.escape( List.timeOf( at ) ) } <button type="button" class="refresh">↻ Refresh</button>`;
    List.draw( list );
    list.onFound();
  },

  // The next 100, added to the saved copy.
  loadMore: async ( list ) => {
    list.more.disabled = true;
    try {
      const next = await list.type.load( list, Math.floor( list.found.items.length / 100 ) + 1 );
      const data = { ...next, items: [ ...list.found.items, ...next.items ] };
      List.show( list, Saved.write( List.savedName( list ), data ) );
    } catch ( error ) {
      List.say( list, error.message, error.needsToken );
    }
    list.more.disabled = false;
  },

  // Every word typed must be found somewhere in the item.
  matches: ( text, typed ) => typed.toLowerCase().split( /\s+/ ).every( ( word ) => text.toLowerCase().includes( word ) ),

  draw: ( list ) => {
    const { type, found } = list;
    if ( ! found ) { return; }
    const added = type.adds?.( list.owner, found.items ) || [];
    const items = [ ...found.items, ...added ].filter( ( item ) => ! type.hides?.( item ) );
    const total = found.total - ( found.items.length - items.length );
    Narrow.draw( list, items );
    const shown = items.filter( ( item ) => Narrow.passes( list, item ) && List.matches( type.text( item ), list.filter.value.trim() ) );
    if ( list.sort ) { shown.sort( type.sorts[ Number( list.sort.value ) ].compare ); }
    const { length } = found.items;
    list.body.innerHTML = shown.length ? type.draw( shown ) : `<p class="message">${ items.length ? 'Nothing matches the filter.' : found.none }</p>`;
    const all = `${ total }${ found.maybeMore ? '+' : '' }`;
    list.count.textContent = shown.length === total ? all : `${ shown.length } of ${ all }`;
    list.more.hidden = length >= found.total && ! found.maybeMore;
    list.more.textContent = found.maybeMore ? `Load more (${ length } so far)` : `Load more (${ length } of ${ found.total } so far)`;
  },

  // ── Dates, by this computer's calendar ──

  timeOf: ( at ) => new Date( at ).toLocaleString( [], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } ),

  // How many midnights ago: 0 is today, 1 is yesterday.
  daysAgo: ( date, now = new Date( Saved.now() ) ) => {
    const midnight = ( day ) => new Date( day.getFullYear(), day.getMonth(), day.getDate() );
    return Math.max( 0, Math.round( ( midnight( now ) - midnight( new Date( date ) ) ) / ( 24 * 60 * Saved.minute ) ) );
  },

};
