import { Admin, Resource, CustomRoutes } from 'react-admin';
import MovieIcon from '@mui/icons-material/Movie';
import TvIcon from '@mui/icons-material/Tv';
import CategoryIcon from '@mui/icons-material/Category';
import PeopleIcon from '@mui/icons-material/People';

import authProvider from './authProvider';
import dataProvider from './dataProvider';
import Dashboard from './Dashboard';

import { MovieList, MovieEdit, MovieCreate } from './resources/movies';
import { SeriesList, SeriesEdit, SeriesCreate } from './resources/series';
import { GenreList, GenreEdit, GenreCreate } from './resources/genres';
import { UserList, UserEdit } from './resources/users';

const App = () => (
  <Admin
    dataProvider={dataProvider}
    authProvider={authProvider}
    dashboard={Dashboard}
    title="StreamVault Admin"
  >
    <Resource
      name="movies"
      list={MovieList}
      edit={MovieEdit}
      create={MovieCreate}
      icon={MovieIcon}
    />
    <Resource
      name="series"
      list={SeriesList}
      edit={SeriesEdit}
      create={SeriesCreate}
      icon={TvIcon}
    />
    <Resource
      name="genres"
      list={GenreList}
      edit={GenreEdit}
      create={GenreCreate}
      icon={CategoryIcon}
    />
    <Resource
      name="users"
      list={UserList}
      edit={UserEdit}
      icon={PeopleIcon}
    />
  </Admin>
);

export default App;
