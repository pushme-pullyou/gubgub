// people.js: a Collections type: the people in an organization. Each is drawn like an organization (orgs.js).

const People = {

  ...Orgs,
  adds: undefined,   // the setting is for organizations
  draw: ( people ) => Orgs.listHtml( people, 'person' ),
  name: 'people',
  label: 'People',
  only: 'Organization',
  note: 'Only the members GitHub shows. People can keep a membership private.',

  // This one counts against the 60 an hour.
  // GitHub doesn't say how many there are: a full page means there may be more.
  load: async ( { owner }, page = 1 ) => {
    const found = await AccountApi.get( `/orgs/${ encodeURIComponent( owner ) }/members?per_page=100&page=${ page }`, owner );
    const items = found.map( ( person ) => ( { login: person.login, avatar: person.avatar_url, about: '' } ) );
    return { items, total: ( page - 1 ) * 100 + items.length, maybeMore: items.length === 100, none: 'No public members.' };
  },

};
