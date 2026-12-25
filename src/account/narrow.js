// narrow.js: the buttons above a list that narrow it, such as [Python 29] [C 25]. They show when 'Narrow' is clicked.
// A type offers them with narrows: [ { label, of, tuckSingles } ]. of( item ) gives the item's values, e.g. [ 'Python' ].
// tuckSingles: a value that only one item has goes behind '+12 more'.

const Narrow = {

  most: 8,   // buttons in a row, before '+12 more'

  // toggle: the 'Narrow' button, for a type that has narrows.
  mount: ( list, element, toggle ) => {
    Object.assign( list, { narrow: element, toggle, chosen: {}, opened: {} } );
    element.hidden = true;
    toggle?.addEventListener( 'click', () => { element.hidden = ! element.hidden; Narrow.drawToggle( list ); } );
    element.addEventListener( 'click', ( event ) => {
      const button = event.target.closest( 'button' );
      if ( ! button ) { return; }
      const { label, value } = button.dataset;
      if ( value === undefined ) { list.opened[ label ] = ! list.opened[ label ]; }
      else { list.chosen[ label ] = list.chosen[ label ] === value ? '' : value; }   // a second click undoes it
      List.draw( list );
      // The buttons were drawn again, so the keyboard goes back to the same one.
      [ ...element.querySelectorAll( 'button' ) ].find( ( each ) => each.dataset.label === label && each.dataset.value === value )?.focus();
    } );
  },

  // Does the item have every chosen value? except: a row to leave out of it.
  passes: ( list, item, except ) => ( list.type.narrows || [] ).every( ( row ) => row === except || ! list.chosen[ row.label ] || row.of( item ).includes( list.chosen[ row.label ] ) ),

  // [ [ 'Python', 29 ], [ 'C', 25 ] … ], counted among the items the other rows let through, so no button leads to nothing.
  count: ( list, row, items ) => {
    const counts = new Map( list.chosen[ row.label ] ? [ [ list.chosen[ row.label ], 0 ] ] : [] );
    items.filter( ( item ) => Narrow.passes( list, item, row ) )
      .forEach( ( item ) => row.of( item ).forEach( ( value ) => counts.set( value, ( counts.get( value ) || 0 ) + 1 ) ) );
    return [ ...counts ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] || a[ 0 ].localeCompare( b[ 0 ] ) );
  },

  rowHtml: ( list, row, items ) => {
    const esc = Shell.escape;
    const chosen = list.chosen[ row.label ];
    const counts = Narrow.count( list, row, items );
    // No row when it can't narrow anything: no values, or one that everything has.
    if ( ! chosen && counts.every( ( [ , count ] ) => count === items.length ) ) { return ''; }
    const shown = counts.filter( ( [ value, count ], i ) => list.opened[ row.label ] || value === chosen || ( i < Narrow.most && ! ( row.tuckSingles && count === 1 ) ) );
    const hidden = counts.length - shown.length;
    const buttons = shown.map( ( [ value, count ] ) => `<button type="button" data-label="${ row.label }" data-value="${ esc( value ) }" aria-pressed="${ value === chosen }">${ esc( value ) } <small>${ count }</small></button>` );
    if ( hidden || list.opened[ row.label ] ) { buttons.push( `<button type="button" data-label="${ row.label }">${ hidden ? `+${ hidden } more` : 'fewer' }</button>` ); }
    return `<p role="group" aria-label="${ row.label }"><span class="facts">${ row.label }</span> ${ buttons.join( ' ' ) }</p>`;
  },

  // 'Narrow', or 'Narrow: Python, space' so a choice still shows when the buttons don't.
  drawToggle: ( { narrow, toggle, chosen } ) => {
    const values = Object.values( chosen ).filter( Boolean );
    toggle.textContent = values.length ? `Narrow: ${ values.join( ', ' ) }` : 'Narrow';
    toggle.classList.toggle( 'on', values.length > 0 );
    toggle.setAttribute( 'aria-expanded', ! narrow.hidden );
  },

  draw: ( list, items ) => {
    if ( ! list.toggle ) { return; }
    const rows = list.type.narrows.map( ( row ) => Narrow.rowHtml( list, row, items ) ).join( '' );
    const { length } = list.found.items;
    const partly = rows && length < list.found.total ? `<p class="facts">Counted in the first ${ length } of ${ list.found.total }.</p>` : '';
    list.narrow.innerHTML = rows + partly;
    list.toggle.hidden = ! rows;
    Narrow.drawToggle( list );
  },

};
