// saved.js: copies of GitHub's answers, kept in this browser, so seeing an account again is quick and free.
//
//   gubgub:saved → { 'profile:nasa': { at: 1797454000000, data: { … } }, 'repos:nasa': { … } }

const Saved = {

  minute: 60 * 1000,
  most: 60,   // about three copies for each of the newest 20 accounts

  storage: () => window.localStorage,   // tests swap in a fake
  now: () => Date.now(),                // tests set the clock
  key: () => `${ CONFIG.storagePrefix }:saved`,

  all: () => {
    try { return JSON.parse( Saved.storage().getItem( Saved.key() ) ) || {}; } catch ( error ) { return {}; }
  },

  // → { at, data }, or null when there is no copy.
  read: ( name ) => Saved.all()[ name.toLowerCase() ] || null,

  // Keeps the newest copies. Storage can be full or blocked: then nothing is saved, and nothing breaks.
  write: ( name, data ) => {
    const copy = { at: Saved.now(), data };
    const entries = Object.entries( { ...Saved.all(), [ name.toLowerCase() ]: copy } )
      .sort( ( a, b ) => b[ 1 ].at - a[ 1 ].at ).slice( 0, Saved.most );
    try { Saved.storage().setItem( Saved.key(), JSON.stringify( Object.fromEntries( entries ) ) ); } catch ( error ) { /* not saved */ }
    return copy;
  },

  isOlderThan: ( copy, minutes ) => ! copy || Saved.now() - copy.at > minutes * Saved.minute,

  // After the token changes: the copies may name private repos the next reader shouldn't see.
  clear: () => {
    try { Saved.storage().removeItem( Saved.key() ); } catch ( error ) { /* storage blocked: nothing was saved */ }
  },

};
