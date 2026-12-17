// projects.js: a Collections type: the account's GitHub projects (its planning boards). Each opens on GitHub.

const Projects = {

  name: 'projects',
  label: 'Projects',
  note: 'The newest 100 at most.',

  // One request, against the 60 an hour, so it is asked for only when chosen. It works for organizations too.
  load: async ( { owner } ) => {
    const found = await AccountApi.projects( owner );
    const items = found.map( ( project ) => ( {
      title: project.title, number: project.number, updated: project.updated_at, closed: project.state === 'closed',
      owner: project.owner.login, type: project.owner.type,
      about: ( project.short_description || project.description || '' ).split( /\r?\n/ )[ 0 ].slice( 0, 200 ),
    } ) );
    return { items, total: items.length, none: 'No public projects.' };
  },

  sorts: [
    { label: 'Last update', compare: ( a, b ) => b.updated.localeCompare( a.updated ) },
    { label: 'Name', compare: ( a, b ) => a.title.localeCompare( b.title ) },
  ],

  text: ( project ) => `${ project.title } ${ project.about }`,

  url: ( { owner, type, number } ) => `https://github.com/${ type === 'Organization' ? 'orgs' : 'users' }/${ encodeURIComponent( owner ) }/projects/${ number }`,

  draw: ( projects ) => `<ul>${ projects.map( ( project ) => `<li class="item">
    <a class="item-name" href="${ Shell.escape( Projects.url( project ) ) }">${ Shell.escape( project.title ) }</a>
    ${ project.closed ? '<span class="mark">closed</span>' : '' }
    <span class="facts">${ Repos.ago( project.updated ) }</span>
    ${ project.about ? `<p>${ Shell.escape( project.about ) }</p>` : '' }
  </li>` ).join( '' ) }</ul>`,

};
