// limits.js: how many GitHub requests are left this hour, in the footer.
// GitHub sends the number along with every answer, so showing it costs nothing.

const Limits = {

  latest: null,   // { remaining, limit, reset }, with reset in seconds, as GitHub gives it

  // Reads every answer on its way through. The first question is free, for a page that asks nothing else.
  start: () => {
    const ask = GitHub.request;
    GitHub.request = async ( url, options ) => {
      const response = await ask( url, options );
      Limits.read( url, options, response );
      return response;
    };
    GitHub.request( 'https://api.github.com/rate_limit', { headers: GitHub.headers() } ).catch( () => {} );   // offline: no number
  },

  // Searches have a limit of their own, and so does a request made without the saved token.
  read: ( url, options, { headers } ) => {
    const [ remaining, limit, reset ] = [ 'remaining', 'limit', 'reset' ].map( ( name ) => headers.get( `x-ratelimit-${ name }` ) );
    if ( remaining === null || url.includes( '/search/' ) || ( GitHub.getToken() && ! options?.headers?.Authorization ) ) { return; }
    const now = { remaining: Number( remaining ), limit: Number( limit ), reset: Number( reset ) };
    // Answers can arrive out of order; within the hour the number only goes down.
    if ( Limits.latest?.reset === now.reset && Limits.latest.remaining < now.remaining ) { return; }
    Limits.latest = now;
    Limits.draw();
  },

  draw: () => {
    const button = document.querySelector( '.limits' );
    if ( ! button || ! Limits.latest ) { return; }
    const { remaining, limit, reset } = Limits.latest;
    const time = new Date( reset * 1000 ).toLocaleTimeString( [], { hour: 'numeric', minute: '2-digit' } );
    button.textContent = `${ remaining.toLocaleString() } of ${ limit.toLocaleString() } GitHub requests left`;
    button.title = `Starts afresh at ${ time }. Click for the GitHub token`;
    button.classList.toggle( 'low', remaining < 10 );
  },

};
