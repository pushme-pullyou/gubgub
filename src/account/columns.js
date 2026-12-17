// columns.js: the bar between the two panels of the Account page. Drag it to resize them, as in TooToo.

const Columns = {

  isNarrow: () => window.matchMedia( '(max-width: 800px)' ).matches,   // one panel above the other: no bar

  mount: ( columns ) => {
    const setWidth = ( width ) => columns.style.setProperty( '--list-width', width );
    const bar = columns.querySelector( '.resizer' );
    if ( Shell.load( 'listWidth' ) ) { setWidth( Shell.load( 'listWidth' ) ); }
    const move = ( event ) => {
      const { left, width } = columns.getBoundingClientRect();
      setWidth( `${ Math.round( Math.min( 85, Math.max( 15, 100 * ( event.clientX - left ) / width ) ) * 10 ) / 10 }%` );
    };
    bar.addEventListener( 'pointerdown', ( event ) => {
      event.preventDefault();
      bar.setPointerCapture( event.pointerId );
      bar.addEventListener( 'pointermove', move );
    } );
    bar.addEventListener( 'lostpointercapture', () => {
      bar.removeEventListener( 'pointermove', move );
      Shell.save( 'listWidth', columns.style.getPropertyValue( '--list-width' ) );
    } );
  },

};
